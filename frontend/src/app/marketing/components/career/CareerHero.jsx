import React from 'react';

const CareerHero = () => {
  return (
    <section className="ab-hero career-hero">
      <div className="ab-hero-content">
        <h1>Careers At Ethiroli</h1>
        <p>Build real-world experience with meaningful internship opportunities.</p>
        <div className="career-hero-chips" aria-label="Career highlights">
          <span><i className="fa-solid fa-briefcase" aria-hidden="true"></i> 6 Open Roles</span>
          <span><i className="fa-solid fa-handshake" aria-hidden="true"></i> Hands-on Internships</span>
          <span><i className="fa-solid fa-user-graduate" aria-hidden="true"></i> Mentorship &amp; Portfolio</span>
        </div>
      </div>
    </section>
  );
};

export default CareerHero;
