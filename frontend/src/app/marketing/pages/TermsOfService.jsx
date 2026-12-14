import React from 'react';
import { motion } from 'framer-motion';
import SEO from '../components/shared/SEO';
import PageHero from '../components/shared/PageHero';

const fadeIn = {
    hidden: { opacity: 0, y: 18 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const sections = [
    {
        id: 'acceptance-of-terms',
        title: 'Acceptance of Terms',
        body: 'By accessing or using Ethiroli\'s website and services, you agree to be bound by these Terms of Service. If you do not agree to all of these terms, please do not use our services. We reserve the right to update or modify these terms at any time, and continued use constitutes acceptance of the revised terms.',
    },
    {
        id: 'services-description',
        title: 'Services Description',
        body: 'Ethiroli provides premier branding, performance marketing, marketing automation, lead generation, and related creative strategy services as described on our website. The scope, deliverables, and timelines for each engagement are agreed upon individually and documented in a separate service agreement or statement of work.',
    },
    {
        id: 'user-responsibilities',
        title: 'User Responsibilities',
        body: 'You agree to use our services in a manner consistent with all applicable laws and regulations. You are responsible for providing accurate information, maintaining the confidentiality of your account credentials, and promptly notifying us of any unauthorized use of your account or services.',
    },
    {
        id: 'intellectual-property',
        title: 'Intellectual Property',
        body: 'All content, trademarks, logos, and other intellectual property displayed on this website are the property of Ethiroli or its licensors. Nothing in these terms grants you any right to use our proprietary materials without our prior written consent. Client deliverables are handled according to individual agreements.',
    },
    {
        id: 'limitation-of-liability',
        title: 'Limitation of Liability',
        body: 'Ethiroli shall not be liable for any indirect, incidental, special, consequential, or punitive damages arising out of or related to your use of our services. Our total liability for any claim arising from these terms shall not exceed the amount paid by you to us for the specific services giving rise to the claim.',
    },
    {
        id: 'changes-to-terms',
        title: 'Changes to Terms',
        body: 'We may revise these Terms of Service periodically. When we do, we will update the effective date and post the revised terms on this page. It is your responsibility to review these terms regularly. Your continued use of our services after any changes constitutes your acceptance of the updated terms.',
    },
    {
        id: 'contact-information',
        title: 'Contact Information',
        body: 'For questions regarding these Terms of Service, please contact us at ethiroli.net@gmail.com or call +91 63800 49042. Our registered address is 1st Floor Gopala Krishnan complex guagi, Salem, India 636005.',
    },
];

const TermsOfService = () => {
    return (
        <div className="legal-page">
            <SEO
                title="Terms of Service — Ethiroli Branding & Marketing Agency"
                description="Terms of Service for Ethiroli Branding & Marketing Agency. Understand client terms, agreements, and policies on ethiroli.net."
                canonical="https://ethiroli.net/terms-of-service"
                keywords="terms of service, ethiroli terms, agency agreements, client policies"
            />
            <PageHero
                eyebrow="Legal & Terms"
                title="Terms of Service"
                subtitle="Please read these terms carefully before using our services."
            />

            <div className="legal-shell">
                <div className="legal-layout">
                    <aside className="legal-toc" aria-label="On this page">
                        <div className="legal-toc-card">
                            <p className="legal-toc-title">On this page</p>
                            <ol>
                                {sections.map((section) => (
                                    <li key={section.id}>
                                        <a href={`#${section.id}`}>{section.title}</a>
                                    </li>
                                ))}
                            </ol>
                            <a className="legal-toc-help" href="mailto:ethiroli.net@gmail.com">
                                <i className="fa-regular fa-envelope" aria-hidden="true"></i>
                                Questions? Email us
                            </a>
                        </div>
                    </aside>

                    <div className="legal-main">
                        <p className="legal-intro">
                            These terms govern your use of the ethiroli.net website and the services we provide. By continuing, you agree to the conditions below.
                        </p>
                        {sections.map((section, index) => (
                            <motion.section
                                key={section.id}
                                id={section.id}
                                className="legal-section"
                                variants={fadeIn}
                                initial="hidden"
                                whileInView="visible"
                                viewport={{ once: true, margin: '-40px' }}
                            >
                                <span className="legal-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                                <h2>{section.title}</h2>
                                <p>{section.body}</p>
                            </motion.section>
                        ))}

                        <div className="legal-cta">
                            <div>
                                <h2>Need to discuss a term?</h2>
                                <p>Reach out and we will walk you through anything that needs clarification.</p>
                            </div>
                            <div className="legal-cta-actions">
                                <button className="btn" onClick={() => window.dispatchEvent(new Event('open-contact-modal'))}>Contact Us</button>
                                <a href="tel:+916380049042" className="legal-cta-phone">
                                    <i className="fa-solid fa-phone" aria-hidden="true"></i> +91 63800 49042
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TermsOfService;
