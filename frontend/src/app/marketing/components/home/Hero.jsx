import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};

const fadeUp = {
    hidden: { opacity: 0, y: 24 },
    show: { opacity: 1, y: 0, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] } },
};

const Hero = () => {
    return (
        <header className="replica-hero-section">
            {/* Background Video Layer */}
            <video
                autoPlay
                muted
                loop
                playsInline
                preload="metadata"
                poster="/assets/images/banner/golden_ribbon_hero.jpg"
                className="replica-hero-bg-video"
            >
                <source src="/assets/images/ethiroli.mp4" type="video/mp4" />
            </video>
            <div className="replica-hero-video-overlay"></div>

            {/* Ambient gradient orbs */}
            <div className="replica-hero-orbs" aria-hidden="true">
                <span></span>
                <span></span>
                <span></span>
            </div>

            {/* Foreground Blueprint Grid */}
            <div className="replica-container replica-hero-grid">
                {/* Left Column: Value proposition, headline, CTAs, stats */}
                <motion.div
                    className="replica-hero-content"
                    initial="hidden"
                    animate="show"
                    variants={stagger}
                >
                    <motion.div
                        className="replica-hero-eyebrow"
                        variants={fadeUp}
                    >
                        Creative Thinking. Digital Growth. Smart Automation.
                    </motion.div>

                    <motion.h1
                        className="replica-hero-title"
                        variants={fadeUp}
                    >
                        We Build Brands That Get Noticed, <span className="gold-text">Trusted &amp; Chosen.</span>
                    </motion.h1>

                    <motion.p
                        className="replica-hero-desc"
                        variants={fadeUp}
                    >
                        Branding &bull; Digital Marketing &bull; Content &bull; Automation<br />
                        Helping ambitious businesses grow in the digital world.
                    </motion.p>

                    <motion.div
                        className="replica-hero-ctas"
                        variants={fadeUp}
                    >
                        <Link to="/contact_us" className="replica-btn-gold">
                            Book a Free Consultation{' '}
                            <motion.span
                                className="et-arrow-nudge"
                                aria-hidden="true"
                                animate={{ x: [0, 5, 0] }}
                                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                            >
                                &rarr;
                            </motion.span>
                        </Link>
                        <Link to="/projects" className="replica-btn-dark-outline">
                            &#9658; Watch Our Work
                        </Link>
                    </motion.div>

                    <motion.div
                        className="replica-hero-stats"
                        variants={fadeUp}
                    >
                        <div className="replica-stat-box">
                            <div className="replica-stat-val">50+</div>
                            <div className="replica-stat-lbl">Happy Clients</div>
                        </div>
                        <div className="replica-stat-box">
                            <div className="replica-stat-val">150+</div>
                            <div className="replica-stat-lbl">Projects Completed</div>
                        </div>
                        <div className="replica-stat-box">
                            <div className="replica-stat-val">3+</div>
                            <div className="replica-stat-lbl">Years of Impact</div>
                        </div>
                    </motion.div>
                </motion.div>

                {/* Right Column: Desk/Laptop Media Frame */}
                <motion.div
                    className="replica-hero-media"
                    initial={{ opacity: 0, scale: 0.92, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
                >
                    <motion.div
                        className="replica-laptop-frame"
                        animate={{ y: [0, -12, 0] }}
                        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
                    >
                        <img
                            src="/assets/images/banner/golden_ribbon_hero.jpg"
                            alt="Ideas Strategy Content Growth"
                            className="replica-laptop-img"
                        />
                        <motion.div
                            className="replica-hero-ambient-text"
                            animate={{ opacity: [0.75, 1, 0.75] }}
                            transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                        >
                            Good Brands Create Brighter Tomorrow
                        </motion.div>
                    </motion.div>

                    <motion.div
                        className="replica-hero-float replica-hero-float--rating"
                        initial={{ opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.7 }}
                    >
                        <span className="replica-hero-float-icon" aria-hidden="true">★</span>
                        <span>
                            <strong>4.9 / 5 Client Rating</strong>
                            <small>Trusted by 50+ brands</small>
                        </span>
                    </motion.div>

                    <motion.div
                        className="replica-hero-float replica-hero-float--growth"
                        initial={{ opacity: 0, y: -16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.85 }}
                    >
                        <span className="replica-hero-float-icon" aria-hidden="true">↑</span>
                        <span>
                            <strong>+180% Average Growth</strong>
                            <small>Across managed campaigns</small>
                        </span>
                    </motion.div>
                </motion.div>
            </div>
        </header>
    );
};

export default Hero;
