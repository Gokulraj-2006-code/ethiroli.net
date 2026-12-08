import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ContactModal from '../contact/ContactModal';

const NAV_ITEMS = [
    { label: 'Home', to: '/', icon: 'fa-solid fa-house', isActive: (path) => path === '/' },
    { label: 'About Us', to: '/about', icon: 'fa-solid fa-circle-info', isActive: (path) => path === '/about' },
    {
        label: 'Services',
        to: '/services',
        icon: 'fa-solid fa-layer-group',
        isActive: (path) => path === '/services',
        hasDropdown: true,
        children: [
            { label: 'All Services', to: '/services' },
            { label: 'Brand Identity & Strategy', to: '/services#disciplines' },
            { label: 'Performance & Automation', to: '/services#solutions' },
        ],
    },
    { label: 'Projects', to: '/projects', icon: 'fa-solid fa-diagram-project', isActive: (path) => path.startsWith('/projects') },
    { label: 'Careers', to: '/career', icon: 'fa-solid fa-briefcase', isActive: (path) => path.startsWith('/career') },
    { label: 'Contact', to: '/contact_us', icon: 'fa-solid fa-envelope', isActive: (path) => path === '/contact_us' },
];

const Navbar = () => {
    const [scrolled, setScrolled] = useState(false);
    const [menuOpenPath, setMenuOpenPath] = useState(null);
    const [servicesOpenPath, setServicesOpenPath] = useState(null);
    const [contactOpen, setContactOpen] = useState(false);
    const location = useLocation();
    const menuOpen = menuOpenPath === location.pathname;
    const servicesOpen = servicesOpenPath === location.pathname;
    const setMenuOpen = (next) => setMenuOpenPath((prev) => {
        const current = prev === location.pathname;
        const resolved = typeof next === 'function' ? next(current) : next;
        return resolved ? location.pathname : null;
    });
    const setServicesOpen = (next) => setServicesOpenPath(next ? location.pathname : null);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 36);
        };

        handleScroll();
        window.addEventListener('scroll', handleScroll, { passive: true });
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    const toggleMenu = () => setMenuOpen((prev) => !prev);
    const isAbout = location.pathname === '/about';

    // Lock page scrolling and support Escape while the drawer is open.
    useEffect(() => {
        if (!menuOpen) return undefined;

        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        document.body.classList.add('mobile-menu-open');

        const handleKeyDown = (event) => {
            if (event.key === 'Escape') setMenuOpenPath(null);
        };
        document.addEventListener('keydown', handleKeyDown);

        return () => {
            document.body.style.overflow = previousOverflow;
            document.body.classList.remove('mobile-menu-open');
            document.removeEventListener('keydown', handleKeyDown);
        };
    }, [menuOpen]);

    return (
        <nav
            className={`main-nav ${scrolled ? 'scrolled' : ''}${isAbout ? ' about-nav' : ''}${menuOpen ? ' menu-open' : ''}`}
            id="navbar"
        >
            <div className="nav-container">
                <Link to="/" className="logo" aria-label="Ethiroli Digital Solutions home">
                    <img src="/assets/images/ethiroli_logo.png" alt="Ethiroli Logo" />
                    <span className="nav-brand-text">
                        <strong>ETHIROLI</strong>
                        <small>DIGITAL SOLUTIONS</small>
                    </span>
                </Link>
                <span className="nav-logo-divider" aria-hidden="true"></span>
                <ul className="nav-links">
                    {NAV_ITEMS.map((item) => {
                        const active = item.isActive(location.pathname);
                        if (item.hasDropdown) {
                            return (
                                <li
                                    key={item.to}
                                    className={`nav-item-dropdown ${servicesOpen ? 'is-open' : ''}`}
                                    onMouseEnter={() => setServicesOpen(true)}
                                    onMouseLeave={() => setServicesOpen(false)}
                                >
                                    <div className="nav-dropdown-trigger-wrap">
                                        <Link
                                            to={item.to}
                                            className={active ? 'active' : ''}
                                            aria-current={active ? 'page' : undefined}
                                        >
                                            <span>{item.label}</span>
                                            <i className="fa-solid fa-chevron-down nav-dropdown-arrow" aria-hidden="true"></i>
                                        </Link>
                                    </div>
                                    <ul className="nav-dropdown-menu" aria-label="Services submenu">
                                        {item.children.map((child) => (
                                            <li key={child.to}>
                                                <Link to={child.to} onClick={() => setServicesOpen(false)}>
                                                    {child.label}
                                                </Link>
                                            </li>
                                        ))}
                                    </ul>
                                </li>
                            );
                        }
                        return (
                            <li key={item.to}>
                                <Link
                                    to={item.to}
                                    className={active ? 'active' : ''}
                                    aria-current={active ? 'page' : undefined}
                                >
                                    {item.label}
                                </Link>
                            </li>
                        );
                    })}
                </ul>
                <div className="nav-actions">
                    <button type="button" className="nav-cta-pill" onClick={() => setContactOpen(true)}>
                        <span>LET&apos;S TALK</span>
                        <span className="nav-cta-arrow" aria-hidden="true">&#8599;</span>
                    </button>
                </div>
                <button
                    type="button"
                    className={`hamburger ${menuOpen ? 'open' : ''}`}
                    id="hamburger-btn"
                    aria-label="Menu"
                    aria-expanded={menuOpen}
                    onClick={toggleMenu}
                >
                    <span></span>
                    <span></span>
                    <span></span>
                </button>
            </div>

            <div
                className={`mobile-menu-backdrop ${menuOpen ? 'active' : ''}`}
                onClick={() => setMenuOpen(false)}
                aria-hidden="true"
            ></div>

            <div className={`mobile-menu ${menuOpen ? 'active' : ''}`} id="mobile-menu" aria-hidden={!menuOpen}>
                <div className="mobile-menu-head">
                    <Link to="/" className="mobile-menu-brand" onClick={() => setMenuOpen(false)} aria-label="Ethiroli home">
                        <img src="/assets/images/ethiroli_logo.png" alt="" />
                        <span>
                            <strong>ETHIROLI</strong>
                            <small>DIGITAL SOLUTIONS</small>
                        </span>
                    </Link>
                    <button
                        type="button"
                        className="mobile-menu-close"
                        aria-label="Close menu"
                        onClick={() => setMenuOpen(false)}
                    >
                        &times;
                    </button>
                </div>

                <nav className="mobile-menu-nav" aria-label="Mobile navigation">
                    <ul>
                        {NAV_ITEMS.map((item) => (
                            <li key={item.to}>
                                <Link
                                    to={item.to}
                                    className={`mobile-link ${item.isActive(location.pathname) ? 'active' : ''}`}
                                    onClick={() => setMenuOpen(false)}
                                    aria-current={item.isActive(location.pathname) ? 'page' : undefined}
                                >
                                    <span className="mobile-link-icon" aria-hidden="true">
                                        <i className={item.icon}></i>
                                    </span>
                                    <span className="mobile-link-label">{item.label}</span>
                                    <i className="fa-solid fa-chevron-right mobile-link-arrow" aria-hidden="true"></i>
                                </Link>
                            </li>
                        ))}
                    </ul>
                </nav>

                <div className="mobile-menu-foot">
                    <button
                        type="button"
                        className="mobile-menu-cta"
                        onClick={() => { setMenuOpen(false); setContactOpen(true); }}
                    >
                        LET&apos;S TALK &#8599;
                    </button>
                    <a className="mobile-menu-contact" href="tel:+916380049042">
                        <i className="fa-solid fa-phone" aria-hidden="true"></i>
                        +91 63800 49042
                    </a>
                    <a className="mobile-menu-contact" href="mailto:ethiroli.net@gmail.com">
                        <i className="fa-regular fa-envelope" aria-hidden="true"></i>
                        ethiroli.net@gmail.com
                    </a>
                    <div className="mobile-menu-social">
                        <a href="https://www.instagram.com/_ethiroli_?igsh=MXQ1MTZuaXlhaGVyaA==" title="Instagram" target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                            <i className="fa-brands fa-instagram" aria-hidden="true"></i>
                        </a>
                        <a href="https://www.linkedin.com/company/ethiroli-pvt-ltd/" title="LinkedIn" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                            <i className="fa-brands fa-linkedin-in" aria-hidden="true"></i>
                        </a>
                        <a href="https://wa.me/916380049042?text=Hello%20Ethiroli!%20I%20would%20like%20to%20inquire%20about%20your%20services." title="WhatsApp" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                            <i className="fa-brands fa-whatsapp" aria-hidden="true"></i>
                        </a>
                    </div>
                </div>
            </div>

            <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
        </nav>
        
    );
};

export default Navbar;
