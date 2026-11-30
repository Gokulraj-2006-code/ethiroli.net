import { formatFileSize } from '../../services/featureService'
import './EvidenceDisplay.css'

export function EvidenceDisplay({ update, onPreviewImage }) {
  if (!update) return null

  const attachments = update.attachments || []
  const images = attachments.filter((att) => att.isImage)
  const documents = attachments.filter((att) => !att.isImage)
  const hasLinks = Boolean(update.githubUrl || update.demoUrl)
  const hasDetails = Boolean(update.testingDetails || update.deliverables)

  if (!hasLinks && !hasDetails && attachments.length === 0) {
    return null
  }

  return (
    <div className="evd-wrap">
      {/* Links */}
      {hasLinks && (
        <div className="evd-links">
          {update.githubUrl && (
            <a
              href={update.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="evd-link evd-link--github"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
              </svg>
              GitHub / PR / Commit
            </a>
          )}
          {update.demoUrl && (
            <a
              href={update.demoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="evd-link evd-link--demo"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              Live Demo
            </a>
          )}
        </div>
      )}

      {/* Testing & Deliverables */}
      {hasDetails && (
        <div className="evd-details">
          {update.deliverables && (
            <p className="evd-detail-line">
              <strong>Deliverables:</strong> {update.deliverables}
            </p>
          )}
          {update.testingDetails && (
            <p className="evd-detail-line">
              <strong>Testing Details:</strong> {update.testingDetails}
            </p>
          )}
        </div>
      )}

      {/* Screenshot Previews */}
      {images.length > 0 && (
        <div className="evd-media">
          <span className="evd-sublabel">Screenshots ({images.length})</span>
          <div className="evd-thumbs">
            {images.map((img) => (
              <div key={img.id} className="evd-thumb-card">
                <button
                  type="button"
                  className="evd-thumb-btn"
                  onClick={() => onPreviewImage(img)}
                  aria-label={`Preview screenshot ${img.name}`}
                >
                  <img src={img.url} alt={img.name} className="evd-thumb-img" />
                </button>
                <div className="evd-thumb-meta">
                  <span className="evd-file-name" title={img.name}>{img.name}</span>
                  <div className="evd-thumb-actions">
                    <button
                      type="button"
                      className="evd-mini-btn"
                      onClick={() => onPreviewImage(img)}
                    >
                      Preview
                    </button>
                    <a
                      href={img.url}
                      download={img.name}
                      className="evd-mini-btn evd-mini-btn--dl"
                    >
                      Download
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Document Attachments */}
      {documents.length > 0 && (
        <div className="evd-docs">
          <span className="evd-sublabel">Documents ({documents.length})</span>
          <ul className="evd-doc-list" role="list">
            {documents.map((doc) => (
              <li key={doc.id} className="evd-doc-item">
                <span className="evd-doc-info">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  <span className="evd-file-name">{doc.name}</span>
                  <span className="evd-file-size">({formatFileSize(doc.size)})</span>
                </span>
                <a
                  href={doc.url}
                  download={doc.name}
                  className="evd-mini-btn evd-mini-btn--dl"
                >
                  Download
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
