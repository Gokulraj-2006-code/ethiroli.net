import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Scrolls the window back to the top whenever the route pathname changes.
 * Mount once inside the router (e.g. as the first child) so every page
 * always starts at the top of the page.
 */
const ScrollToTop = () => {
    const { pathname } = useLocation();

    useEffect(() => {
        if ('scrollRestoration' in window.history) {
            window.history.scrollRestoration = 'manual';
        }

        const root = document.documentElement;
        const previousBehavior = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        window.scrollTo(0, 0);

        const frame = window.requestAnimationFrame(() => {
            window.scrollTo(0, 0);
            root.style.scrollBehavior = previousBehavior;
        });

        return () => {
            window.cancelAnimationFrame(frame);
            root.style.scrollBehavior = previousBehavior;
        };
    }, [pathname]);

    return null;
};

export default ScrollToTop;
