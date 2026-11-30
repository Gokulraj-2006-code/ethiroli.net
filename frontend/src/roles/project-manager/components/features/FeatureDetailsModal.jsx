import { useEffect, useRef, useState } from 'react'
import {
  FEATURE_STATUS,
  REVIEW_STATUS,
  REVIEW_STATUS_LABELS,
  STATUS_LABELS,
  formatFileSize,
  isValidHttpUrl,
  validateEvidenceFile,
} from '../../services/featureService'
import { EvidenceDisplay } from './EvidenceDisplay'
import '../projects/ProjectModal.css'
import './FeatureDetailsModal.css'

const TODAY_ISO = new Date().toISOString().slice(0, 10)

const PRIORITY_CLASS = {
  Low: 'pdm-badge--low',
  Medium: 'pdm-badge--medium',
  High: 'pdm-badge--high',
  Critical: 'pdm-badge--critical',
}

const STATUS_CLASS = {
  PLANNING: 'fdm-status--planning',
  IN_PROGRESS: 'fdm-status--progress',
  SUBMITTED_FOR_REVIEW: 'fdm-status--review',
  COMPLETED: 'fdm-status--done',
  REJECTED: 'fdm-status--rejected',
}

const REVIEW_CLASS = {
  NOT_SUBMITTED: 'fdm-review--none',
  SUBMITTED_FOR_REVIEW: 'fdm-review--pending',
  APPROVED: 'fdm-review--approved',
  REJECTED: 'fdm-review--rejected',
}

function fmtDate(dateStr) {
  if (!dateStr) return '—'
  const [y, m, d] = dateStr.split('-')
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  return `${months[parseInt(m, 10) - 1]} ${parseInt(d, 10)}, ${y}`
}

export function FeatureDetailsModal({
  feature,
  projectName,
  onAddWorkUpdate,
  onReviewFeature,
  onClose,
}) {
  const backdropRef = useRef(null)
  const closeRef = useRef(null)
  const fileInputRef = useRef(null)

  const [progressInput, setProgressInput] = useState(feature?.progress ?? 0)
  const [completedWork, setCompletedWork] = useState('')
  const [pendingWork, setPendingWork] = useState('')
  const [blockers, setBlockers] = useState('')
  const [githubUrl, setGithubUrl] = useState('')
  const [demoUrl, setDemoUrl] = useState('')
  const [testingDetails, setTestingDetails] = useState('')
  const [deliverables, setDeliverables] = useState('')
  const [attachments, setAttachments] = useState([])
  const [fileError, setFileError] = useState('')
  const [updateDate, setUpdateDate] = useState(TODAY_ISO)
  const [updateError, setUpdateError] = useState('')
  const [updateNotice, setUpdateNotice] = useState('')

  const [reviewFeedback, setReviewFeedback] = useState('')
  const [reviewError, setReviewError] = useState('')
  const [reviewNotice, setReviewNotice] = useState('')

  const [previewImage, setPreviewImage] = useState(null)

  useEffect(() => {
    if (!feature) return
    const timer = setTimeout(() => closeRef.current?.focus(), 50)
    function onKey(e) {
      if (e.key === 'Escape') {
        if (previewImage) {
          setPreviewImage(null)
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', onKey)
    }
  }, [feature, previewImage, onClose])

  function handleBackdrop(e) {
    if (e.target === backdropRef.current) onClose()
  }

  if (!feature) return null

  const workUpdates = feature.workUpdates || []
  const latestSubmission = workUpdates.length > 0 ? workUpdates[workUpdates.length - 1] : null
  const reviewHistory = feature.reviewHistory || []
  const latestRejection = [...reviewHistory]
    .reverse()
    .find((entry) => entry.decision === 'REJECTED')

  const isCompleted = feature.status === FEATURE_STATUS.COMPLETED
  const isAwaitingReview = feature.reviewStatus === REVIEW_STATUS.SUBMITTED_FOR_REVIEW

  function handleFilesSelected(e) {
    const selected = Array.from(e.target.files || [])
    if (selected.length === 0) return

    const errors = []
    const validItems = []

    selected.forEach((file) => {
      const err = validateEvidenceFile(file)
      if (err) {
        errors.push(err)
      } else {
        const isImage =
          file.type.startsWith('image/') ||
          /\.(png|jpe?g|webp|gif)$/i.test(file.name)
        validItems.push({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          size: file.size,
          type: file.type || 'application/octet-stream',
          isImage,
          url: URL.createObjectURL(file),
        })
      }
    })

    setFileError(errors.join(' '))
    if (validItems.length > 0) {
      setAttachments((prev) => [...prev, ...validItems])
      setUpdateError('')
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  function handleRemoveAttachment(attId) {
    setAttachments((prev) => prev.filter((item) => item.id !== attId))
  }

  function handleWorkSubmit(submitForReview) {
    const pct = Number(progressInput)
    if (Number.isNaN(pct) || pct < 0 || pct > 100) {
      setUpdateError('Progress percentage must be between 0 and 100.')
      return
    }
    if (!completedWork.trim()) {
      setUpdateError('Please describe what work was completed.')
      return
    }
    if (!updateDate) {
      setUpdateError('Please select an update date.')
      return
    }
    if (!isValidHttpUrl(githubUrl)) {
      setUpdateError('GitHub / PR / Commit link must be a valid http:// or https:// URL.')
      return
    }
    if (!isValidHttpUrl(demoUrl)) {
      setUpdateError('Live demo URL must be a valid http:// or https:// URL.')
      return
    }

    if (submitForReview) {
      const hasEvidenceAttachment =
        attachments.length > 0 || Boolean(githubUrl.trim()) || Boolean(demoUrl.trim())
      const hasVerificationDetails =
        Boolean(testingDetails.trim()) || Boolean(deliverables.trim())

      if (!hasEvidenceAttachment) {
        setUpdateError(
          'A written explanation alone is not sufficient for review. Please attach at least one screenshot/document, GitHub link, or live demo URL.'
        )
        return
      }
      if (!hasVerificationDetails) {
        setUpdateError(
          'Please include testing details or completed deliverables before submitting for review.'
        )
        return
      }
    }

    setUpdateError('')
    onAddWorkUpdate(feature.id, {
      progress: submitForReview && pct < 100 ? 100 : pct,
      completedWork,
      pendingWork,
      blockers,
      githubUrl,
      demoUrl,
      testingDetails,
      deliverables,
      attachments,
      date: updateDate,
      submitForReview,
    })

    if (submitForReview) {
      setProgressInput(100)
      setUpdateNotice('Work and evidence submitted for Manager Review (SUBMITTED_FOR_REVIEW).')
    } else {
      setUpdateNotice('Work update saved. Feature status is In Progress.')
    }

    setCompletedWork('')
    setPendingWork('')
    setBlockers('')
    setGithubUrl('')
    setDemoUrl('')
    setTestingDetails('')
    setDeliverables('')
    setAttachments([])
    setFileError('')
    setReviewNotice('')
  }

  function handleReviewDecision(decision) {
    if (decision === 'REJECTED' && !reviewFeedback.trim()) {
      setReviewError('Feedback is required when rejecting a submission.')
      return
    }
    setReviewError('')
    onReviewFeature(feature.id, {
      decision,
      feedback: reviewFeedback,
    })
    setReviewFeedback('')
    setUpdateNotice('')
    setReviewNotice(
      decision === 'APPROVED'
        ? 'Submission approved. Feature marked as Completed.'
        : 'Submission rejected. Feature returned to owner for updates.'
    )
  }

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={handleBackdrop}
      role="dialog"
      aria-modal="true"
      aria-labelledby="fdm-title"
    >
      <div className="pm-modal fdm-modal">
        <div className="pm-modal__head">
          <div>
            <h2 id="fdm-title" className="pm-modal__title">Feature Details &amp; Review</h2>
            <p className="fdm-head-sub">{projectName}</p>
          </div>
          <button
            type="button"
            ref={closeRef}
            className="pm-modal__close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="pm-modal__body fdm-body">
          {/* ── A. FEATURE INFORMATION ─────────────────────────────────────── */}
          <section className="fdm-section" aria-labelledby="fdm-sec-info">
            <div className="fdm-section__head">
              <h3 id="fdm-sec-info" className="fdm-section__title">A. Feature Information</h3>
              <div className="pdm-badges">
                <span className={`pdm-badge ${PRIORITY_CLASS[feature.priority] ?? ''}`}>
                  {feature.priority}
                </span>
                <span className={`fdm-status ${STATUS_CLASS[feature.status] ?? ''}`}>
                  {STATUS_LABELS[feature.status] ?? feature.status}
                </span>
              </div>
            </div>

            <h4 className="pdm-proj-name">{feature.name}</h4>
            <p className="pdm-desc">
              {feature.description || 'No description provided for this feature.'}
            </p>

            <dl className="pdm-grid">
              <div className="pdm-grid__item">
                <dt>Assigned Feature Owner</dt>
                <dd className="fdm-owner">{feature.owner}</dd>
              </div>
              <div className="pdm-grid__item">
                <dt>Review Status</dt>
                <dd>
                  <span className={`fdm-review ${REVIEW_CLASS[feature.reviewStatus] ?? ''}`}>
                    {REVIEW_STATUS_LABELS[feature.reviewStatus] ?? feature.reviewStatus}
                  </span>
                </dd>
              </div>
              <div className="pdm-grid__item">
                <dt>Start Date</dt>
                <dd>{fmtDate(feature.startDate)}</dd>
              </div>
              <div className="pdm-grid__item">
                <dt>Due Date</dt>
                <dd>{fmtDate(feature.dueDate)}</dd>
              </div>
              <div className="pdm-grid__item">
                <dt>Last Updated</dt>
                <dd>{fmtDate(feature.lastUpdated)}</dd>
              </div>
              <div className="pdm-grid__item">
                <dt>Progress</dt>
                <dd>{feature.progress}%</dd>
              </div>
            </dl>

            <div className="pdm-progress">
              <div className="pdm-progress__header">
                <span className="pdm-progress__label">Overall Feature Progress</span>
                <span className="pdm-progress__pct">{feature.progress}%</span>
              </div>
              <div
                className="pdm-progress__bar"
                role="progressbar"
                aria-valuenow={feature.progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="pdm-progress__fill" style={{ width: `${feature.progress}%` }} />
              </div>
            </div>
          </section>

          {/* ── B. WORK UPDATES & EVIDENCE (Assigned Feature Owner) ────────── */}
          <section className="fdm-section" aria-labelledby="fdm-sec-updates">
            <div className="fdm-section__head">
              <h3 id="fdm-sec-updates" className="fdm-section__title">
                B. Work Updates &amp; Evidence <span className="fdm-section__tag">Owner: {feature.owner}</span>
              </h3>
            </div>

            {feature.status === FEATURE_STATUS.REJECTED && latestRejection && (
              <div className="fdm-banner fdm-banner--rejected" role="alert">
                <strong>Changes Requested by Manager:</strong> {latestRejection.feedback}
              </div>
            )}

            {updateNotice && (
              <div className="fdm-banner fdm-banner--success" role="status">
                {updateNotice}
              </div>
            )}

            {isCompleted ? (
              <p className="fdm-muted-note">
                This feature has been approved by the manager and marked as Completed.
              </p>
            ) : (
              <div className="fdm-form-box">
                <div className="pm-field-row">
                  <div className="pm-field">
                    <label className="pm-field__label" htmlFor="wu-progress">
                      Progress (%) <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="wu-progress"
                      type="number"
                      min={0}
                      max={100}
                      className="pm-field__input"
                      value={progressInput}
                      onChange={(e) => {
                        setProgressInput(e.target.value)
                        if (updateError) setUpdateError('')
                      }}
                    />
                  </div>
                  <div className="pm-field">
                    <label className="pm-field__label" htmlFor="wu-date">
                      Update Date <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="wu-date"
                      type="date"
                      className="pm-field__input"
                      value={updateDate}
                      onChange={(e) => {
                        setUpdateDate(e.target.value)
                        if (updateError) setUpdateError('')
                      }}
                    />
                  </div>
                </div>

                <div className="pm-field">
                  <label className="pm-field__label" htmlFor="wu-completed">
                    Completed Work Explanation <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="wu-completed"
                    className="pm-field__input pm-field__textarea"
                    rows={2}
                    placeholder="Describe what you implemented or completed…"
                    value={completedWork}
                    onChange={(e) => {
                      setCompletedWork(e.target.value)
                      if (updateError) setUpdateError('')
                    }}
                  />
                </div>

                <div className="pm-field-row">
                  <div className="pm-field">
                    <label className="pm-field__label" htmlFor="wu-deliverables">
                      Completed Deliverables
                    </label>
                    <input
                      id="wu-deliverables"
                      type="text"
                      className="pm-field__input"
                      placeholder="e.g. PricingCalculator.jsx, API endpoint, QA doc"
                      value={deliverables}
                      onChange={(e) => {
                        setDeliverables(e.target.value)
                        if (updateError) setUpdateError('')
                      }}
                    />
                  </div>
                  <div className="pm-field">
                    <label className="pm-field__label" htmlFor="wu-testing">
                      Testing Details
                    </label>
                    <input
                      id="wu-testing"
                      type="text"
                      className="pm-field__input"
                      placeholder="e.g. 14/14 unit tests pass, tested mobile & desktop"
                      value={testingDetails}
                      onChange={(e) => {
                        setTestingDetails(e.target.value)
                        if (updateError) setUpdateError('')
                      }}
                    />
                  </div>
                </div>

                <div className="pm-field-row">
                  <div className="pm-field">
                    <label className="pm-field__label" htmlFor="wu-github">
                      GitHub Repo / PR / Commit Link
                    </label>
                    <input
                      id="wu-github"
                      type="url"
                      className="pm-field__input"
                      placeholder="https://github.com/org/repo/pull/12"
                      value={githubUrl}
                      onChange={(e) => {
                        setGithubUrl(e.target.value)
                        if (updateError) setUpdateError('')
                      }}
                    />
                  </div>
                  <div className="pm-field">
                    <label className="pm-field__label" htmlFor="wu-demo">
                      Live Demo URL
                    </label>
                    <input
                      id="wu-demo"
                      type="url"
                      className="pm-field__input"
                      placeholder="https://staging.example.com/feature"
                      value={demoUrl}
                      onChange={(e) => {
                        setDemoUrl(e.target.value)
                        if (updateError) setUpdateError('')
                      }}
                    />
                  </div>
                </div>

                <div className="pm-field-row">
                  <div className="pm-field">
                    <label className="pm-field__label" htmlFor="wu-pending">Pending Work</label>
                    <input
                      id="wu-pending"
                      type="text"
                      className="pm-field__input"
                      placeholder="Remaining tasks or polish…"
                      value={pendingWork}
                      onChange={(e) => setPendingWork(e.target.value)}
                    />
                  </div>
                  <div className="pm-field">
                    <label className="pm-field__label" htmlFor="wu-blockers">Blockers</label>
                    <input
                      id="wu-blockers"
                      type="text"
                      className="pm-field__input"
                      placeholder="Any dependencies or blockers…"
                      value={blockers}
                      onChange={(e) => setBlockers(e.target.value)}
                    />
                  </div>
                </div>

                {/* Evidence Attachments */}
                <div className="fdm-attach-box">
                  <div className="fdm-attach-head">
                    <div>
                      <span className="pm-field__label">Evidence Attachments (Screenshots &amp; Documents)</span>
                      <p className="fdm-attach-hint">
                        Max 5 MB per file. Allowed: PNG, JPG, WEBP, GIF, PDF, DOC, DOCX, TXT, MD, CSV, XLSX, ZIP. Local browser preview only (not permanently stored).
                      </p>
                    </div>
                    <label className="fdm-upload-btn" htmlFor="wu-files">
                      Upload Files
                      <input
                        id="wu-files"
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept=".png,.jpg,.jpeg,.webp,.gif,.pdf,.txt,.md,.csv,.doc,.docx,.xlsx,.zip"
                        onChange={handleFilesSelected}
                        className="fdm-upload-input"
                      />
                    </label>
                  </div>

                  {fileError && (
                    <p className="pm-field__error" role="alert">{fileError}</p>
                  )}

                  {attachments.length > 0 && (
                    <ul className="fdm-attach-list" role="list">
                      {attachments.map((att) => (
                        <li key={att.id} className="fdm-attach-item">
                          <div className="fdm-attach-left">
                            {att.isImage && (
                              <img src={att.url} alt={att.name} className="fdm-attach-thumb" />
                            )}
                            <div className="fdm-attach-meta">
                              <span className="fdm-attach-name">{att.name}</span>
                              <span className="fdm-attach-size">{formatFileSize(att.size)}</span>
                            </div>
                          </div>
                          <div className="fdm-attach-actions">
                            {att.isImage && (
                              <button
                                type="button"
                                className="evd-mini-btn"
                                onClick={() => setPreviewImage(att)}
                              >
                                Preview
                              </button>
                            )}
                            <button
                              type="button"
                              className="fdm-remove-btn"
                              onClick={() => handleRemoveAttachment(att.id)}
                              aria-label={`Remove ${att.name}`}
                            >
                              Remove
                            </button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {updateError && (
                  <p className="pm-field__error" role="alert">{updateError}</p>
                )}

                <div className="fdm-btn-row">
                  <button
                    type="button"
                    className="pm-btn pm-btn--cancel"
                    onClick={() => handleWorkSubmit(false)}
                  >
                    Save Work Update
                  </button>
                  <button
                    type="button"
                    className="pm-btn pm-btn--save"
                    onClick={() => handleWorkSubmit(true)}
                  >
                    Submit Evidence for Review
                  </button>
                </div>
              </div>
            )}

            {/* Chronological Work Updates List */}
            <div className="fdm-history">
              <h4 className="fdm-history__heading">
                Previous Submissions &amp; Updates ({workUpdates.length})
              </h4>
              {workUpdates.length === 0 ? (
                <p className="fdm-muted-note">No work updates have been posted yet.</p>
              ) : (
                <ol className="fdm-timeline">
                  {workUpdates.map((wu) => (
                    <li key={wu.id} className="fdm-timeline__item">
                      <div className="fdm-timeline__top">
                        <span className="fdm-timeline__author">{wu.author}</span>
                        <span className="fdm-timeline__pct">{wu.progress}%</span>
                        <span className="fdm-timeline__date">{wu.createdAt}</span>
                      </div>
                      <p className="fdm-timeline__text">{wu.completedWork}</p>
                      <div className="fdm-timeline__extras">
                        <span><strong>Pending:</strong> {wu.pendingWork}</span>
                        <span><strong>Blockers:</strong> {wu.blockers}</span>
                      </div>
                      <EvidenceDisplay update={wu} onPreviewImage={setPreviewImage} />
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>

          {/* ── C. MANAGER REVIEW ──────────────────────────────────────────── */}
          <section className="fdm-section" aria-labelledby="fdm-sec-review">
            <div className="fdm-section__head">
              <h3 id="fdm-sec-review" className="fdm-section__title">C. Manager Review</h3>
              <span className={`fdm-review ${REVIEW_CLASS[feature.reviewStatus] ?? ''}`}>
                {REVIEW_STATUS_LABELS[feature.reviewStatus] ?? feature.reviewStatus}
              </span>
            </div>

            {reviewNotice && (
              <div className="fdm-banner fdm-banner--success" role="status">
                {reviewNotice}
              </div>
            )}

            {/* Latest Submitted Work & Evidence for Manager Inspection */}
            {latestSubmission && (
              <div className="fdm-submitted-panel">
                <div className="fdm-submitted-panel__head">
                  <strong>Latest Submitted Work</strong>
                  <span className="fdm-timeline__date">{latestSubmission.createdAt}</span>
                </div>
                <p className="fdm-timeline__text">{latestSubmission.completedWork}</p>
                <EvidenceDisplay update={latestSubmission} onPreviewImage={setPreviewImage} />
              </div>
            )}

            {isAwaitingReview ? (
              <div className="fdm-review-box">
                <p className="fdm-review-box__prompt">
                  Inspect the submitted screenshots, files, GitHub/demo links, and testing details above before approving. Only manager approval moves this feature to <strong>Completed</strong>.
                </p>

                <div className={`pm-field ${reviewError ? 'pm-field--error' : ''}`}>
                  <label className="pm-field__label" htmlFor="mgr-feedback">
                    Manager Feedback (required when rejecting, optional when approving)
                  </label>
                  <textarea
                    id="mgr-feedback"
                    className="pm-field__input pm-field__textarea"
                    rows={2}
                    placeholder="Write review notes or requested changes…"
                    value={reviewFeedback}
                    onChange={(e) => {
                      setReviewFeedback(e.target.value)
                      if (reviewError) setReviewError('')
                    }}
                  />
                  {reviewError && (
                    <span className="pm-field__error" role="alert">{reviewError}</span>
                  )}
                </div>

                <div className="fdm-btn-row">
                  <button
                    type="button"
                    className="fdm-btn fdm-btn--reject"
                    onClick={() => handleReviewDecision('REJECTED')}
                  >
                    Reject Submission
                  </button>
                  <button
                    type="button"
                    className="fdm-btn fdm-btn--approve"
                    onClick={() => handleReviewDecision('APPROVED')}
                  >
                    Approve &amp; Complete
                  </button>
                </div>
              </div>
            ) : (
              <p className="fdm-muted-note">
                {feature.status === FEATURE_STATUS.COMPLETED
                  ? 'This feature submission has been approved.'
                  : 'No submission is currently awaiting review. The feature owner must attach evidence and submit for review in Section B.'}
              </p>
            )}

            {/* Review History */}
            <div className="fdm-history">
              <h4 className="fdm-history__heading">
                Review History ({reviewHistory.length})
              </h4>
              {reviewHistory.length === 0 ? (
                <p className="fdm-muted-note">No manager reviews recorded yet.</p>
              ) : (
                <ol className="fdm-timeline">
                  {reviewHistory.map((rev) => (
                    <li key={rev.id} className="fdm-timeline__item">
                      <div className="fdm-timeline__top">
                        <span
                          className={`fdm-decision ${
                            rev.decision === 'APPROVED'
                              ? 'fdm-decision--approved'
                              : 'fdm-decision--rejected'
                          }`}
                        >
                          {rev.decision === 'APPROVED' ? 'Approved' : 'Rejected'}
                        </span>
                        <span className="fdm-timeline__author">{rev.reviewer}</span>
                        <span className="fdm-timeline__date">{rev.createdAt}</span>
                      </div>
                      <p className="fdm-timeline__text">{rev.feedback}</p>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>

          <p className="pdm-sample-note">
            * Demo mode only — uploaded files use local browser previews and are stored in React state, not permanently saved to a server.
          </p>
        </div>

        <div className="pm-modal__footer">
          <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose}>
            Close
          </button>
        </div>
      </div>

      {/* Image Preview Lightbox */}
      {previewImage && (
        <div
          className="fdm-lightbox"
          onClick={() => setPreviewImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${previewImage.name}`}
        >
          <div className="fdm-lightbox__card" onClick={(e) => e.stopPropagation()}>
            <div className="fdm-lightbox__head">
              <span className="fdm-lightbox__title">{previewImage.name}</span>
              <div className="fdm-lightbox__actions">
                <a
                  href={previewImage.url}
                  download={previewImage.name}
                  className="evd-mini-btn evd-mini-btn--dl"
                >
                  Download
                </a>
                <button
                  type="button"
                  className="pm-modal__close"
                  onClick={() => setPreviewImage(null)}
                  aria-label="Close image preview"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            </div>
            <div className="fdm-lightbox__body">
              <img src={previewImage.url} alt={previewImage.name} className="fdm-lightbox__img" />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
