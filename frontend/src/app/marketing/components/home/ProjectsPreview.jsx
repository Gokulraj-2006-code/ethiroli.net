import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import '../../styles/projects-showcase.css';

const projects = [
    {
        title: "DR.NEEMZ",
        category: "Branding",
        image: "/assets/images/services/project_dr_neemz.png",
        contain: true
    },
    {
        title: "Sri Sai Foods",
        category: "Social Media",
        image: "/assets/images/services/project_sri_sai_foods.png",
        contain: true
    },
    {
        title: "VetriTech",
        category: "Video Production",
        image: "/assets/images/services/project_vetritech_video.png",
        contain: true
    },
    {
        title: "Maruthi Constructions",
        category: "Website Design",
        image: "/assets/images/services/project_maruthi_constructions.jpg"
    },
    {
        title: "Aruvi Tours",
        category: "Travel Website",
        image: "/assets/images/services/project_aruvi_tours.png"
    },
    {
        title: "Infinity Marathon",
        category: "Marathon Website",
        image: "/assets/images/services/project_infinity_marathon.jpg"
    }
];

const ProjectsPreview = () => {
    return (
        <section className="replica-portfolio-section et-work-section" id="projects">
            <div className="replica-container">
                <motion.div
                    className="replica-portfolio-header"
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.6 }}
                >
                    <div>
                        <div style={{ marginBottom: '8px' }}>
                            <span className="subtitle">
                                <span className="star-rotate">★</span> Our Work
                            </span>
                        </div>
                        <h2 className="replica-portfolio-title">Real Projects. Real Results.</h2>
                    </div>
                    <Link to="/projects" className="replica-portfolio-viewall">
                        View All Projects{' '}
                        <motion.span
                            className="et-arrow-nudge"
                            aria-hidden="true"
                            animate={{ x: [0, 5, 0] }}
                            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                        >
                            &rarr;
                        </motion.span>
                    </Link>
                </motion.div>

                <div className="et-work-grid">
                    {projects.map((project, index) => (
                        <motion.article
                            className="et-work-card"
                            key={project.title}
                            initial={{ opacity: 0, y: 22 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true, amount: 0.15 }}
                            transition={{ duration: 0.5, delay: (index % 3) * 0.08 }}
                        >
                            <div className="et-work-card__media">
                                <img
                                    src={project.image}
                                    alt={project.title}
                                    className={project.contain ? 'et-work-card__img et-work-card__img--contain' : 'et-work-card__img'}
                                    loading="lazy"
                                />
                            </div>
                            <div className="et-work-card__body">
                                <span className="et-work-card__cat">{project.category}</span>
                                <h3>{project.title}</h3>
                            </div>
                        </motion.article>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default ProjectsPreview;
