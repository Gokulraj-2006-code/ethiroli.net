import React, { useEffect } from 'react';

/**
 * Shared confirmation dialog used by HR destructive actions.
 * Returns a promise from `confirm()` through ConfirmProvider.
 */
export default function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message = 'This action cannot be undone.',
  confirmLabel = 'Delete',
  cancelLabel = 'Cancel',
  danger = true,
  busy = false,
  onConfirm,
  onCancel
}) {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (event) => {
      if (event.key === 'Escape' && !busy) onCancel?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="modal d-block confirm-dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-message"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel?.();
      }}
      style={{ background: 'rgba(0,0,0,0.55)', overflowY: 'auto' }}
    >
      <div className="modal-dialog modal-dialog-centered" role="document">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="h5 modal-title" id="confirm-dialog-title">
              <i className={`bi ${danger ? 'bi-exclamation-triangle-fill text-danger' : 'bi-question-circle-fill text-primary'} me-2`} />
              {title}
            </h2>
            <button type="button" className="btn-close" onClick={onCancel} disabled={busy} aria-label="Close" />
          </div>
          <div className="modal-body" id="confirm-dialog-message">
            <p className="mb-0" style={{ whiteSpace: 'pre-wrap' }}>{message}</p>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={busy}>
              {cancelLabel}
            </button>
            <button
              type="button"
              className={danger ? 'btn btn-danger' : 'btn btn-primary'}
              onClick={onConfirm}
              disabled={busy}
            >
              {busy ? <><span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />Working…</> : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
