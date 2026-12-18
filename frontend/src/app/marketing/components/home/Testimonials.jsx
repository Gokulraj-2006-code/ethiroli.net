import React from 'react';
import { motion } from 'framer-motion';

const testimonials = [
    {
        quote: "Ethiroli transformed our social media presence with engaging reels and local campaigns that brought steady walk-in customers every week.",
        name: "ATTI CAFE",
        company: "Cafe & Hospitality · Salem, TN",
        logo: "/assets/images/logos/atti_cafe.jpg",
        stars: "★★★★★"
    },
    {
        quote: "From brand visuals to Instagram storytelling, Ethiroli helped our bakery stand out and boosted our daily orders and festive inquiries.",
        name: "PASTRY NATION",
        company: "Bakery & Cafe · Salem, TN",
        logo: "/assets/images/logos/pastry_nation.svg",
        stars: "★★★★★"
    },
    {
        quote: "Ethiroli redesigned our digital lead funnels and ad campaigns, giving our consultancy a consistent flow of qualified candidate inquiries.",
        name: "JAYDEV CONSULTANCY",
        company: "Job Consultancy · Salem, TN",
        logo: "/assets/images/logos/jaydev.svg",
        stars: "★★★★★"
    },
    {
        quote: "Partnering with Ethiroli brought our heritage restaurant brand to a new generation online with crisp video shoots and local search visibility.",
        name: "MAVALLI BIRIYANI",
        company: "Heritage Dining · Bangalore",
        logo: "/assets/images/logos/mavalli_biriyani.svg",
        stars: "★★★★★"
    },
    {
        quote: "Ethiroli handled our event branding, stage creatives, and digital outreach seamlessly—always delivering fresh ideas right on schedule.",
        name: "JCI ELITE",
        company: "Junior Chamber · Salem, TN",
        logo: "/assets/images/logos/jci_elite.svg",
        stars: "★★★★★"
    },
    {
        quote: "With Ethiroli's travel website redesign and lead automation, turning online travelers into confirmed tour bookings became effortless.",
        name: "ARUVI TOURS",
        company: "Tour Operator · Salem, TN",
        logo: "/assets/images/logos/aruvi_tours.png",
        stars: "★★★★★"
    },
    {
        quote: "Ethiroli delivered exceptional brand strategy and visual identity that perfectly captures our vision. The team's creativity and attention to detail exceeded our expectations.",
        name: "AADILA",
        company: "Fashion & Lifestyle · Salem, TN",
        logo: "/assets/images/logos/aadila.png",
        stars: "★★★★★"
    },
    {
        quote: "Working with Ethiroli was a game-changer for our digital presence. Their marketing automation and SEO expertise drove measurable growth within months.",
        name: "RIWORTH",
        company: "Professional Services · Salem, TN",
        logo: "/assets/images/logos/riworth.png",
        stars: "★★★★★"
    }
];

// Render the set twice so the auto-scroll loops seamlessly (translateX -50%).
const marqueeItems = [...testimonials, ...testimonials];

const Testimonials = () => {
    return (
        <section className="replica-testimonials-section" id="testimonials">
            <div className="replica-container">
                <motion.div
                    className="replica-test-header"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                >
                    <div>
                        <div style={{ marginBottom: '8px' }}>
                            <span className="subtitle">
                                <span className="star-rotate">★</span> Client Testimonials
                            </span>
                        </div>
                        <h2 className="replica-test-title">Trusted by Brands. Proven by Results.</h2>
                    </div>
                </motion.div>

                <motion.div
                    className="replica-test-marquee"
                    initial={{ opacity: 0 }}
                    whileInView={{ opacity: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.7, delay: 0.1 }}
                >
                    <div className="replica-test-track">
                        {marqueeItems.map((item, idx) => {
                            const isClone = idx >= testimonials.length;
                            return (
                                <div
                                    className="replica-test-card"
                                    key={`${item.name}-${idx}`}
                                    aria-hidden={isClone}
                                >
                                    <div className="replica-test-card-top">
                                        <div className="replica-quote-icon">&ldquo;</div>
                                        <img
                                            className="replica-client-logo"
                                            src={item.logo}
                                            alt={`${item.name} logo`}
                                            loading="eager"
                                        />
                                    </div>
                                    <p className="replica-quote-text">"{item.quote}"</p>
                                    <div className="replica-client-meta">
                                        <div>
                                            <div className="replica-client-name">{item.name}</div>
                                            <div className="replica-client-corp">{item.company}</div>
                                        </div>
                                        <div className="replica-star-row">{item.stars}</div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </motion.div>
            </div>
        </section>
    );
};

export default Testimonials;
