import React from 'react';
import '../../styles/career-book.css';

const pad = (value) => String(value + 1).padStart(2, '0');

const CareerBook = ({ openings, onApply }) => (
  <div className="career-openings-grid">
    {openings.map((job, index) => (
      <article className="career-opening-card" key={job.title}>
        <div className="career-opening-card__top">
          <span className="career-opening-card__index" aria-hidden="true">{pad(index)}</span>
          <span className="career-opening-card__type">Internship</span>
        </div>
        <h3>{job.title}</h3>
        <p className="career-opening-card__summary">{job.summary}</p>

        <div className="career-opening-card__block">
          <h4>Responsibilities</h4>
          <ul>
            {job.responsibilities.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="career-opening-card__block">
          <h4>Skills</h4>
          <p>{job.skills}</p>
        </div>

        <div className="career-opening-card__block">
          <h4>What You&apos;ll Gain</h4>
          <p>{job.gain}</p>
        </div>

        <button
          type="button"
          className="btn career-opening-card__apply"
          onClick={() => onApply(job.role)}
        >
          Apply Now
        </button>
      </article>
    ))}
  </div>
);

export default CareerBook;
