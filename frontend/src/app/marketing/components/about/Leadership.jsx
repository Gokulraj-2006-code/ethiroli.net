import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import '../../styles/about-leadership.css';

const leaders = [
    {
        name: 'Vijitha Kannan',
        role: 'Founder',
        image: '/assets/images/founder/founder.png',
        linkedin: 'https://www.linkedin.com/in/vijitha-kannan-2i2h1a/',
        bio: 'Vijitha Kannan is the Founder of Ethiroli, a passionate Brand Strategist and Social Media Marketing (SMM) Trainer dedicated to helping businesses grow through creative branding and digital strategy. A BCA First Class graduate and Vice President – Management at Junior Chamber International, she has empowered 200+ women through training and mentorship, with a vision to create opportunities for young women entrepreneurs to start and scale their own businesses.'
    },
    {
        name: 'Balaji G. E.',
        role: 'Co-Founder',
        image: '/assets/images/founder/co-founder.png',
        linkedin: 'https://www.linkedin.com/in/balaji-elango-6383b8292',
        bio: 'G. E. Balaji is the Co-Founder of Ethiroli Pvt. Ltd. and a Marketing Strategist who works with businesses across cafés, NGOs, spiritual organizations, self-help groups, and personal brands. With a background in the National Cadet Corps (NCC), he brings leadership, empathy, and strategic thinking to help organizations grow through branding, performance marketing, and marketing automation.'
    }
];

const Leadership = () => {
    const [openIndex, setOpenIndex] = useState(null);

    return (
        <section className="ab-section ab-leadership et-leaders-section" id="leadership" aria-labelledby="leadership-title">
            <div className="ab-container">
                <div className="ab-title-center et-leaders-head">
                    <span className="subtitle">
                        <span className="star-rotate" aria-hidden="true">&#9733;</span> Leadership
                    </span>
                    <motion.h2
                        id="leadership-title"
                        initial={{ opacity: 0, y: 30 }}
                        whileInView={{ opacity: 1, y: 0 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.5 }}
                    >
                        Our Leadership
                    </motion.h2>
                    <p className="ab-leadership-subtitle">
                        Visionary leaders building impact-driven programs, partnerships, and opportunities for women entrepreneurs.
                    </p>
                </div>

                <div className="et-leaders-grid">
                    {leaders.map((leader, index) => {
                        const isOpen = openIndex === index;
                        return (
                            <motion.article
                                className="et-leader-card"
                                key={leader.name}
                                initial={{ opacity: 0, y: 28 }}
                                whileInView={{ opacity: 1, y: 0 }}
                                viewport={{ once: true, amount: 0.2 }}
                                transition={{ duration: 0.55, delay: index * 0.12 }}
                            >
                                <div className="et-leader-card__media">
                                    <img src={leader.image} alt={`Portrait of ${leader.name}, ${leader.role} of Ethiroli`} loading="lazy" />
                                </div>

                                <div className="et-leader-card__body">
                                    <div className="et-leader-card__heading">
                                        <h3>{leader.name}</h3>
                                        <p>{leader.role}</p>
                                    </div>

                                    <div className="et-leader-card__actions">
                                        <a
                                            href={leader.linkedin}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="et-leader-card__social"
                                            aria-label={`${leader.name} LinkedIn`}
                                        >
                                            <i className="fa-brands fa-linkedin-in" aria-hidden="true"></i>
                                        </a>
                                        <button
                                            type="button"
                                            className="et-leader-card__bio-btn"
                                            aria-expanded={isOpen}
                                            aria-controls={`leader-bio-${index}`}
                                            onClick={() => setOpenIndex(isOpen ? null : index)}
                                        >
                                            {isOpen ? 'Hide bio' : 'Read bio'} <span aria-hidden="true">&rarr;</span>
                                        </button>
                                    </div>

                                    <AnimatePresence initial={false}>
                                        {isOpen ? (
                                            <motion.div
                                                id={`leader-bio-${index}`}
                                                className="et-leader-card__bio"
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                transition={{ duration: 0.3, ease: 'easeInOut' }}
                                            >
                                                <p>{leader.bio}</p>
                                            </motion.div>
                                        ) : null}
                                    </AnimatePresence>
                                </div>
                            </motion.article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default Leadership;
