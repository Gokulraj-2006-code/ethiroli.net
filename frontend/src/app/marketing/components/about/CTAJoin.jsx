import React from 'react';
import { motion } from 'framer-motion';

const CTAJoin = () => {
    return (
        <section className="ab-section ab-cta" id="join">
            <motion.div
                className="ab-container ab-cta-inner"
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
            >
                <h2>Join Us in Creating Impact</h2>
                <p>Together, we can empower communities and build meaningful social transformation.</p>
                <div className="ab-cta-actions">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: 0.3 }}
                    >
                        <button className="btn" onClick={() => window.dispatchEvent(new Event('open-contact-modal'))}>Become Volunteer</button>
                    </motion.div>
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: 0.4 }}
                    >
                        <button className="ab-ghost-light" onClick={() => window.dispatchEvent(new Event('open-contact-modal'))}>Partner With Us</button>
                    </motion.div>
                </div>
            </motion.div>
        </section>
    );
};

export default CTAJoin;
