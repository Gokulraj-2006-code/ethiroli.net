import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import '../../styles/career-book.css';

const icons = {
    briefcase: (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="2.5" y="7" width="19" height="13" rx="2.5" />
            <path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7" />
            <path d="M2.5 12.5h19" />
        </svg>
    ),
    pin: (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 21s7-5.4 7-11a7 7 0 1 0-14 0c0 5.6 7 11 7 11Z" />
            <circle cx="12" cy="10" r="2.5" />
        </svg>
    ),
    arrow: (
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
        </svg>
    ),
    close: (
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
        </svg>
    ),
};

const getTags = (job) => {
    if (Array.isArray(job.tags) && job.tags.length) return job.tags;
    return job.skills
        .split(',')
        .map((item) => item.trim().replace(/\.$/, ''))
        .filter(Boolean);
};

const CareerBook = ({ openings, onApply }) => {
    const [activeIndex, setActiveIndex] = useState(null);
    const activeJob = activeIndex === null ? null : openings[activeIndex];
    const dialogRef = useRef(null);
    const closeRef = useRef(null);

    useEffect(() => {
        if (!activeJob) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus({ preventScroll: true });

        const onKeyDown = (event) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                setActiveIndex(null);
            }
        };
        document.addEventListener('keydown', onKeyDown);

        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [activeJob]);

    return (
        <>
            <div className="career-openings-grid">
                {openings.map((job, index) => {
                    const tags = getTags(job);
                    const visibleTags = tags.slice(0, 4);
                    const moreCount = tags.length - visibleTags.length;

                    return (
                        <article className="career-job-card" key={job.title}>
                            <h3>{job.title}</h3>

                            <ul className="career-job-meta">
                                <li>{icons.briefcase}<span>Internship</span></li>
                                <li>{icons.pin}<span>Salem, Tamil Nadu</span></li>
                                <li className="career-job-meta__remote">Hybrid / Remote friendly</li>
                            </ul>

                            <div className="career-job-divider" aria-hidden="true"></div>

                            <div className="career-job-tags">
                                {visibleTags.map((tag) => (
                                    <span key={tag}>{tag}</span>
                                ))}
                                {moreCount > 0 ? <span className="career-job-tags__more">+{moreCount}</span> : null}
                            </div>

                            <button
                                type="button"
                                className="career-job-view"
                                onClick={() => setActiveIndex(index)}
                                aria-haspopup="dialog"
                            >
                                View Position {icons.arrow}
                            </button>
                        </article>
                    );
                })}
            </div>

            {activeJob && typeof document !== 'undefined'
                ? createPortal(
                    <div
                        className="career-view-backdrop"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="career-view-title"
                        onClick={() => setActiveIndex(null)}
                    >
                        <div
                            className="career-view-modal"
                            ref={dialogRef}
                            onClick={(event) => event.stopPropagation()}
                        >
                            <button
                                type="button"
                                className="career-view-close"
                                ref={closeRef}
                                onClick={() => setActiveIndex(null)}
                                aria-label="Close position details"
                            >
                                {icons.close}
                            </button>

                            <div className="career-view-head">
                                <span className="career-view-badge">Internship</span>
                                <h2 id="career-view-title">{activeJob.title}</h2>
                                <ul className="career-view-meta">
                                    <li>{icons.briefcase}<span>Internship</span></li>
                                    <li>{icons.pin}<span>Salem, Tamil Nadu</span></li>
                                    <li className="career-job-meta__remote">Hybrid / Remote friendly</li>
                                </ul>
                            </div>

                            <div className="career-view-body">
                                <p className="career-view-summary">{activeJob.summary}</p>

                                <div className="career-view-block">
                                    <h4>Responsibilities</h4>
                                    <ul>
                                        {activeJob.responsibilities.map((item) => (
                                            <li key={item}>{item}</li>
                                        ))}
                                    </ul>
                                </div>

                                <div className="career-view-block">
                                    <h4>Skills</h4>
                                    <p>{activeJob.skills}</p>
                                </div>

                                <div className="career-view-block">
                                    <h4>What You&apos;ll Gain</h4>
                                    <p>{activeJob.gain}</p>
                                </div>
                            </div>

                            <div className="career-view-actions">
                                <button
                                    type="button"
                                    className="btn career-view-apply"
                                    onClick={() => {
                                        const role = activeJob.role;
                                        setActiveIndex(null);
                                        onApply(role);
                                    }}
                                >
                                    Apply Now {icons.arrow}
                                </button>
                                <button
                                    type="button"
                                    className="career-view-dismiss"
                                    onClick={() => setActiveIndex(null)}
                                >
                                    Back to Openings
                                </button>
                            </div>
                        </div>
                    </div>,
                    document.body
                )
                : null}
        </>
    );
};

export default CareerBook;
