import React, { useCallback, useEffect, useRef, useState } from 'react';
import managerPortalApi, { getDisplayTaskStatus } from '../../services/managerPortalApi.js';
import { useManagerPortal } from '../../context/useManagerPortal.js';
import '../projects/ProjectModal.css';
import '../features/FeatureDetailsModal.css';

function fmtDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
}

export function TaskReviewModal({ taskId, onClose }) {
  const { approveTask, rejectTask } = useManagerPortal();
  const [task, setTask] = useState(null);
  const [history, setHistory] = useState([]);
  const [comments, setComments] = useState([]);
  const [attachments, setAttachments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [reviewNote, setReviewNote] = useState('');
  const [reviewError, setReviewError] = useState('');
  const [reviewNotice, setReviewNotice] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);

  const backdropRef = useRef(null);

  const loadTaskDetail = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    setError('');
    try {
      const [detail, hist, comm, att] = await Promise.all([
        managerPortalApi.getTask(taskId),
        managerPortalApi.getTaskHistory(taskId),
        managerPortalApi.getTaskComments(taskId).catch(() => []),
        managerPortalApi.getTaskAttachments(taskId).catch(() => []),
      ]);
      setTask(detail);
      setHistory(Array.isArray(hist) ? hist : []);
      setComments(Array.isArray(comm) ? comm : (detail?.comments || []));
      setAttachments(Array.isArray(att) ? att : (detail?.attachments || []));
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Unable to load task details.');
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    loadTaskDetail();
  }, [loadTaskDetail]);

  useEffect(() => {
    if (!taskId) return undefined;
    const handleTaskEvent = (e) => {
      const payload = e?.detail?.payload;
      const targetId = payload?.taskId || payload?.id;
      if (!targetId || String(targetId) === String(taskId)) {
        loadTaskDetail();
      }
    };
    window.addEventListener('ethiroli:task-event', handleTaskEvent);
    return () => window.removeEventListener('ethiroli:task-event', handleTaskEvent);
  }, [taskId, loadTaskDetail]);

  useEffect(() => {
    if (!taskId) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !reviewing) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [taskId, reviewing, onClose]);

  if (!taskId) return null;

  const handleDecision = async (approve) => {
    if (reviewing) return;
    if (!approve && !reviewNote.trim()) {
      setReviewError('Feedback is required when requesting changes.');
      return;
    }
    setReviewing(true);
    setReviewError('');
    setReviewNotice('');
    try {
      if (approve) {
        await approveTask(taskId, { review_note: reviewNote.trim() || undefined });
        setReviewNotice('Submission approved. Task marked as Completed.');
      } else {
        await rejectTask(taskId, { review_note: reviewNote.trim() });
        setReviewNotice('Changes requested. Task returned to employee.');
      }
      setReviewNote('');
      await loadTaskDetail();
    } catch (err) {
      setReviewError(err?.response?.data?.message || err?.message || 'Unable to submit review.');
    } finally {
      setReviewing(false);
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    const body = commentText.trim();
    if (!body || commentSubmitting) return;
    setCommentSubmitting(true);
    setReviewError('');
    try {
      await managerPortalApi.addTaskComment(taskId, body);
      setCommentText('');
      await loadTaskDetail();
    } catch (err) {
      setReviewError(err?.response?.data?.message || err?.message || 'Unable to post comment.');
    } finally {
      setCommentSubmitting(false);
    }
  };

  const progress = Math.round(Number(task?.progress_percent ?? 0));
  const evidence = task?.submission_evidence || null;
  const isUnderReview = task?.status === 'UNDER_REVIEW';

  return (
    <div
      className="pm-backdrop"
      ref={backdropRef}
      onClick={(e) => {
        if (e.target === backdropRef.current && !reviewing) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="trm-title"
    >
      <div className="pm-modal fdm-modal">
        <div className="pm-modal__head">
          <div>
            <h2 id="trm-title" className="pm-modal__title">Task Details &amp; Manager Review</h2>
            <p className="fdm-head-sub">{task?.project_name || 'Assigned Task'}</p>
          </div>
          <button
            type="button"
            className="pm-modal__close"
            onClick={onClose}
            disabled={reviewing}
            aria-label="Close modal"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="pm-modal__body fdm-body">
          {loading && <div className="p-3 text-secondary">Loading task details…</div>}
          {!loading && error && (
            <div className="alert alert-danger" role="alert">{error}</div>
          )}

          {!loading && !error && task && (
            <>
              <section className="fdm-section">
                <div className="fdm-section__head">
                  <h3 className="fdm-section__title">A. Task Overview</h3>
                  <div className="pdm-badges">
                    <span className="pdm-badge pdm-badge--medium">{task.priority}</span>
                    <span className="fdm-status fdm-status--progress">{getDisplayTaskStatus(task)}</span>
                  </div>
                </div>
                <h4 className="pdm-proj-name">{task.description}</h4>
                {task.module_name && (
                  <p className="pdm-desc mb-1"><strong>Module:</strong> {task.module_name}</p>
                )}
                {task.module_description && (
                  <p className="pdm-desc mb-2">{task.module_description}</p>
                )}
                {task.assignment_instructions && (
                  <p className="pdm-desc mb-2"><strong>Assignment Instructions:</strong> {task.assignment_instructions}</p>
                )}
                {task.feature_name && (
                  <p className="pdm-desc mb-2"><strong>Feature:</strong> {task.feature_name}</p>
                )}
                {task.expected_deliverables && (
                  <p className="pdm-desc mb-3"><strong>Expected Deliverables:</strong> {task.expected_deliverables}</p>
                )}
                {Array.isArray(task.module_features_snapshot) && task.module_features_snapshot.length > 0 && (
                  <div className="mb-3 p-2 rounded" style={{ background: 'var(--cmp-slate-50)', border: '1px solid var(--cmp-slate-200)' }}>
                    <div className="small fw-semibold mb-1">
                      Module Features ({task.module_features_snapshot.length})
                    </div>
                    <ul className="mb-0 ps-3 small">
                      {task.module_features_snapshot.map((feat, idx) => (
                        <li key={feat.id || idx} className="mb-1">
                          <strong>{feat.name}</strong>
                          {feat.description ? ` — ${feat.description}` : ''}
                          {feat.expected_deliverables ? (
                            <div className="text-muted">Deliverables: {feat.expected_deliverables}</div>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <dl className="pdm-grid">
                  <div className="pdm-grid__item">
                    <dt>Assigned Employee</dt>
                    <dd className="fdm-owner">{task.assigned_to_name || 'Unassigned'}</dd>
                  </div>
                  <div className="pdm-grid__item">
                    <dt>Deadline</dt>
                    <dd>{fmtDate(task.due_date)}</dd>
                  </div>
                  <div className="pdm-grid__item">
                    <dt>Progress</dt>
                    <dd>{progress}%</dd>
                  </div>
                  <div className="pdm-grid__item">
                    <dt>Rejections</dt>
                    <dd>{Number(task.rejection_count || 0)}</dd>
                  </div>
                  <div className="pdm-grid__item">
                    <dt>Submitted At</dt>
                    <dd>{fmtDateTime(task.submitted_at)}</dd>
                  </div>
                  <div className="pdm-grid__item">
                    <dt>Reviewed At</dt>
                    <dd>{fmtDateTime(task.reviewed_at)}</dd>
                  </div>
                </dl>

                <div className="pdm-progress mt-3">
                  <div className="pdm-progress__header">
                    <span className="pdm-progress__label">Current Progress</span>
                    <span className="pdm-progress__pct">{progress}%</span>
                  </div>
                  <div className="pdm-progress__bar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                    <div className="pdm-progress__fill" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              </section>

              <section className="fdm-section">
                <div className="fdm-section__head">
                  <h3 className="fdm-section__title">B. Work Submission, Evidence &amp; Comments</h3>
                </div>
                {task.submission_note ? (
                  <div className="p-3 rounded bg-light mb-3">
                    <div className="small text-secondary fw-semibold mb-1">Employee Submission Note</div>
                    <div>{task.submission_note}</div>
                  </div>
                ) : (
                  <p className="text-secondary small mb-2">No work submission note yet.</p>
                )}

                {evidence && (
                  <div className="p-3 rounded border mb-3 small">
                    {evidence.github_url && (
                      <div className="mb-1">
                        <strong>GitHub / PR:</strong>{' '}
                        <a href={evidence.github_url} target="_blank" rel="noopener noreferrer">{evidence.github_url}</a>
                      </div>
                    )}
                    {evidence.demo_url && (
                      <div className="mb-1">
                        <strong>Live Demo:</strong>{' '}
                        <a href={evidence.demo_url} target="_blank" rel="noopener noreferrer">{evidence.demo_url}</a>
                      </div>
                    )}
                    {evidence.deliverables && (
                      <div className="mb-1"><strong>Deliverables:</strong> {evidence.deliverables}</div>
                    )}
                    {evidence.testing_details && (
                      <div><strong>Testing Details:</strong> {evidence.testing_details}</div>
                    )}
                  </div>
                )}

                {attachments.length > 0 && (
                  <div className="mb-3">
                    <div className="small fw-semibold mb-1">Attachments ({attachments.length})</div>
                    <ul className="list-group list-group-flush">
                      {attachments.map((att) => (
                        <li key={att.id} className="list-group-item px-0 d-flex justify-content-between align-items-center small">
                          <span>{att.file_name}</span>
                          <a href={att.file_url} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-primary">
                            Open
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <div className="small fw-semibold mb-1">Comments ({comments.length})</div>
                  {comments.length > 0 ? (
                    <ul className="list-group list-group-flush mb-2">
                      {comments.map((c) => (
                        <li key={c.id} className="list-group-item px-0 small">
                          <strong>{c.author_name}:</strong> {c.body}{' '}
                          <span className="text-secondary">({fmtDateTime(c.created_at)})</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-secondary small mb-2">No comments yet.</p>
                  )}
                  <form className="d-flex gap-2" onSubmit={handleAddComment}>
                    <input
                      type="text"
                      className="form-control form-control-sm"
                      placeholder="Reply to employee…"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      disabled={commentSubmitting}
                    />
                    <button
                      type="submit"
                      className="btn btn-sm btn-outline-primary"
                      disabled={commentSubmitting || !commentText.trim()}
                    >
                      {commentSubmitting ? 'Posting…' : 'Send'}
                    </button>
                  </form>
                </div>
              </section>

              <section className="fdm-section">
                <div className="fdm-section__head">
                  <h3 className="fdm-section__title">C. Manager Review</h3>
                </div>
                {reviewNotice && <div className="alert alert-success py-2 small" role="status">{reviewNotice}</div>}
                {reviewError && <div className="alert alert-danger py-2 small" role="alert">{reviewError}</div>}
                {task.review_note && (
                  <div className="p-2 rounded bg-light small mb-3">
                    <strong>Latest Manager Feedback:</strong> {task.review_note}
                  </div>
                )}

                {isUnderReview ? (
                  <div>
                    <label className="pm-field__label mb-1" htmlFor="trm-review-note">
                      Manager Feedback (required to request changes)
                    </label>
                    <textarea
                      id="trm-review-note"
                      className="pm-field__input pm-field__textarea mb-3"
                      rows={3}
                      placeholder="Provide approval remarks or specific changes required…"
                      value={reviewNote}
                      onChange={(e) => {
                        setReviewNote(e.target.value);
                        if (reviewError) setReviewError('');
                      }}
                    />
                    <div className="d-flex gap-2 flex-wrap">
                      <button
                        type="button"
                        className="pm-btn pm-btn--save"
                        disabled={reviewing}
                        onClick={() => handleDecision(true)}
                      >
                        {reviewing ? 'Submitting…' : 'Approve & Complete'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-danger"
                        disabled={reviewing}
                        onClick={() => handleDecision(false)}
                      >
                        Request Changes
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-secondary small mb-0">
                    Review actions are available when the employee submits the task for review (`Submitted for Review`).
                  </p>
                )}
              </section>

              <section className="fdm-section">
                <div className="fdm-section__head">
                  <h3 className="fdm-section__title">D. Submission &amp; Review History ({history.length})</h3>
                </div>
                {history.length === 0 ? (
                  <p className="text-secondary small mb-0">No history recorded yet.</p>
                ) : (
                  <ul className="list-group list-group-flush">
                    {history.map((h) => (
                      <li key={h.id} className="list-group-item px-0 small">
                        <div className="d-flex justify-content-between">
                          <strong>{h.event_type}</strong>
                          <span className="text-secondary">{fmtDateTime(h.created_at)}</span>
                        </div>
                        <div className="text-secondary">
                          {h.actor_name}
                          {h.from_status || h.to_status ? ` · ${h.from_status || '—'} -> ${h.to_status || '—'}` : ''}
                        </div>
                        {h.note && <div className="mt-1">{h.note}</div>}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>

        <div className="pm-modal__footer">
          <button type="button" className="pm-btn pm-btn--cancel" onClick={onClose} disabled={reviewing}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
