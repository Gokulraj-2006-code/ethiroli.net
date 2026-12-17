import React, { useCallback, useEffect, useRef, useState } from 'react';
import '../../styles/career-book.css';

const FLIP_MS = 700;

const pad = (value) => String(value + 1).padStart(2, '0');

function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => (
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  ));

  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = (event) => setMatches(event.matches);
    setMatches(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else mq.removeListener(onChange);
    };
  }, [query]);

  return matches;
}

const prefersReducedMotion = () => (
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
);

const PageHead = ({ left, right }) => (
  <div className="career-book__page-head">
    <span className="career-book__running">{left}</span>
    <span className="career-book__folio">{right}</span>
  </div>
);

const RoleHeading = ({ job, index }) => (
  <div className="career-book__role">
    <span className="career-book__index" aria-hidden="true">{pad(index)}</span>
    <div>
      <p className="career-book__kicker">Internship opening</p>
      <h3>{job.title}</h3>
    </div>
  </div>
);

const Block = ({ label, children }) => (
  <div className="career-book__block">
    <p className="career-book__label">{label}</p>
    {children}
  </div>
);

const ApplyAction = ({ role, onApply, interactive }) => (
  interactive ? (
    <button
      type="button"
      className="btn career-book__apply"
      onClick={(event) => {
        event.stopPropagation();
        onApply(role);
      }}
    >
      Apply Now
    </button>
  ) : (
    <span className="btn career-book__apply" aria-hidden="true">Apply Now</span>
  )
);

const ResponsibilitiesList = ({ items }) => (
  <ul className="career-book__list">
    {items.map((item) => (
      <li key={item}>{item}</li>
    ))}
  </ul>
);

const LeftPageContent = ({ job, index, total, interactive, onApply, hint }) => (
  <>
    <span className="career-book__watermark" aria-hidden="true">{pad(index)}</span>
    <PageHead left="Ethiroli Careers" right={`${pad(index)} / ${pad(total - 1)}`} />
    <RoleHeading job={job} index={index} />
    <Block label="Role summary">
      <p className="career-book__text">{job.summary}</p>
    </Block>
    <Block label="Skills required">
      <p className="career-book__text">{job.skills}</p>
    </Block>
    <div className="career-book__footer">
      <ApplyAction role={job.role} onApply={onApply} interactive={interactive} />
      {hint}
    </div>
  </>
);

const RightPageContent = ({ job, index, total, hint }) => (
  <>
    <span className="career-book__watermark career-book__watermark--right" aria-hidden="true">{pad(index)}</span>
    <PageHead left={job.role} right="Role details" />
    <Block label="Responsibilities">
      <ResponsibilitiesList items={job.responsibilities} />
    </Block>
    <Block label="What you gain">
      <p className="career-book__text">{job.gain}</p>
    </Block>
    <div className="career-book__footer career-book__footer--right">
      {hint}
    </div>
  </>
);

const MobilePageContent = ({ job, index, total, interactive, onApply, hint }) => (
  <>
    <span className="career-book__watermark" aria-hidden="true">{pad(index)}</span>
    <PageHead left="Ethiroli Careers" right={`${pad(index)} / ${pad(total - 1)}`} />
    <RoleHeading job={job} index={index} />
    <Block label="Role summary">
      <p className="career-book__text">{job.summary}</p>
    </Block>
    <Block label="Responsibilities">
      <ResponsibilitiesList items={job.responsibilities} />
    </Block>
    <Block label="Skills required">
      <p className="career-book__text">{job.skills}</p>
    </Block>
    <Block label="What you gain">
      <p className="career-book__text">{job.gain}</p>
    </Block>
    <div className="career-book__footer">
      <ApplyAction role={job.role} onApply={onApply} interactive={interactive} />
      {hint}
    </div>
  </>
);

const CareerBook = ({ openings, onApply }) => {
  const total = openings.length;
  const [current, setCurrent] = useState(0);
  const [flip, setFlip] = useState(null);
  const [turn, setTurn] = useState(null);
  const isMobile = useMediaQuery('(max-width: 760px)');
  const touchStart = useRef(null);
  const swipedRef = useRef(false);
  const tabsRef = useRef(null);

  const busy = Boolean(flip || turn);
  const canPrev = current > 0;
  const canNext = current < total - 1;

  const goNext = useCallback(() => {
    if (busy || current >= total - 1) return;
    const target = current + 1;
    if (prefersReducedMotion()) {
      setCurrent(target);
      return;
    }
    if (isMobile) setTurn({ dir: 'next', from: current, to: target });
    else setFlip({ dir: 'next', from: current, to: target });
  }, [busy, current, total, isMobile]);

  const goPrev = useCallback(() => {
    if (busy || current <= 0) return;
    const target = current - 1;
    if (prefersReducedMotion()) {
      setCurrent(target);
      return;
    }
    if (isMobile) setTurn({ dir: 'prev', from: current, to: target });
    else setFlip({ dir: 'prev', from: current, to: target });
  }, [busy, current, isMobile]);

  useEffect(() => {
    const pending = flip || turn;
    if (!pending) return undefined;
    const timer = window.setTimeout(() => {
      setCurrent(pending.to);
      setFlip(null);
      setTurn(null);
    }, FLIP_MS);
    return () => window.clearTimeout(timer);
  }, [flip, turn]);

  useEffect(() => {
    const container = tabsRef.current;
    if (!container) return;
    const activeTab = container.querySelector('.career-book__tab.is-active');
    if (!activeTab) return;
    const target = activeTab.offsetLeft - (container.clientWidth - activeTab.offsetWidth) / 2;
    container.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [current, isMobile]);

  const jumpTo = (index) => {
    if (busy || index === current) return;
    setCurrent(index);
  };

  const handleTouchStart = (event) => {
    const touch = event.touches?.[0];
    if (touch) touchStart.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (event) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || busy) return;
    const touch = event.changedTouches?.[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    swipedRef.current = true;
    window.setTimeout(() => { swipedRef.current = false; }, 350);
    if (dx < 0) goNext();
    else goPrev();
  };

  const consumeSwipe = () => {
    if (!swipedRef.current) return false;
    swipedRef.current = false;
    return true;
  };

  const handleLeftClick = () => {
    if (consumeSwipe() || busy) return;
    goPrev();
  };

  const handleRightClick = () => {
    if (consumeSwipe() || busy) return;
    goNext();
  };

  const handleMobilePageClick = () => {
    if (consumeSwipe() || busy) return;
    goNext();
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    }
  };

  const currentJob = openings[current];
  const leftJob = flip ? openings[flip.dir === 'prev' ? flip.to : flip.from] : currentJob;
  const rightJob = flip ? openings[flip.dir === 'next' ? flip.to : flip.from] : currentJob;
  const leftIndex = flip ? (flip.dir === 'prev' ? flip.to : flip.from) : current;
  const rightIndex = flip ? (flip.dir === 'next' ? flip.to : flip.from) : current;

  const leftHint = canPrev ? (
    <span className="career-book__turn-hint career-book__turn-hint--prev">
      <span aria-hidden="true">&#8592;</span> Previous role
    </span>
  ) : null;

  const rightHint = canNext ? (
    <span className="career-book__turn-hint">
      Next role <span aria-hidden="true">&#8594;</span>
    </span>
  ) : (
    <span className="career-book__turn-hint is-end">Last page</span>
  );

  const mobileHint = canNext ? (
    <span className="career-book__turn-hint">
      Tap or swipe to flip <span aria-hidden="true">&#8594;</span>
    </span>
  ) : (
    <span className="career-book__turn-hint is-end">Last page</span>
  );

  return (
    <div
      className={`career-book${busy ? ' is-flipping' : ''}`}
      role="group"
      aria-roledescription="flip book"
      aria-label="Career openings book. Tap or click the pages, or use the left and right arrow keys, to flip between roles."
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div
        className="career-book__stage"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <div className="career-book__cover" aria-hidden="true" />

        {!isMobile ? (
          <div className="career-book__spread">
            <div
              className={`career-book__page career-book__page--left${!busy && canPrev ? ' is-clickable' : ''}`}
              onClick={handleLeftClick}
            >
              <LeftPageContent
                job={leftJob}
                index={leftIndex}
                total={total}
                interactive={!busy}
                onApply={onApply}
                hint={!busy ? leftHint : null}
              />
            </div>
            <div
              className={`career-book__page career-book__page--right${!busy && canNext ? ' is-clickable' : ''}`}
              onClick={handleRightClick}
            >
              <RightPageContent
                job={rightJob}
                index={rightIndex}
                total={total}
                hint={!busy ? rightHint : null}
              />
            </div>

            {flip && (
              <div
                className={`career-book__flipper career-book__flipper--${flip.dir}`}
                aria-hidden="true"
              >
                {flip.dir === 'next' ? (
                  <>
                    <div className="career-book__face career-book__face--front career-book__face--right">
                      <RightPageContent
                        job={openings[flip.from]}
                        index={flip.from}
                        total={total}
                        hint={null}
                      />
                    </div>
                    <div className="career-book__face career-book__face--back career-book__face--left">
                      <LeftPageContent
                        job={openings[flip.to]}
                        index={flip.to}
                        total={total}
                        interactive={false}
                        onApply={onApply}
                        hint={null}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="career-book__face career-book__face--front career-book__face--left">
                      <LeftPageContent
                        job={openings[flip.from]}
                        index={flip.from}
                        total={total}
                        interactive={false}
                        onApply={onApply}
                        hint={null}
                      />
                    </div>
                    <div className="career-book__face career-book__face--back career-book__face--right">
                      <RightPageContent
                        job={openings[flip.to]}
                        index={flip.to}
                        total={total}
                        hint={null}
                      />
                    </div>
                  </>
                )}
              </div>
            )}

            <div className="career-book__gutter" aria-hidden="true" />
          </div>
        ) : (
          <div className="career-book__stack">
            {openings.map((job, index) => {
              const isFrom = turn?.from === index;
              const isTo = turn?.to === index;
              const isCurrent = !turn && index === current;
              const visible = isFrom || isTo || isCurrent;
              const classes = ['career-book__single-page'];
              if (visible) classes.push('is-visible');
              if (isCurrent) classes.push('is-current');
              if (isTo) classes.push('is-revealing');
              if (isFrom) classes.push('is-turning', `is-turning--${turn.dir}`);
              return (
                <article
                  key={job.role}
                  className={classes.join(' ')}
                  aria-hidden={!visible}
                  onClick={handleMobilePageClick}
                >
                  <MobilePageContent
                    job={job}
                    index={index}
                    total={total}
                    interactive={isCurrent && !busy}
                    onApply={onApply}
                    hint={isCurrent && !busy ? mobileHint : null}
                  />
                </article>
              );
            })}
          </div>
        )}
      </div>

      <div className="career-book__nav">
        <button
          type="button"
          className="career-book__arrow"
          onClick={goPrev}
          disabled={busy || !canPrev}
          aria-label="Previous role page"
        >
          <span aria-hidden="true">&#8592;</span>
        </button>
        <div className="career-book__tabs" role="group" aria-label="Select a role" ref={tabsRef}>
          {openings.map((job, index) => (
            <button
              key={job.role}
              type="button"
              className={`career-book__tab${index === current ? ' is-active' : ''}`}
              onClick={() => jumpTo(index)}
              disabled={busy}
              aria-current={index === current ? 'true' : undefined}
            >
              <span className="career-book__tab-num">{pad(index)}</span>
              <span className="career-book__tab-label">{job.title}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="career-book__arrow"
          onClick={goNext}
          disabled={busy || !canNext}
          aria-label="Next role page"
        >
          <span aria-hidden="true">&#8594;</span>
        </button>
      </div>

      <p className="career-book__sr" aria-live="polite">
        {`Showing role ${current + 1} of ${total}: ${currentJob.title}`}
      </p>
    </div>
  );
};

export default CareerBook;
