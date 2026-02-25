/* ============================================
   INTEGRITY PLUMBING — Main JavaScript
   ============================================ */

(function() {
    'use strict';

    /* --- Sticky Header Scroll Effect --- */
    var header = document.getElementById('site-header');
    var isHomePage = document.body.classList.contains('home-page');

    function handleHeaderScroll() {
        if (!isHomePage) return; // Non-home pages have scrolled class by default
        var currentScroll = window.scrollY;
        if (currentScroll > 50) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    }

    if (isHomePage) {
        window.addEventListener('scroll', handleHeaderScroll, { passive: true });
        handleHeaderScroll();
    }

    /* --- Hamburger Menu Toggle --- */
    var hamburger = document.getElementById('hamburger');
    var navLinks = document.getElementById('nav-links');

    if (hamburger && navLinks) {
        hamburger.addEventListener('click', function() {
            var isOpen = navLinks.classList.toggle('mobile-open');
            hamburger.classList.toggle('active');
            hamburger.setAttribute('aria-expanded', isOpen);
            document.body.style.overflow = isOpen ? 'hidden' : '';
        });

        // Close menu when a nav link is clicked
        navLinks.querySelectorAll('.nav-link').forEach(function(link) {
            link.addEventListener('click', function() {
                navLinks.classList.remove('mobile-open');
                hamburger.classList.remove('active');
                hamburger.setAttribute('aria-expanded', 'false');
                document.body.style.overflow = '';
            });
        });
    }

    /* --- Smooth Scroll for Anchor Links --- */
    document.querySelectorAll('a[href^="#"]').forEach(function(anchor) {
        anchor.addEventListener('click', function(e) {
            var targetId = this.getAttribute('href');
            if (targetId === '#') return;
            var target = document.querySelector(targetId);
            if (target) {
                e.preventDefault();
                var headerHeight = header ? header.offsetHeight : 0;
                var targetPosition = target.getBoundingClientRect().top + window.scrollY - headerHeight;
                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    /* --- Hero Quote Slider --- */
    var quoteSlider = document.getElementById('heroQuoteSlider');
    if (quoteSlider) {
        var slides = quoteSlider.querySelectorAll('.hero-quote-slide');
        var current = 0;
        var sliderPaused = false;
        var sliderInterval = null;

        // Respect prefers-reduced-motion
        var prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (prefersReducedMotion.matches) {
            sliderPaused = true;
        }

        function advanceSlide() {
            if (sliderPaused) return;
            slides[current].classList.remove('active');
            var next = (current + 1) % slides.length;
            setTimeout(function() {
                slides[next].classList.add('active');
            }, 400);
            current = next;
        }

        function startSlider() {
            if (sliderInterval) return;
            sliderInterval = setInterval(advanceSlide, 5000);
        }

        function stopSlider() {
            if (sliderInterval) {
                clearInterval(sliderInterval);
                sliderInterval = null;
            }
        }

        // Pause on hover and focus within (WCAG 2.2.2)
        quoteSlider.addEventListener('mouseenter', function() { sliderPaused = true; });
        quoteSlider.addEventListener('mouseleave', function() {
            if (!prefersReducedMotion.matches) sliderPaused = false;
        });
        quoteSlider.addEventListener('focusin', function() { sliderPaused = true; });
        quoteSlider.addEventListener('focusout', function() {
            if (!prefersReducedMotion.matches) sliderPaused = false;
        });

        // Pause when tab is not visible
        document.addEventListener('visibilitychange', function() {
            if (document.hidden) {
                stopSlider();
            } else if (!prefersReducedMotion.matches) {
                startSlider();
            }
        });

        if (!prefersReducedMotion.matches) {
            startSlider();
        }
    }

    /* --- "See All Services" Expand/Collapse --- */
    var expandBtn = document.getElementById('expand-services-btn');
    var expandedList = document.getElementById('expanded-services');
    if (expandBtn && expandedList) {
        expandBtn.addEventListener('click', function() {
            var isExpanded = expandedList.classList.toggle('show');
            expandBtn.setAttribute('aria-expanded', isExpanded);
            expandBtn.textContent = isExpanded ? 'Show Fewer Services' : 'See All 29 Services';
        });
    }
})();
