/* ============================================
   INTEGRITY PLUMBING — Scroll Animations
   IntersectionObserver-based fade-in animations
   ============================================ */

(function() {
    'use strict';

    var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
        // Show all elements immediately for users who prefer reduced motion
        document.querySelectorAll('.animate-on-scroll').forEach(function(el) {
            el.classList.add('animated');
        });
        return;
    }

    // Add animate-on-scroll class to sections and key elements
    var animateTargets = document.querySelectorAll(
        '.service-card, .why-card, .testimonial-card, .area-item, .stat, ' +
        '.faq-item, .about-text, .photo-placeholder, .section-header, ' +
        '.hero-content, .estimator-form, .estimator-info, .contact-form-wrapper, .contact-info-panel'
    );

    animateTargets.forEach(function(el) {
        el.classList.add('animate-on-scroll');
    });

    var observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('animated');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    });

    document.querySelectorAll('.animate-on-scroll').forEach(function(el) {
        observer.observe(el);
    });
})();
