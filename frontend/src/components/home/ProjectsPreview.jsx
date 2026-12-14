import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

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
        image: "/assets/images/services/video.png"
    },
    {
        title: "Maruthi Constructions",
        category: "Website Design",
        image: "/assets/images/services/project_kottai_varahi.jpg"
    },
    {
        title: "Aruvi Tours",
        category: "Travel Website",
        image: "/assets/images/services/project_aruvi_tours.png"
    },
    {
        title: "Infinity Marathon",
        category: "Marathon Website",
        image: "/assets/images/services/project_marathon.jpg"
    }
];

const ProjectsPreview = () => {
    return (
        <section className="replica-portfolio-section" id="projects">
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
                        View All Projects &rarr;
                    </Link>
                </motion.div>

                <div className="replica-portfolio-grid">
                    {projects.map((proj, idx) => (
                        <motion.div 
                            className="replica-project-card" 
                            key={idx}
                            initial={{ opacity: 0, y: 30 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            viewport={{ once: true }}
                            transition={{ duration: 0.5, delay: idx * 0.12 }}
                            whileHover={{ y: -8, transition: { duration: 0.25 } }}
                        >
                            <img
                                src={proj.image}
                                alt={proj.title}
                                className={`replica-project-img${proj.contain ? ' replica-project-img--contain' : ''}`}
                                loading="lazy"
                            />
                            <div className="replica-project-info">
                                <div className="replica-project-cat">{proj.category}</div>
                                <div className="replica-project-name">{proj.title}</div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            </div>
        </section>
    );
};

export default ProjectsPreview;

