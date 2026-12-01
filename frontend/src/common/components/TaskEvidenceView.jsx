import React, { useState } from 'react';
import axiosInstance from '../../services/api/axiosInstance.js';
import { normalizeHttpUrl, formatBytes } from '../utils/taskEvidenceUtils.js';

const URL_IN_TEXT_REGEX = /(https?:\/\/[^\s<>"']+)/gi;

export function LinkifiedText({ text }) {
  if (!text) return null;
  const parts = String(text).split(URL_IN_TEXT_REGEX);
  return (
    <>
      {parts.map((part, idx) =>
        /^https?:\/\//i.test(part) ? (
          <a key={idx} href={part} target="_blank" rel="noopener noreferrer">
            {part}
          </a>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

const isLocalAttachmentUrl = (url) =>
  typeof url === 'string' && /^\/(?:api\/)?v1\/task-collaboration\/attachments\/[^/]+\/download/i.test(url);

const EVIDENCE_FIELDS = [
  { key: 'github_url', label: 'GitHub / PR', isUrl: true },
  { key: 'demo_url', label: 'Live Demo', isUrl: true },
  { key: 'document_url', label: 'Document / Link', isUrl: true },
  { key: 'deliverables', label: 'Deliverables', isUrl: false },
  { key: 'testing_details', label: 'Testing Details', isUrl: false },
];

/**
 * Shared read view for task submission evidence (URLs, notes, links) and attachments (links + uploaded files).
 * Used by both Employee Task Details and Manager Task Review modals.
 */
export default function TaskEvidenceView({ evidence, attachments = [], emptyMessage = 'No URLs or documents attached yet.' }) {
  const [busyId, setBusyId] = useState(null);
  const [fileError, setFileError] = useState('');

  const handleOpenLocal = async (att, download = false) => {
    if (busyId) return;
    setBusyId(att.id);
    setFileError('');
    const tab = download ? null : window.open('about:blank', '_blank');
    if (tab) tab.opener = null;
    try {
      const url = `/v1/task-collaboration/attachments/${encodeURIComponent(att.id)}/download${download ? '?download=1' : ''}`;
      const blob = await axiosInstance.get(url, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(blob);
      if (download) {
        const anchor = document.createElement('a');
        anchor.href = blobUrl;
        anchor.download = att.file_name || 'attachment';
        anchor.click();
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5_000);
      } else if (tab) {
        tab.location.href = blobUrl;
        window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
      }
    } catch (err) {
      tab?.close();
      setFileError(err?.response?.data?.message || err?.message || `Unable to open ${att.file_name || 'attachment'}.`);
    } finally {
      setBusyId(null);
    }
  };

  const extraLinks = Array.isArray(evidence?.links) ? evidence.links.filter((l) => l && l.url) : [];
  const knownKeys = new Set([...EVIDENCE_FIELDS.map((f) => f.key), 'links']);
  const customEntries = evidence && typeof evidence === 'object'
    ? Object.entries(evidence).filter(([k, v]) => !knownKeys.has(k) && v !== null && v !== undefined && String(v).trim() !== '')
    : [];

  const hasEvidenceFields = Boolean(
    evidence && (
      EVIDENCE_FIELDS.some(({ key }) => Boolean(evidence[key])) ||
      extraLinks.length > 0 ||
      customEntries.length > 0
    )
  );
  const attList = Array.isArray(attachments) ? attachments : [];

  if (!hasEvidenceFields && attList.length === 0) {
    return <p className="text-secondary small mb-2">{emptyMessage}</p>;
  }

  return (
    <div className="mb-3">
      {fileError && (
        <div className="alert alert-danger py-1 px-2 small mb-2" role="alert">
          {fileError}
        </div>
      )}

      {hasEvidenceFields && (
        <div className="p-3 rounded border mb-2 small">
          {EVIDENCE_FIELDS.map(({ key, label, isUrl }) => {
            const val = evidence?.[key];
            if (!val) return null;
            return (
              <div className="mb-1" key={key}>
                <strong>{label}:</strong>{' '}
                {isUrl ? (
                  <a href={normalizeHttpUrl(val)} target="_blank" rel="noopener noreferrer">
                    {val}
                  </a>
                ) : (
                  <LinkifiedText text={val} />
                )}
              </div>
            );
          })}
          {extraLinks.map((item, idx) => (
            <div className="mb-1" key={`${item.url}-${idx}`}>
              <strong>{item.label || 'Submitted Link'}:</strong>{' '}
              <a href={normalizeHttpUrl(item.url)} target="_blank" rel="noopener noreferrer">
                {item.url}
              </a>
            </div>
          ))}
          {customEntries.map(([key, val]) => (
            <div className="mb-1" key={key}>
              <strong>{key.replace(/[_-]+/g, ' ')}:</strong>{' '}
              {typeof val === 'string' ? <LinkifiedText text={val} /> : JSON.stringify(val)}
            </div>
          ))}
        </div>
      )}

      {attList.length > 0 && (
        <div>
          <div className="small fw-semibold mb-1">Attached URLs &amp; Documents ({attList.length})</div>
          <ul className="list-group list-group-flush">
            {attList.map((att) => {
              const local = isLocalAttachmentUrl(att.file_url);
              const sizeLabel = formatBytes(att.file_size_bytes);
              return (
                <li key={att.id} className="list-group-item px-0 d-flex justify-content-between align-items-center gap-2 small">
                  <div className="text-truncate">
                    <i className={`bi ${local ? 'bi-file-earmark-text' : 'bi-link-45deg'} me-1`} aria-hidden="true" />
                    <span className="fw-medium">{att.file_name}</span>
                    {sizeLabel ? <span className="text-secondary ms-2">({sizeLabel})</span> : null}
                  </div>
                  <div className="d-inline-flex gap-1 flex-shrink-0">
                    {local ? (
                      <>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-secondary"
                          disabled={busyId === att.id}
                          onClick={() => handleOpenLocal(att, false)}
                        >
                          {busyId === att.id ? 'Opening…' : 'View'}
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-primary"
                          disabled={busyId === att.id}
                          onClick={() => handleOpenLocal(att, true)}
                        >
                          Download
                        </button>
                      </>
                    ) : (
                      <a href={att.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-primary">
                        Open Link
                      </a>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
