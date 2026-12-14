import React from 'react';
import { motion } from 'framer-motion';

const CTAabout = () => {
    return (
        <section className="ab-section ab-cta" id="join">
            <motion.div
                className="ab-container ab-cta-inner"
                initial={{ opacity: 0, scale: 0.95 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5 }}
            >
                <h2>Make Your Brand Heard with Ethiroli</h2>
                <p>Ethiroli helps your brand stand out with iconic visual identities, performance marketing, and automated growth systems, turning ideas into real engagement, market dominance, and measurable business growth.</p>
                <div className="ab-cta-actions">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.8 }}
                        whileInView={{ opacity: 1, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ duration: 0.4, delay: 0.3 }}
                    >
                        <button className="btn" onClick={() => window.dispatchEvent(new Event('open-contact-modal'))}>Start Now</button>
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

export default CTAabout;
