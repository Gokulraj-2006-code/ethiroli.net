import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import SEO from '../components/shared/SEO';

const allProjects = [
  {
    id: 'kottai-varahi',
    title: 'Kottai Varahi Temple Platform',
    subtitle: 'Devotee Community & Brand Portal',
    category: 'Brand Portals & Community Systems',
    image: '/assets/images/services/project_kottai_varahi.jpg',
    tags: ['Brand Experience', 'Cloud Portal', 'Devotee Funnel'],
    link: null,
  },
  {
    id: 'crm-pms',
    title: 'Enterprise Marketing & Operations CRM',
    subtitle: 'Marketing Automation & Lead Funnel System',
    category: 'Marketing Systems & Automation',
    image: '/assets/images/services/project_crm_dashboard.jpg',
    tags: ['Lead Automation', 'CRM Funnels', 'Workflows'],
    link: null,
  },
  {
    id: 'atti-cafe',
    title: 'Atti Cafe',
    subtitle: 'Hospitality Brand & Visual Presence',
    category: 'Brand Landing Pages & Commerce',
    image: '/assets/images/services/project_atti_cafe.jpg',
    tags: ['Brand Identity', 'Web Experience', 'Social Reach'],
    link: null,
  },
  {
    id: 'aura-ecommerce',
    title: 'Aura E-Commerce',
    subtitle: 'Beauty & Skincare Brand Experience',
    category: 'Brand Landing Pages & Commerce',
    image: '/assets/images/services/project_aura_ecommerce.jpg',
    tags: ['Brand Design', 'Conversion Funnel', 'Commerce'],
    link: null,
  },
];

// Student demo/community project cards shown below the case studies.
// Titles, subtitles and tags come from each site's own <title>/description;
// swap in a real screenshot image per card when available (fallback: branded placeholder).
const studentProjects = [
  {
    id: 'homecraft-shop',
    title: 'HomeCraft',
    subtitle: 'Furniture Crafted for Better Living',
    image: '/assets/images/services/student_homecraft.jpg',
    tags: ['E-Commerce', 'UI/UX Design', 'Student Project'],
    link: 'https://homecraft-shop.vercel.app/',
  },
  {
    id: 'medi-aura',
    title: 'MediAura',
    subtitle: 'Modern healthcare, comfortably simple',
    image: '/assets/images/services/student_mediaura.jpg',
    tags: ['Healthcare', 'Landing Page', 'Student Project'],
    link: 'https://medi-aura.vercel.app/',
  },
  {
    id: 'mistrisworld',
    title: 'Mistri’s World',
    subtitle: 'Industry & Engineering Template',
    image: '/assets/images/services/student_mistrisworld.jpg',
    tags: ['Corporate', 'Web Design', 'Student Project'],
    link: 'https://mistrisworld.vercel.app/',
  },
  {
    id: 'dentiaa',
    title: 'Dentia',
    subtitle: 'Dentist & Dental Clinic Template',
    image: '/assets/images/services/student_dentiaa.jpg',
    tags: ['Dental Clinic', 'Booking Flow', 'Student Project'],
    link: 'https://dentiaa.vercel.app/',
  },
  {
    id: 'whitetooth',
    title: 'BrightSmile Dental',
    subtitle: 'Painless, Modern Dental Care',
    image: '/assets/images/services/student_whitetooth.jpg',
    tags: ['Dental Care', 'Brand Site', 'Student Project'],
    link: 'https://whitetooth.vercel.app/',
  },
  {
    id: 'framweb-beta',
    title: 'Kaveri Organic Farms',
    subtitle: 'Organic Agriculture, Fresh From the Earth',
    image: '/assets/images/services/student_kaveri.jpg',
    tags: ['Organic Farming', 'E-Commerce', 'Student Project'],
    link: 'https://framweb-beta.vercel.app/',
  },
  {
    id: 'dentalto',
    title: 'Dentalto',
    subtitle: 'Dentist & Dental Clinic',
    image: '/assets/images/services/student_dentalto.jpg',
    tags: ['Dental Clinic', 'Web Design', 'Student Project'],
    link: 'https://dentalto.vercel.app/',
  },
  {
    id: 'arun-realestate',
    title: 'Arun Real Estate',
    subtitle: 'Real Estate Group — Tamil Nadu, India',
    image: '/assets/images/services/student_realestate.jpg',
    tags: ['Real Estate', 'Property Portal', 'Student Project'],
    link: 'https://arealestate.vercel.app/',
  },
];

const disciplines = [
  {
    title: 'Brand Identity',
    desc: 'Build iconic, memorable brand positioning',
    icon: 'palette',
  },
  {
    title: 'Performance Marketing',
    desc: 'High-ROI multi-channel paid ad campaigns',
    icon: 'trending_up',
  },
  {
    title: 'Marketing Automation',
    desc: 'Automated lead nurturing, CRM & workflows',
    icon: 'smart_toy',
  },
  {
    title: 'SEO, AEO & GEO',
    desc: 'Rank on Google, ChatGPT & AI Search',
    icon: 'travel_explore',
  },
  {
    title: 'Brand UI/UX Design',
    desc: 'Intuitive digital experiences that convert',
    icon: 'design_services',
  },
  {
    title: 'Video Marketing',
    desc: 'Commercial reels & high-impact storytelling',
    icon: 'videocam',
  },
  {
    title: 'Graphic Design',
    desc: 'Visual storytelling that connects & inspires',
    icon: 'draw',
  },
  {
    title: 'Lead Generation',
    desc: 'Data-driven client acquisition pipelines',
    icon: 'groups',
  },
];

const journeyStats = [
  { value: '30+', label: 'Brand & Marketing Campaigns', icon: 'campaign' },
  { value: '15+', label: 'Satisfied Partner Brands', icon: 'verified' },
  { value: '99%', label: 'Campaign Quality Score', icon: 'speed' },
  { value: '3.5x', label: 'Average Conversion Lift', icon: 'auto_awesome' },
  { value: '100%', label: 'Brand-Aligned Strategy', icon: 'verified_user' },
  { value: '24/7', label: 'Continuous Growth Support', icon: 'schedule' },
];

const approachSteps = [
  {
    num: '01',
    title: 'Discover',
    desc: 'Understanding your brand narrative & audience',
    icon: 'handshake',
  },
  {
    num: '02',
    title: 'Strategize',
    desc: 'Crafting high-impact branding & marketing funnels',
    icon: 'architecture',
  },
  {
    num: '03',
    title: 'Execute & Automate',
    desc: 'Deploying creative assets & automated workflows',
    icon: 'hub',
  },
  {
    num: '04',
    title: 'Optimize (SEO/AEO/GEO)',
    desc: 'Maximizing organic rankings, AI visibility & conversions',
    icon: 'troubleshoot',
  },
  {
    num: '05',
    title: 'Scale',
    desc: 'Expanding brand authority & continuous revenue growth',
    icon: 'rocket_launch',
  },
];

const categories = ['All', 'Marketing Systems & Automation', 'Brand Portals & Community Systems', 'Brand Landing Pages & Commerce'];

const EthiroliPage = () => {
  const [activeCategory, setActiveCategory] = useState('All');
  const location = useLocation();

  // Sitemap links such as /services#disciplines arrive before this lazy page
  // renders, so jump again once the section exists in the DOM.
  useEffect(() => {
    if (!location.hash) return undefined;

    const targetId = decodeURIComponent(location.hash.slice(1));
    const jumpToTarget = () => {
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    };
    const timer = window.setTimeout(jumpToTarget, 350);
    const settleTimer = window.setTimeout(jumpToTarget, 1200);

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(settleTimer);
    };
  }, [location.hash]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === 'All') return allProjects;
    return allProjects.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const fadeUp = {
    hidden: { opacity: 0, y: 24 },
    show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] } },
  };

  const stagger = {
    hidden: {},
    show: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } },
  };

  const sectionFade = {
    hidden: { opacity: 0, y: 28 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] } },
  };

  const containerStagger = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08,
        delayChildren: 0.06,
      },
    },
  };

  const itemFadeUp = {
    hidden: { opacity: 0, y: 22 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] },
    },
  };

  return (
    <div className="et-srv-page">
      <SEO
        title="Our Services — Strategic Branding, Marketing & Automation | Ethiroli"
        description="Explore Ethiroli's full-service branding and marketing solutions: Brand Identity, Performance Marketing, Marketing Automation & CRM, SEO/AEO/GEO, and High-Converting Digital Presence."
        canonical="https://ethiroli.net/services"
        keywords="branding services, marketing agency services, marketing automation, SEO AEO GEO optimization, performance marketing, lead generation, Salem marketing agency, ethiroli.net"
      />
      {/* 1. HERO SECTION */}
      <section
        className="et-srv-hero"
        style={{ backgroundImage: "url('/assets/images/banner/banner.png')" }}
      >
        <motion.div
          className="et-srv-hero-ambient"
          aria-hidden="true"
          animate={{ opacity: [0.7, 1, 0.7], scale: [1, 1.04, 1] }}
          transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        />
        <div className="et-srv-container et-srv-hero-grid">
          {/* Left Column */}
          <motion.div className="et-srv-hero-left" initial="hidden" animate="show" variants={stagger}>
            <motion.div className="et-srv-badge" variants={fadeUp}>
              <span className="et-srv-badge-star star-rotate">&#9733;</span>
              <span>STRATEGIC BRANDING, MARKETING & AUTOMATION</span>
            </motion.div>

            <motion.h1 className="et-srv-hero-title" variants={fadeUp}>
              We craft brand identities & marketing campaigns that drive{' '}
              <span className="et-srv-brand-gradient">growth.</span>
            </motion.h1>

            <motion.p className="et-srv-hero-desc" variants={fadeUp}>
              Transforming bold visions into iconic brand identities, automated marketing funnels, and high-impact digital experiences engineered for sustainable market leadership.
            </motion.p>

            <motion.div className="et-srv-hero-actions" variants={fadeUp}>
              <motion.a
                href="#showcase"
                className="et-srv-btn et-srv-btn--primary"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                View Brand Showcase{' '}
                <motion.span
                  className="material-symbols-outlined et-arrow-nudge"
                  animate={{ y: [0, 5, 0] }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
                >
                  arrow_downward
                </motion.span>
              </motion.a>
              <motion.a
                href="#disciplines"
                className="et-srv-btn et-srv-btn--outline"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                Explore All Services{' '}
                <motion.span
                  className="material-symbols-outlined et-arrow-nudge"
                  animate={{ x: [0, 5, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
                >
                  arrow_forward
                </motion.span>
              </motion.a>
            </motion.div>

            {/* Feature Pills */}
            <motion.div className="et-srv-feature-pills" variants={fadeUp}>
              <motion.div className="et-srv-pill-item" whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
                <div className="et-srv-pill-icon">
                  <span className="material-symbols-outlined">palette</span>
                </div>
                <div className="et-srv-pill-text">
                  <strong>Brand</strong>
                  <span>Identity & Strategy</span>
                </div>
              </motion.div>

              <motion.div className="et-srv-pill-item" whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
                <div className="et-srv-pill-icon">
                  <span className="material-symbols-outlined">trending_up</span>
                </div>
                <div className="et-srv-pill-text">
                  <strong>Performance</strong>
                  <span>Marketing Ads</span>
                </div>
              </motion.div>

              <motion.div className="et-srv-pill-item" whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
                <div className="et-srv-pill-icon">
                  <span className="material-symbols-outlined">smart_toy</span>
                </div>
                <div className="et-srv-pill-text">
                  <strong>Marketing</strong>
                  <span>Automation</span>
                </div>
              </motion.div>

              <motion.div className="et-srv-pill-item" whileHover={{ y: -3 }} transition={{ duration: 0.2 }}>
                <div className="et-srv-pill-icon">
                  <span className="material-symbols-outlined">travel_explore</span>
                </div>
                <div className="et-srv-pill-text">
                  <strong>ethiroli.net/</strong>
                  <span>services</span>
                </div>
              </motion.div>
            </motion.div>
          </motion.div>

          {/* Right Column: Luminous Brand Ambient Visual & Case Study Card */}
          <motion.div
            className="et-srv-hero-right"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          >
            {/* Ambient Brand Glow Aura (Teal & Olive) */}
            <div className="et-srv-ambient-aura" aria-hidden="true" />

            <div className="et-srv-preview-card">
              <div className="et-srv-card-tag">Featured Brand Study</div>
              <h3 className="et-srv-card-title">Kottai Varahi Temple Platform</h3>
              <p className="et-srv-card-subtitle">Community Devotee System & Brand Digital Experience</p>

              <div className="et-srv-card-tags">
                <span>React</span>
                <span>Node.js</span>
                <span>Vite</span>
                <span>Cloud DB</span>
              </div>

              <div className="et-srv-card-stats">
                <div className="et-srv-card-stat">
                  <span className="et-srv-stat-num">&lt; 0.8s</span>
                  <span className="et-srv-stat-lbl">Avg Load Speed</span>
                </div>
                <div className="et-srv-card-stat">
                  <span className="et-srv-stat-num">99.9%</span>
                  <span className="et-srv-stat-lbl">Reliability</span>
                </div>
                <div className="et-srv-card-stat">
                  <span className="et-srv-stat-num">100%</span>
                  <span className="et-srv-stat-lbl">Mobile First</span>
                </div>
              </div>

              <div className="et-srv-card-footer">
                <div className="et-srv-card-score">
                  <strong>99+ Score</strong>
                  <small>Lighthouse Tested</small>
                </div>
                <div className="et-srv-progress-bar">
                  <div className="et-srv-progress-fill" />
                </div>
              </div>

              {/* Floating Code Badge on Right */}
              <motion.div
                className="et-srv-floating-code"
                aria-hidden="true"
                animate={{ y: [0, -6, 0] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
              >
                <span>&lt;/&gt;</span>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. CORE DISCIPLINES SECTION */}
      <section className="et-srv-disciplines" id="disciplines">
        <div className="et-srv-container et-srv-disciplines-grid">
          {/* Left Title */}
          <motion.div
            className="et-srv-section-intro"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-50px' }}
            variants={sectionFade}
          >
            <div className="et-srv-badge">
              <span className="et-srv-badge-star star-rotate">&#9733;</span>
              <span>TRUSTED PARTNERSHIPS & CAPABILITIES</span>
            </div>
            <h2 className="et-srv-section-title">Core Disciplines We Deliver</h2>
            <p className="et-srv-section-desc">
              We collaborate with ambitious businesses and founders to craft iconic brands, high-ROI marketing funnels, and automated growth systems.
            </p>
          </motion.div>

          {/* Right Disciplines Grid */}
          <motion.div
            className="et-srv-disciplines-cards"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-50px' }}
            variants={containerStagger}
          >
            {disciplines.map((d, idx) => (
              <motion.div
                key={d.title}
                className="et-srv-discipline-card"
                variants={itemFadeUp}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
              >
                <motion.div
                  className="et-srv-discipline-icon"
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.18 }}
                  whileHover={{ rotate: 8, scale: 1.08, transition: { duration: 0.2 } }}
                >
                  <span className="material-symbols-outlined">{d.icon}</span>
                </motion.div>
                <div className="et-srv-discipline-info">
                  <h4>{d.title}</h4>
                  <p>{d.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 3. OUR DIGITAL JOURNEY & STATS */}
      <section className="et-srv-journey">
        <div className="et-srv-container et-srv-journey-grid">
          {/* Left Title */}
          <motion.div
            className="et-srv-section-intro"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-50px' }}
            variants={sectionFade}
          >
            <div className="et-srv-badge">
              <span className="et-srv-badge-star star-rotate">&#9733;</span>
              <span>ETHIROLI IMPACT</span>
            </div>
            <h2 className="et-srv-section-title">Our Branding & Marketing Journey</h2>
            <p className="et-srv-section-desc">
              Crafting iconic brand identities, automated workflows, and high-impact campaigns that drive measurable ROI and lasting market presence.
            </p>
          </motion.div>

          {/* Right 6 Stat Cards in Horizontal Row */}
          <motion.div
            className="et-srv-stats-row"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-50px' }}
            variants={containerStagger}
          >
            {journeyStats.map((st, idx) => (
              <motion.div
                key={st.label}
                className="et-srv-stat-box"
                variants={itemFadeUp}
                whileHover={{ y: -4, transition: { duration: 0.2 } }}
              >
                <motion.div
                  className="et-srv-stat-box-icon"
                  animate={{ y: [0, -5, 0] }}
                  transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.15 }}
                  whileHover={{ scale: 1.15, transition: { duration: 0.2 } }}
                >
                  <span className="material-symbols-outlined">{st.icon}</span>
                </motion.div>
                <span className="et-srv-stat-box-val">{st.value}</span>
                <span className="et-srv-stat-box-lbl">{st.label}</span>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 4. PROJECT SHOWCASE (BRAND & MARKETING CASE STUDIES) */}
      <section className="et-srv-showcase" id="showcase">
        <div className="et-srv-container">
          {/* Top Header Row with Title & Filter Tabs */}
          <div className="et-srv-showcase-header">
            <motion.div
              className="et-srv-showcase-intro"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-50px' }}
              variants={sectionFade}
            >
              <div className="et-srv-badge">
                <span className="et-srv-badge-star star-rotate">&#9733;</span>
                <span>BRAND & MARKETING SHOWCASE</span>
              </div>
              <h2 className="et-srv-section-title">Brand & Marketing Case Studies</h2>
              <p className="et-srv-section-desc">
                Explore our creative branding campaigns, marketing automation workflows, high-converting digital storefronts, and brand portals.
              </p>
            </motion.div>

            {/* Filter Tabs on the Right */}
            <motion.div
              className="et-srv-filter-tabs"
              role="tablist"
              aria-label="Project Categories"
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, margin: '-50px' }}
              variants={sectionFade}
            >
              {categories.map((cat) => {
                const isSelected = activeCategory === cat;
                return (
                  <motion.button
                    key={cat}
                    role="tab"
                    aria-selected={isSelected}
                    className={`et-srv-filter-tab ${isSelected ? 'et-srv-filter-tab--active' : ''}`}
                    onClick={() => setActiveCategory(cat)}
                    whileHover={{ scale: 1.04 }}
                    whileTap={{ scale: 0.96 }}
                    transition={{ duration: 0.15 }}
                  >
                    {cat}
                  </motion.button>
                );
              })}
            </motion.div>
          </div>

          {/* 4-Card Grid */}
          <div className="et-srv-showcase-grid">
            <AnimatePresence mode="popLayout">
              {filteredProjects.map((p) => (
                <motion.div
                  key={p.id}
                  className="et-srv-showcase-card"
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.35 }}
                >
                  <div className="et-srv-card-thumb">
                    <img src={p.image} alt={p.title} loading="lazy" decoding="async" />
                  </div>
                  <div className="et-srv-card-info">
                    <h3 className="et-srv-card-name">{p.title}</h3>
                    {p.subtitle && <span className="et-srv-card-sub">{p.subtitle}</span>}
                    <div className="et-srv-card-bottom">
                      <div className="et-srv-project-tags">
                        {p.tags.map((t) => (
                          <span key={t} className="et-srv-ptag">
                            {t}
                          </span>
                        ))}
                      </div>
                      <motion.button
                        type="button"
                        onClick={() => window.dispatchEvent(new Event('open-contact-modal'))}
                        className="et-srv-card-arrow"
                        aria-label={`Enquire about ${p.title}`}
                        whileHover={{ scale: 1.12 }}
                        whileTap={{ scale: 0.92 }}
                      >
                        <span className="material-symbols-outlined">arrow_outward</span>
                      </motion.button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 4B. STUDENT WORK — LIVE DEMO PROJECTS */}
      <section className="et-srv-showcase et-srv-student" id="student-work">
        <div className="et-srv-container">
          <motion.div
            className="et-srv-showcase-intro"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-50px' }}
            variants={sectionFade}
          >
            <div className="et-srv-badge">
              <span className="et-srv-badge-star star-rotate">&#9733;</span>
              <span>STUDENT WORK &amp; LIVE DEMOS</span>
            </div>
            <h2 className="et-srv-section-title">Our Students' Live Projects</h2>
            <p className="et-srv-section-desc">
              Real websites built and shipped by our students — click any card to open the live demo in a new tab.
            </p>
          </motion.div>

          <div className="et-srv-showcase-grid et-srv-student-grid">
            <AnimatePresence mode="popLayout">
              {studentProjects.map((s, idx) => (
                <motion.a
                  key={s.id}
                  href={s.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="et-srv-showcase-card et-srv-student-card"
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-40px' }}
                  whileHover={{ y: -6 }}
                  transition={{ duration: 0.35, delay: idx * 0.04 }}
                  aria-label={`Open ${s.title} live demo`}
                >
                  <div className="et-srv-card-thumb et-srv-student-thumb">
                    {s.image ? (
                      <img src={s.image} alt={s.title} loading="lazy" decoding="async" />
                    ) : (
                      <span className="et-srv-student-thumb-brand" aria-hidden="true">
                        {s.title.charAt(0)}
                      </span>
                    )}
                    <span className="et-srv-demo-badge">
                      <span className="et-srv-demo-dot" aria-hidden="true" />
                      LIVE DEMO
                    </span>
                  </div>
                  <div className="et-srv-card-info">
                    <h3 className="et-srv-card-name">{s.title}</h3>
                    {s.subtitle && <span className="et-srv-card-sub">{s.subtitle}</span>}
                    <div className="et-srv-card-bottom">
                      <div className="et-srv-project-tags">
                        {s.tags.map((t) => (
                          <span key={t} className="et-srv-ptag">
                            {t}
                          </span>
                        ))}
                      </div>
                      <span className="et-srv-card-arrow et-srv-card-arrow--link" aria-hidden="true">
                        <span className="material-symbols-outlined">arrow_outward</span>
                      </span>
                    </div>
                  </div>
                </motion.a>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* 5. OUR APPROACH / PROCESS */}
      <section className="et-srv-approach" id="process">
        <div className="et-srv-container et-srv-approach-grid">
          {/* Left Title */}
          <motion.div
            className="et-srv-section-intro"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-50px' }}
            variants={sectionFade}
          >
            <div className="et-srv-badge">
              <span className="et-srv-badge-star star-rotate">&#9733;</span>
              <span>OUR METHODOLOGY</span>
            </div>
            <h2 className="et-srv-section-title">A Proven Framework Built for Market Leadership</h2>
            <p className="et-srv-section-desc">
              From deep brand discovery to creative execution, marketing automation, and multi-channel optimization, we build campaigns that convert.
            </p>
          </motion.div>

          {/* Right 5 Step Nodes */}
          <motion.div
            className="et-srv-approach-steps"
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: '-50px' }}
            variants={containerStagger}
          >
            {approachSteps.map((step, idx) => (
              <motion.div
                key={step.num}
                className="et-srv-step-node"
                variants={itemFadeUp}
                whileHover={{ y: -3, transition: { duration: 0.2 } }}
              >
                <div className="et-srv-step-top">
                  <motion.div
                    className="et-srv-step-icon"
                    whileHover={{ scale: 1.1, rotate: 6 }}
                    transition={{ duration: 0.2 }}
                  >
                    <span className="material-symbols-outlined">{step.icon}</span>
                  </motion.div>
                  {idx < approachSteps.length - 1 && (
                    <motion.span
                      className="et-srv-step-arrow"
                      aria-hidden="true"
                      animate={{ x: [0, 4, 0] }}
                      transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut', delay: idx * 0.25 }}
                    >
                      &rarr;
                    </motion.span>
                  )}
                </div>
                <span className="et-srv-step-num">{step.num}</span>
                <h4 className="et-srv-step-title">{step.title}</h4>
                <p className="et-srv-step-desc">{step.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* 6. CALL TO ACTION BANNER */}
      <section className="et-srv-cta-section">
        <div className="et-srv-container">
          <motion.div
            className="et-srv-cta-card"
            initial={{ opacity: 0, y: 32, scale: 0.98 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: '-50px' }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="et-srv-cta-ambient" aria-hidden="true" />

            <motion.div
              className="et-srv-cta-left"
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1 }}
            >
              <span className="et-srv-cta-tag">Have a big vision?</span>
              <h2 className="et-srv-cta-title">Let's Build An Iconic Brand Together.</h2>
            </motion.div>

            <motion.div
              className="et-srv-cta-right"
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.15 }}
            >
              <p className="et-srv-cta-desc">
                Whether you need complete brand strategy, performance marketing campaigns, marketing automation, or SEO/AEO/GEO optimization — we're here to make it happen.
              </p>
              <motion.button
                className="et-srv-btn et-srv-btn--primary"
                onClick={() => window.dispatchEvent(new Event('open-contact-modal'))}
                whileHover={{ scale: 1.04 }}
                whileTap={{ scale: 0.96 }}
              >
                Start a Conversation{' '}
                <motion.span
                  className="material-symbols-outlined et-arrow-nudge"
                  animate={{ x: [0, 5, 0] }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                >
                  arrow_forward
                </motion.span>
              </motion.button>
            </motion.div>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

export default EthiroliPage;
