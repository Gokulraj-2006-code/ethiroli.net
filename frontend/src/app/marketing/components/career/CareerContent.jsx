import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import ApplyModal from './ApplyModal';

const openings = [
  {
    title: 'Video Editor',
    role: 'Video Editor Intern',
    summary: 'Edit engaging short-form and long-form videos for social media, campaigns, and community storytelling.',
    responsibilities: [
      'Edit reels, promotional clips, and event highlights.',
      'Add transitions, subtitles, audio balancing, and basic motion graphics.',
      'Collaborate with content and design teams to maintain brand style.',
      'Deliver platform-ready content on schedule.'
    ],
    skills: 'Adobe Premiere Pro or CapCut, basic After Effects, storytelling sense, and attention to detail.',
    gain: 'Portfolio projects, mentorship, and exposure to real campaign production workflows.'
  },
  {
    title: 'Web Developer',
    role: 'Web Developer Intern',
    summary: 'Support website development, UI enhancements, and performance improvements for Ethiroli web platforms.',
    responsibilities: [
      'Build and maintain responsive pages using HTML, CSS, and JavaScript.',
      'Implement reusable components and interactive UI sections.',
      'Fix bugs, optimize loading speed, and test cross-device compatibility.',
      'Work with designers to translate layouts into clean code.'
    ],
    skills: 'Strong HTML/CSS/JS fundamentals, Git basics, responsive design, and debugging ability.',
    gain: 'Hands-on development experience and production-ready work samples.'
  },
  {
    title: 'Graphic Designer',
    role: 'Graphic Designer Intern',
    summary: 'Create visually strong digital assets for social media, branding, campaigns, and community initiatives.',
    responsibilities: [
      'Design social creatives, banners, posters, and presentation visuals.',
      'Follow and extend brand guidelines across different media.',
      'Prepare final assets in required dimensions and formats.',
      'Collaborate with content and marketing teams for campaign concepts.'
    ],
    skills: 'Adobe Photoshop/Illustrator or Canva, typography and layout basics, creative thinking, and consistency.',
    gain: 'Real campaign design exposure, mentorship feedback, and portfolio-ready deliverables.'
  },
  {
    title: 'UX UI Designer',
    role: 'UX UI Designer Intern',
    summary: 'Design intuitive, user-centered web and mobile experiences for agency client projects from research to prototype.',
    responsibilities: [
      'Create wireframes, user flows, and interactive prototypes in Figma.',
      'Research users, map journeys, and iterate based on feedback.',
      'Translate wireframes into responsive, pixel-perfect interfaces.',
      'Maintain reusable components and collaborate through design reviews.'
    ],
    skills: 'Figma, wireframing/prototyping, layout and typography fundamentals, and clear communication.',
    gain: 'Portfolio-ready case studies, mentorship, and exposure to live client projects.'
  },
  {
    title: 'SMM / SEO',
    role: 'SMM/SEO Intern',
    summary: 'Grow client brands organically through search visibility, social engagement, and content performance.',
    responsibilities: [
      'Perform keyword research and on-page/off-page SEO optimization.',
      'Plan, create, and publish content across Instagram, Facebook, LinkedIn, and YouTube.',
      'Write captions and coordinate with design/video teams.',
      'Track rankings, traffic, engagement, and build weekly reports.'
    ],
    skills: 'Strong writing, basic SEO (Search Console, Google Analytics), social platforms, Canva, and comfort with numbers.',
    gain: 'Real client accounts, measurable growth results, and reporting experience.'
  },
  {
    title: 'Digital Marketing',
    role: 'Digital Marketing Intern',
    summary: 'Support full-funnel digital campaigns across content, social, email, and paid channels for agency clients.',
    responsibilities: [
      'Plan and execute content calendars, social campaigns, email blasts, and basic PPC.',
      'Research trends, competitors, and audience insights; draft copy and briefs.',
      'Coordinate creative handoffs and landing pages with design/content teams.',
      'Track campaign metrics and report traffic, engagement, and conversions.'
    ],
    skills: 'Digital fundamentals (SEO, SEM, email, social), Google Sheets/Excel, communication, and a proactive mindset.',
    gain: 'End-to-end campaign exposure, analytics reporting, and portfolio-ready deliverables.'
  }
];

const CareerContent = () => {
  const [applyOpen, setApplyOpen] = useState(false);
  const [applyRole, setApplyRole] = useState('');

  const openApply = (role) => {
    setApplyRole(role || '');
    setApplyOpen(true);
  };

  return (
    <>
      <section className="ab-section" id="openings">
        <div className="ab-container">
          <div className="ab-title-center">
            <span className="subtitle"><span className="star-rotate" aria-hidden="true">&#9733;</span> Careers at Ethiroli</span>
            <h2>Current Openings</h2>
            <p className="career-openings-sub">6 roles available. Choose a role and apply in a few minutes.</p>
          </div>

          <div className="career-openings-grid">
            {openings.map((job, index) => (
              <article className="ab-card-premium career-opening-card" key={job.role}>
                <div className="career-opening-card__top">
                  <span className="career-opening-card__index">0{index + 1}</span>
                  <h3>{job.title}</h3>
                </div>

                <div className="career-opening-card__block">
                  <p className="career-opening-card__label">Role summary</p>
                  <p className="career-opening-card__text">{job.summary}</p>
                </div>

                <div className="career-opening-card__block">
                  <p className="career-opening-card__label">Responsibilities</p>
                  <ul className="career-opening-card__list">
                    {job.responsibilities.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="career-opening-card__block">
                  <p className="career-opening-card__label">Skills required</p>
                  <p className="career-opening-card__text">{job.skills}</p>
                </div>

                <div className="career-opening-card__block">
                  <p className="career-opening-card__label">What you gain</p>
                  <p className="career-opening-card__text">{job.gain}</p>
                </div>

                <div className="career-opening-card__footer">
                  <button type="button" className="btn" onClick={() => openApply(job.role)}>
                    Apply Now
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ab-section ab-cta">
        <div className="ab-container ab-cta-inner">
          <h2>Ready To Apply?</h2>
          <p>Send your details and portfolio. We welcome learners with passion and commitment.</p>
          <div className="ab-cta-actions">
            <button type="button" className="btn" onClick={() => openApply('')}>Apply Now</button>
            <Link className="ab-ghost-light" to="/contact_us">Contact Recruitment Team</Link>
          </div>
        </div>
      </section>

      <ApplyModal open={applyOpen} role={applyRole} onClose={() => setApplyOpen(false)} />
    </>
  );
};

export default CareerContent;
