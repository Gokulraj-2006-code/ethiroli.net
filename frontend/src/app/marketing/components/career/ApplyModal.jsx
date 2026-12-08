import React, { useEffect, useState } from 'react';
import '../../styles/contact-form.css';
import '../../styles/contact-modal.css';
import '../../styles/career-apply.css';

const initialForm = {
    fullName: '',
    email: '',
    phone: '',
    role: '',
    portfolioUrl: '',
    experienceLevel: 'Entry',
    message: '',
};

const ApplyModal = ({ open, role, onClose }) => {
    const [formData, setFormData] = useState({ ...initialForm, role: role || '' });
    const [submitState, setSubmitState] = useState({ loading: false, error: '', success: '' });

    useEffect(() => {
        if (open) {
            setFormData({ ...initialForm, role: role || '' });
            setSubmitState({ loading: false, error: '', success: '' });
        }
    }, [open, role]);

    const handleChange = (event) => {
        const { name, value } = event.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        if (submitState.error) setSubmitState((prev) => ({ ...prev, error: '' }));
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setSubmitState({ loading: true, error: '', success: '' });
        try {
            const apiBase = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '');
            const base = /\/api$/i.test(apiBase) ? apiBase : `${apiBase}/api`;
            const response = await fetch(`${base}/v1/candidates`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData),
            });
            const payload = await response.json();
            if (!response.ok) throw new Error(payload.message || 'Failed to submit application.');
            setSubmitState({
                loading: false,
                error: '',
                success: 'Application submitted successfully. Our team will review your profile and contact you soon.',
            });
        } catch (error) {
            setSubmitState({
                loading: false,
                error: error.message || 'Something went wrong. Please try again.',
                success: '',
            });
        }
    };

    const resetForm = () => {
        setFormData({ ...initialForm, role: role || '' });
        setSubmitState({ loading: false, error: '', success: '' });
    };

    if (!open) return null;

    return (
        <div className="contact-modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
            <div className="contact-modal" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="contact-modal-close" onClick={onClose} aria-label="Close apply form">&times;</button>
                <div className="contact-modal-scroll">
                    {submitState.success ? (
                        <div className="contact-success-panel" role="status" aria-live="polite">
                            <div className="contact-success-icon" aria-hidden="true">
                                <i className="fa-solid fa-check"></i>
                            </div>
                            <h2 className="contact-success-title" tabIndex={-1}>Application Received</h2>
                            <p className="contact-success-greeting">
                                Thank you{formData.fullName ? `, ${formData.fullName.split(' ')[0]}` : ''}!
                            </p>
                            <p className="contact-success-copy">{submitState.success}</p>
                            <div className="contact-success-actions">
                                <button type="button" className="btn contact-submit-btn" onClick={resetForm}>Submit Another Application</button>
                                <button type="button" className="btn contact-submit-btn contact-submit-btn--ghost" onClick={onClose}>Close</button>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="contact-modal-head">
                                <h2>Apply To Ethiroli</h2>
                                <p className="contact-note">Fill the details in order and submit. We review every application carefully.</p>
                            </div>

                            <div className={`career-apply-status career-apply-status--${submitState.loading ? 'loading' : submitState.error ? 'error' : 'idle'}`} role="status" aria-live="polite" style={{ marginBottom: 16 }}>
                                <span className="career-apply-status__dot" aria-hidden="true"></span>
                                <div>
                                    <p className="career-apply-status__title">{submitState.loading ? 'Sending' : submitState.error ? 'Action needed' : 'Quick response'}</p>
                                    <p className="career-apply-status__text">{submitState.loading ? 'Submitting your application...' : submitState.error ? submitState.error : 'You will see the submission response here.'}</p>
                                </div>
                            </div>

                            <form className="career-modal-form" onSubmit={handleSubmit}>
                                <div className="career-modal-section">
                                    <p className="career-modal-section__title"><span>1</span> Personal details</p>
                                    <div className="career-modal-grid">
                                        <label className="career-modal-field">
                                            <span>Full Name *</span>
                                            <input type="text" name="fullName" value={formData.fullName} onChange={handleChange} placeholder="Your full name" required maxLength={200} autoComplete="name" />
                                        </label>
                                        <label className="career-modal-field">
                                            <span>Email Address *</span>
                                            <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="you@example.com" required maxLength={255} pattern="[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}" title="Enter a valid email address" autoComplete="email" />
                                        </label>
                                        <label className="career-modal-field career-modal-field--full">
                                            <span>Phone Number</span>
                                            <input type="tel" inputMode="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="10-digit phone number" maxLength={10} pattern="[0-9]{10}" title="Enter exactly 10 digits" autoComplete="tel" />
                                        </label>
                                    </div>
                                </div>

                                <div className="career-modal-section">
                                    <p className="career-modal-section__title"><span>2</span> Role &amp; experience</p>
                                    <div className="career-modal-grid">
                                        <label className="career-modal-field career-modal-field--full">
                                            <span>Applying For *</span>
                                            <input type="text" name="role" value={formData.role} onChange={handleChange} placeholder="Role name" required maxLength={255} />
                                        </label>
                                        <label className="career-modal-field">
                                            <span>Experience Level</span>
                                            <select name="experienceLevel" value={formData.experienceLevel} onChange={handleChange} className="contact-select">
                                                <option value="Entry">Entry</option>
                                                <option value="Junior">Junior</option>
                                                <option value="Mid">Mid</option>
                                                <option value="Senior">Senior</option>
                                            </select>
                                        </label>
                                        <label className="career-modal-field">
                                            <span>Portfolio / Resume URL</span>
                                            <input type="url" name="portfolioUrl" value={formData.portfolioUrl} onChange={handleChange} placeholder="https://" maxLength={500} autoComplete="url" />
                                        </label>
                                    </div>
                                </div>

                                <div className="career-modal-section">
                                    <p className="career-modal-section__title"><span>3</span> About you</p>
                                    <div className="career-modal-grid">
                                        <label className="career-modal-field career-modal-field--full">
                                            <span>Message</span>
                                            <textarea name="message" value={formData.message} onChange={handleChange} placeholder="Share your skills, projects, or what makes you a good fit." maxLength={5000} rows={4}></textarea>
                                        </label>
                                    </div>
                                </div>

                                <div className="contact-form-actions">
                                    <button type="submit" className="btn contact-submit-btn" disabled={submitState.loading}>
                                        {submitState.loading ? 'Submitting...' : 'Submit Application'}
                                    </button>
                                </div>
                                <div className="contact-form-status" aria-live="polite">
                                    {submitState.error ? <p className="contact-feedback error" role="alert">{submitState.error}</p> : null}
                                </div>
                            </form>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ApplyModal;
