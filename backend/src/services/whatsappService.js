import { logger } from '../config/logger.js';

/**
 * WhatsApp delivery for Ethiroli.
 *
 * Two providers are supported and picked automatically from the environment:
 *   1. Meta WhatsApp Cloud API  -> WHATSAPP_ACCESS_TOKEN + WHATSAPP_PHONE_NUMBER_ID
 *   2. Twilio WhatsApp          -> WHATSAPP_ACCOUNT_SID + WHATSAPP_AUTH_TOKEN + WHATSAPP_FROM_NUMBER
 *
 * Meta wins when both are configured. No SDK is required; both providers are
 * called over HTTPS with the global fetch that ships with Node 18+.
 *
 * Meta only accepts free-form text inside a 24-hour customer service window.
 * For business-initiated messages (like a registration confirmation sent to a
 * number that has never messaged us) an approved template is required. Set
 * WHATSAPP_TEMPLATE_NAME / WHATSAPP_TEMPLATE_LANG to send a template instead
 * of free text. If the approved template declares a body variable, the first
 * name is passed as {{1}}; if it declares none, the template is sent as-is.
 * The shape is detected automatically from Meta's 132000 parameter-mismatch
 * response and remembered.
 */

const DEFAULT_COUNTRY_CODE = (process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '91').replace(/\D/g, '');
const GRAPH_VERSION = process.env.WHATSAPP_GRAPH_VERSION || 'v23.0';
const REQUEST_TIMEOUT_MS = Number(process.env.WHATSAPP_TIMEOUT_MS || 10000);

/**
 * Normalise a phone number to E.164 (e.g. +919876543210).
 * Accepts local numbers ("9876543210"), numbers with a trunk zero
 * ("09876543210"), numbers with a country code ("919876543210") and already
 * formatted numbers ("+91 98765 43210"). Returns null when nothing usable is
 * left.
 */
export const normalizePhone = (raw, defaultCountryCode = DEFAULT_COUNTRY_CODE) => {
  if (raw === null || raw === undefined) return null;

  const value = String(raw).trim();
  if (!value) return null;

  if (value.startsWith('+')) {
    const digits = value.slice(1).replace(/\D/g, '');
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
  }

  let digits = value.replace(/\D/g, '');
  if (!digits) return null;
  if (digits.startsWith('00')) digits = digits.slice(2);

  if (digits.length === 10) return `+${defaultCountryCode}${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+${defaultCountryCode}${digits.slice(1)}`;

  if (defaultCountryCode && digits.startsWith(defaultCountryCode) && digits.length >= defaultCountryCode.length + 8) {
    return `+${digits}`;
  }

  return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : null;
};

const firstWord = (value) => String(value || '').trim().split(/\s+/).filter(Boolean)[0] || '';

export const buildRegistrationMessage = (fullName) => {
  const name = firstWord(fullName);
  const greeting = name ? `Hi ${name}, ` : '';
  return `${greeting}your course registration has been successfully completed. Thank you for registering!`;
};

const getProvider = () => {
  const metaToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const metaPhoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (metaToken && metaPhoneNumberId) {
    return { name: 'meta', token: metaToken, phoneNumberId: metaPhoneNumberId };
  }

  const accountSid = process.env.WHATSAPP_ACCOUNT_SID?.trim();
  const authToken = process.env.WHATSAPP_AUTH_TOKEN?.trim();
  const fromNumber = process.env.WHATSAPP_FROM_NUMBER?.trim();
  if (accountSid && authToken && fromNumber) {
    return { name: 'twilio', accountSid, authToken, fromNumber };
  }

  return null;
};

export const isWhatsAppConfigured = () => getProvider() !== null;

const postForm = async (url, { headers, body }) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(url, { method: 'POST', headers, body, signal: controller.signal });
    const payload = await response.json().catch(() => ({}));
    return { ok: response.ok, status: response.status, payload };
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Meta error 132000 means the number of template body parameters does not
 * match the approved template (e.g. the template has no {{1}} but we sent a
 * value). Remember the shape that worked so only the first message pays for
 * the probe.
 */
const templateParamModes = new Map();
const templateKey = (name, language) => `${name}::${language}`;
const metaErrorCode = (payload) => payload?.error?.code ?? payload?.error?.error_code ?? null;
const metaErrorMessage = (payload, status) => payload?.error?.message || `Meta WhatsApp API responded ${status}`;

const postMetaMessage = (provider, message) =>
  postForm(`https://graph.facebook.com/${GRAPH_VERSION}/${provider.phoneNumberId}/messages`, {
    headers: {
      Authorization: `Bearer ${provider.token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(message)
  });

const buildTemplateMessage = ({ to, templateName, templateLanguage, withParams, variables }) => {
  const message = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: to.replace(/^\+/, ''),
    type: 'template',
    template: {
      name: templateName,
      language: { code: templateLanguage }
    }
  };

  if (withParams && variables?.length) {
    message.template.components = [
      {
        type: 'body',
        parameters: variables.map((value) => ({ type: 'text', text: String(value) }))
      }
    ];
  }

  return message;
};

const sendViaMeta = async (provider, to, body, options) => {
  const templateName = options.templateName || process.env.WHATSAPP_TEMPLATE_NAME?.trim();
  const templateLanguage = options.templateLanguage || process.env.WHATSAPP_TEMPLATE_LANG?.trim() || 'en';

  if (!templateName) {
    const { ok, status, payload } = await postMetaMessage(provider, {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to: to.replace(/^\+/, ''),
      type: 'text',
      text: { preview_url: false, body }
    });

    if (!ok) throw new Error(metaErrorMessage(payload, status));
    return payload?.messages?.[0]?.id || null;
  }

  const hasVariables = Boolean(options.variables?.length);
  const key = templateKey(templateName, templateLanguage);
  const preferred = templateParamModes.get(key) || 'noParams';
  const attempts = preferred === 'withParams' ? ['withParams', 'noParams'] : ['noParams', 'withParams'];

  let lastError = null;

  for (const mode of attempts) {
    if (mode === 'withParams' && !hasVariables) continue;

    const { ok, status, payload } = await postMetaMessage(
      provider,
      buildTemplateMessage({
        to,
        templateName,
        templateLanguage,
        withParams: mode === 'withParams',
        variables: options.variables
      })
    );

    if (ok) {
      templateParamModes.set(key, mode);
      return payload?.messages?.[0]?.id || null;
    }

    lastError = new Error(metaErrorMessage(payload, status));
    if (metaErrorCode(payload) !== 132000) throw lastError;

    logger.warn('WhatsApp template parameters did not match the approved template; retrying', {
      template: templateName,
      language: templateLanguage,
      tried: mode
    });
  }

  throw lastError || new Error('Meta WhatsApp template send failed');
};

const sendViaTwilio = async (provider, to, body) => {
  const from = normalizePhone(provider.fromNumber) || provider.fromNumber;
  const form = new URLSearchParams({
    From: `whatsapp:${from}`,
    To: `whatsapp:${to}`,
    Body: body
  });
  const auth = Buffer.from(`${provider.accountSid}:${provider.authToken}`).toString('base64');

  const { ok, status, payload } = await postForm(
    `https://api.twilio.com/2010-04-01/Accounts/${provider.accountSid}/Messages.json`,
    {
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: form.toString()
    }
  );

  if (!ok) {
    throw new Error(payload?.message || `Twilio API responded ${status}`);
  }

  return payload?.sid || null;
};

/**
 * Send a WhatsApp message. Never throws: delivery problems are logged and
 * reported in the return value so callers can stay non-blocking.
 */
export const sendWhatsApp = async (to, body, options = {}) => {
  const recipient = normalizePhone(to);
  if (!recipient) {
    logger.warn('WhatsApp message skipped: invalid phone number', { to });
    return { success: false, reason: 'invalid_phone' };
  }

  const provider = getProvider();
  if (!provider) {
    logger.warn('WhatsApp provider not configured; message not sent', { to: recipient });
    return { success: false, reason: 'not_configured' };
  }

  try {
    const messageId =
      provider.name === 'meta'
        ? await sendViaMeta(provider, recipient, body, options)
        : await sendViaTwilio(provider, recipient, body);

    logger.info('WhatsApp message sent', { provider: provider.name, to: recipient, messageId });
    return { success: true, provider: provider.name, messageId };
  } catch (error) {
    const reason = error?.name === 'AbortError' ? 'timeout' : error.message;
    logger.error('WhatsApp send failed', { provider: provider.name, to: recipient, error: reason });
    return { success: false, provider: provider.name, error: reason };
  }
};

export const sendMessage = (to, message, options = {}) => sendWhatsApp(to, message, options);

/**
 * Send a named template. `variables` may be an object (values are sent in
 * insertion order) or an array.
 */
export const sendTemplate = (to, templateName, variables = {}) => {
  const values = Array.isArray(variables) ? variables : Object.values(variables || {});
  let text = templateName;

  if (!Array.isArray(variables)) {
    for (const [key, value] of Object.entries(variables || {})) {
      text = text.replace(new RegExp(`{{${key}}}`, 'g'), String(value));
    }
  }

  return sendWhatsApp(to, text, { templateName, variables: values });
};

/**
 * The single confirmation used by course registration.
 */
export const sendRegistrationConfirmation = ({ phone, fullName }) =>
  sendWhatsApp(phone, buildRegistrationMessage(fullName), {
    variables: [firstWord(fullName) || 'there']
  });
