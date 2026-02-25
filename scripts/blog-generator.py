#!/usr/bin/env python3
"""
Integrity Plumbing — Automated Blog Post Generator
Runs via cron job on Hostinger. Generates SEO-optimized blog posts.

Cron schedule (weekly, Sundays at 3am):
0 3 * * 0 /usr/bin/python3 /home/user/public_html/scripts/blog-generator.py
"""

import os
import json
import random
import re
import logging
import math
from datetime import datetime

# ── Paths ────────────────────────────────────────────────────────────────────
BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
POSTS_DIR = os.path.join(BASE_DIR, 'blog', 'posts')
BLOG_INDEX = os.path.join(BASE_DIR, 'blog', 'index.html')
POSTS_JSON = os.path.join(BASE_DIR, 'blog', 'posts', 'posts.json')
TOPICS_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '.topics_used.json')
LOG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'logs')

# ── Logging ──────────────────────────────────────────────────────────────────
os.makedirs(LOG_DIR, exist_ok=True)
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s [%(levelname)s] %(message)s',
    handlers=[
        logging.FileHandler(os.path.join(LOG_DIR, 'blog-generator.log')),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# ── Configuration ────────────────────────────────────────────────────────────
OPENAI_API_KEY = os.environ.get('OPENAI_API_KEY', '')

TOPICS = [
    {
        "title": "Preparing Your Pipes for Oklahoma Winter: Freeze Prevention Guide",
        "slug": "preparing-pipes-oklahoma-winter",
        "keywords": "freeze prevention Owasso, winter plumbing tips Tulsa, frozen pipes Oklahoma"
    },
    {
        "title": "Summer Plumbing Tips for Owasso Homeowners",
        "slug": "summer-plumbing-tips-owasso",
        "keywords": "summer plumbing Owasso, plumbing maintenance tips Tulsa"
    },
    {
        "title": "Spring Plumbing Maintenance Checklist for Tulsa Area Homes",
        "slug": "spring-plumbing-maintenance-tulsa",
        "keywords": "spring plumbing maintenance, Tulsa plumber, plumbing checklist"
    },
    {
        "title": "Drain Cleaning Services in Owasso OK: What to Expect",
        "slug": "drain-cleaning-services-owasso",
        "keywords": "drain cleaning Owasso OK, clogged drain Tulsa, drain service"
    },
    {
        "title": "Water Heater Repair in Tulsa: Signs You Need Service",
        "slug": "water-heater-repair-tulsa-signs",
        "keywords": "water heater repair Tulsa, water heater Owasso, hot water problems"
    },
    {
        "title": "Emergency Plumber in Owasso: 24/7 Help When You Need It",
        "slug": "emergency-plumber-owasso",
        "keywords": "emergency plumber Owasso, 24/7 plumber Tulsa, plumbing emergency"
    },
    {
        "title": "Slab Leak Detection in Owasso OK: What Every Homeowner Should Know",
        "slug": "slab-leak-detection-owasso",
        "keywords": "slab leak detection Owasso, slab leak repair Tulsa, foundation leak"
    },
    {
        "title": "Why Is My Water Heater Making Noise?",
        "slug": "water-heater-making-noise",
        "keywords": "water heater noise, water heater popping, water heater rumbling"
    },
    {
        "title": "How to Prevent Frozen Pipes in Oklahoma",
        "slug": "prevent-frozen-pipes-oklahoma",
        "keywords": "frozen pipes Oklahoma, pipe freeze prevention, winter plumbing"
    },
    {
        "title": "What Is a Slab Leak and Why Is It Dangerous?",
        "slug": "what-is-slab-leak-dangerous",
        "keywords": "slab leak, slab leak damage, slab leak signs"
    },
    {
        "title": "Signs Your Sewer Line Needs Attention",
        "slug": "signs-sewer-line-needs-attention",
        "keywords": "sewer line repair Owasso, sewer problems, sewer line signs"
    },
    {
        "title": "When to Repair vs Replace Your Water Heater",
        "slug": "repair-vs-replace-water-heater",
        "keywords": "water heater repair or replace, new water heater, water heater lifespan"
    }
]

SYSTEM_PROMPT = """Write an SEO-optimized blog post that:
- Targets local keywords (Owasso, Tulsa, Broken Arrow, etc.)
- Is helpful, educational, and written for homeowners (not plumbers)
- Naturally mentions Integrity Plumbing services
- Includes a call to action with phone number (918) 955-4160
- Is 800-1200 words
- Uses proper H2/H3 heading structure
- Includes an FAQ section at the bottom (3-4 questions)
- Sounds human, warm, Oklahoma-friendly — not corporate or AI-generated

Company info to include naturally:
- Family-run, owner-operated since 2001
- 24+ years experience
- A+ BBB Rating
- Licensed & Insured
- Free estimates
- Serves Owasso, Tulsa metro, and surrounding areas
- Owner: Don Chambers
- Phone: (918) 955-4160"""

# ── HTML Templates ───────────────────────────────────────────────────────────
POST_TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{title} | Integrity Plumbing | Owasso OK</title>
    <meta name="description" content="{meta_description}">
    <meta name="keywords" content="{keywords}">
    <link rel="canonical" href="https://integrityplumbingok.com/blog/{slug}">
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;600;700;800&family=Open+Sans:wght@400;600&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="../../css/style.css">
    <link rel="stylesheet" href="../../css/responsive.css">
    <link rel="stylesheet" href="../../css/animations.css">
    <noscript>
        <style>
            .animate-on-scroll {{ opacity: 1; transform: none; }}
            .chatbot-bubble {{ display: none !important; }}
        </style>
    </noscript>
    <script type="application/ld+json">
    {{
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": "{title}",
        "description": "{meta_description}",
        "author": {{ "@type": "Organization", "name": "Integrity Plumbing" }},
        "publisher": {{ "@type": "Organization", "name": "Integrity Plumbing" }},
        "datePublished": "{date}",
        "dateModified": "{date}"
    }}
    </script>
</head>
<body>
    <a href="#main-content" class="skip-to-content">Skip to main content</a>

    <header id="site-header" class="site-header scrolled">
        <nav class="nav-container container" aria-label="Main navigation">
            <a href="../../" class="nav-logo" aria-label="Integrity Plumbing - Home">
                <span class="logo-text">Integrity<span class="logo-highlight"> Plumbing</span></span>
                <span class="logo-est">Est. 2001</span>
            </a>
            <ul class="nav-links" id="nav-links">
                <li><a href="../../" class="nav-link">Home</a></li>
                <li><a href="../../services.html" class="nav-link">Services</a></li>
                <li><a href="../../about.html" class="nav-link">About</a></li>
                <li><a href="../../reviews.html" class="nav-link">Reviews</a></li>
                <li><a href="../" class="nav-link active">Blog</a></li>
                <li><a href="../../contact.html" class="nav-link">Contact</a></li>
            </ul>
            <div class="nav-actions">
                <a href="tel:9189554160" class="nav-phone" aria-label="Call us at (918) 955-4160">
                    <svg class="icon-phone" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    <span class="phone-number">(918) 955-4160</span>
                </a>
                <a href="../../contact.html" class="nav-cta">Free Estimate</a>
            </div>
            <button class="hamburger" id="hamburger" aria-label="Toggle menu" aria-expanded="false" aria-controls="nav-links">
                <span class="hamburger-line"></span>
                <span class="hamburger-line"></span>
                <span class="hamburger-line"></span>
            </button>
        </nav>
    </header>

    <main id="main-content">
        <article class="blog-post section-padding">
            <div class="container blog-post-container">
                <a href="../" class="blog-back">&larr; Back to Blog</a>
                <h1>{title}</h1>
                <div class="blog-meta">
                    <span>By Integrity Plumbing</span>
                    <span>{date_display}</span>
                    <span>{read_time}</span>
                </div>
                {content}
                <div class="blog-cta">
                    <h3>Need Plumbing Help?</h3>
                    <p>Don and the team at Integrity Plumbing are ready to help. Serving Owasso, Tulsa, and surrounding areas.</p>
                    <a href="tel:9189554160" class="btn btn-primary">Call (918) 955-4160</a>
                    <a href="../../contact.html" class="btn btn-accent">Request Service Online</a>
                </div>
            </div>
        </article>
    </main>

    <footer id="site-footer" class="site-footer">
        <div class="footer-cta-banner">
            <div class="container footer-cta-inner">
                <div class="footer-cta-text">
                    <h3>Ready to Fix Your Plumbing?</h3>
                    <p>Get a free, no-obligation estimate today.</p>
                </div>
                <div class="footer-cta-actions">
                    <a href="../../contact.html" class="footer-cta-btn">Get a Free Estimate</a>
                    <a href="tel:9189554160" class="footer-cta-phone">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                        (918) 955-4160
                    </a>
                </div>
            </div>
        </div>
        <div class="footer-body">
            <div class="container footer-grid">
                <div class="footer-col footer-brand">
                    <span class="footer-logo">Integrity<span class="logo-highlight"> Plumbing</span></span>
                    <p class="footer-tagline">Owasso's trusted plumber since 2001. Honest pricing, quality workmanship, and treating every customer's home like our own.</p>
                    <div class="footer-badges">
                        <span class="footer-badge"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg> Licensed &amp; Insured</span>
                        <span class="footer-badge"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg> A+ BBB Rated</span>
                    </div>
                    <div class="footer-social">
                        <a href="#" aria-label="Facebook" class="social-link"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z"/></svg></a>
                        <a href="https://maps.google.com/?q=17713+E+92nd+St+N+Owasso+OK+74055" aria-label="Google Business" class="social-link" target="_blank" rel="noopener"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 17.93c-3.95-.49-7-3.85-7-7.93 0-.62.08-1.21.21-1.79L9 15v1c0 1.1.9 2 2 2v1.93zm6.9-2.54c-.26-.81-1-1.39-1.9-1.39h-1v-3c0-.55-.45-1-1-1H8v-2h2c.55 0 1-.45 1-1V7h2c1.1 0 2-.9 2-2v-.41c2.93 1.19 5 4.06 5 7.41 0 2.08-.8 3.97-2.1 5.39z"/></svg></a>
                        <a href="https://www.yelp.com/biz/integrity-plumbing-owasso" aria-label="Yelp" class="social-link" target="_blank" rel="noopener"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.871 15.32c-.34.5-.37 1.07-.09 1.27l2.97 2.1c.28.2.76.05 1.06-.33l2.3-3c.3-.38.35-.86.11-1.07l-2.55-2.23c-.24-.21-.7-.12-1.03.2l-2.77 3.06zM10.52 12.73c.45-.33.58-.88.29-1.23L7.4 7.57c-.29-.35-.82-.38-1.18-.08L3.2 10c-.36.3-.42.8-.14 1.11l3.33 3.64c.28.31.8.31 1.16.01l2.97-2.03zM12.2 10.96c.52.14 1.06-.1 1.2-.52l1.86-5.42c.14-.42-.17-.89-.7-1.04l-3.8-1.08c-.53-.15-1.02.13-1.08.62l-.66 5.62c-.06.5.36.93.88 1.04l2.3.78z"/></svg></a>
                        <a href="https://www.bbb.org/us/ok/owasso/profile/plumber/integrity-plumbing-1025-38037235" aria-label="BBB" class="social-link" target="_blank" rel="noopener"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2" fill="currentColor"/><text x="12" y="15" text-anchor="middle" fill="#052D2D" font-family="Arial,sans-serif" font-size="8" font-weight="bold">BBB</text></svg></a>
                        <a href="https://nextdoor.com/pages/integrity-plumbing-owasso-ok/" aria-label="Nextdoor" class="social-link" target="_blank" rel="noopener"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.5 14.5h-3v-4c0-.83-.67-1.5-1.5-1.5s-1.5.67-1.5 1.5v4h-3V10l4.5-3.5L16.5 10v6.5z"/></svg></a>
                    </div>
                </div>
                <div class="footer-col footer-links">
                    <h3>Quick Links</h3>
                    <ul>
                        <li><a href="../../services.html">Services</a></li>
                        <li><a href="../../about.html">About Us</a></li>
                        <li><a href="../../reviews.html">Reviews</a></li>
                        <li><a href="../../faq.html">FAQ</a></li>
                        <li><a href="../../estimate.html">Cost Estimator</a></li>
                        <li><a href="../../service-area.html">Service Area</a></li>
                    </ul>
                </div>
                <div class="footer-col footer-links">
                    <h3>Policies</h3>
                    <ul>
                        <li><a href="../../privacy-policy.html">Privacy Policy</a></li>
                        <li><a href="../../terms-of-service.html">Terms of Service</a></li>
                        <li><a href="../../warranty-policy.html">Warranty Policy</a></li>
                        <li><a href="../../accessibility.html">Accessibility</a></li>
                    </ul>
                </div>
                <div class="footer-col footer-contact">
                    <h3>Get In Touch</h3>
                    <ul>
                        <li><div class="footer-contact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg></div><div><span class="footer-contact-label">Phone</span><a href="tel:9189554160">(918) 955-4160</a></div></li>
                        <li><div class="footer-contact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><polyline points="22,6 12,13 2,6"/></svg></div><div><span class="footer-contact-label">Email</span><a href="mailto:integrityplumbingdc@me.com">integrityplumbingdc@me.com</a></div></li>
                        <li><div class="footer-contact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></div><div><span class="footer-contact-label">Address</span><span>17713 E 92nd St N, Owasso, OK 74055</span></div></li>
                        <li><div class="footer-contact-icon"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div><div><span class="footer-contact-label">Hours</span><span>Mon&ndash;Fri: 7am&ndash;6pm</span><span>Sat: 8am&ndash;2pm</span></div></li>
                    </ul>
                </div>
            </div>
        </div>
        <div class="footer-bottom">
            <div class="container footer-bottom-inner">
                <p>&copy; {year} Integrity Plumbing. All Rights Reserved.</p>
                <p>Serving Owasso, Tulsa &amp; Surrounding Areas</p>
            </div>
        </div>
    </footer>

    <script src="../../js/main.js" defer></script>
    <script src="../../js/scroll-animations.js" defer></script>
    <script src="../../js/chatbot.js" defer></script>
</body>
</html>"""

BLOG_CARD_TEMPLATE = """                    <article class="blog-card">
                        <div class="blog-card-img">
                            <div class="blog-img-placeholder">
                                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--color-accent)" stroke-width="1.5" aria-hidden="true"><path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/></svg>
                            </div>
                        </div>
                        <div class="blog-card-content">
                            <span class="blog-date">{date_display}</span>
                            <h2><a href="posts/{file}">{title}</a></h2>
                            <p>{excerpt}</p>
                            <a href="posts/{file}" class="service-link">Read More &rarr;</a>
                        </div>
                    </article>"""


# ── Helper Functions ─────────────────────────────────────────────────────────

def get_used_topics():
    if os.path.exists(TOPICS_FILE):
        with open(TOPICS_FILE, 'r') as f:
            return json.load(f)
    return []


def save_used_topic(slug):
    used = get_used_topics()
    used.append(slug)
    with open(TOPICS_FILE, 'w') as f:
        json.dump(used, f)


def select_topic():
    used = get_used_topics()
    available = [t for t in TOPICS if t['slug'] not in used]
    if not available:
        logger.info("All topics used — resetting topic pool.")
        available = TOPICS
        with open(TOPICS_FILE, 'w') as f:
            json.dump([], f)
    return random.choice(available)


# ── Content Helpers ──────────────────────────────────────────────────────────

def generate_excerpt(content):
    """Extract first paragraph, strip markdown, truncate to 160 chars."""
    # Split into paragraphs and find the first non-heading, non-empty one
    for para in content.split('\n\n'):
        para = para.strip()
        if not para:
            continue
        # Skip headings, lists, blockquotes, horizontal rules
        if para.startswith('#') or para.startswith('-') or para.startswith('*') \
                or para.startswith('>') or para.startswith('---') \
                or re.match(r'^\d+\.', para):
            continue
        # Strip markdown formatting
        text = re.sub(r'\*\*(.+?)\*\*', r'\1', para)  # bold
        text = re.sub(r'\*(.+?)\*', r'\1', text)       # italic
        text = re.sub(r'`(.+?)`', r'\1', text)         # inline code
        text = re.sub(r'\[(.+?)\]\(.+?\)', r'\1', text)  # links
        text = text.strip()
        if len(text) <= 160:
            return text
        return text[:157] + '...'
    return ''


def estimate_read_time(content):
    """Estimate read time based on ~200 words per minute."""
    word_count = len(content.split())
    minutes = max(1, math.ceil(word_count / 200))
    return f"{minutes} min read"


# ── Markdown → HTML ─────────────────────────────────────────────────────────

def markdown_to_html(content):
    """Convert markdown content to HTML with proper list/blockquote handling."""
    lines = content.split('\n')
    html_parts = []
    in_ul = False
    in_ol = False
    in_blockquote = False
    paragraph_buffer = []

    def flush_paragraph():
        nonlocal paragraph_buffer
        if paragraph_buffer:
            text = ' '.join(paragraph_buffer)
            html_parts.append(f'<p>{_inline_format(text)}</p>')
            paragraph_buffer = []

    def close_lists():
        nonlocal in_ul, in_ol
        if in_ul:
            html_parts.append('</ul>')
            in_ul = False
        if in_ol:
            html_parts.append('</ol>')
            in_ol = False

    def close_blockquote():
        nonlocal in_blockquote
        if in_blockquote:
            html_parts.append('</blockquote>')
            in_blockquote = False

    for line in lines:
        stripped = line.strip()

        # Empty line — flush current context
        if not stripped:
            flush_paragraph()
            if not in_ul and not in_ol and not in_blockquote:
                continue
            # Keep lists/blockquotes open across single blank lines
            continue

        # Horizontal rule
        if re.match(r'^---+$', stripped) or re.match(r'^\*\*\*+$', stripped):
            flush_paragraph()
            close_lists()
            close_blockquote()
            html_parts.append('<hr>')
            continue

        # Headings
        heading_match = re.match(r'^(#{1,6})\s+(.+)$', stripped)
        if heading_match:
            flush_paragraph()
            close_lists()
            close_blockquote()
            level = len(heading_match.group(1))
            text = _inline_format(heading_match.group(2))
            html_parts.append(f'<h{level}>{text}</h{level}>')
            continue

        # Blockquote
        if stripped.startswith('>'):
            flush_paragraph()
            close_lists()
            quote_text = stripped.lstrip('>').strip()
            if not in_blockquote:
                html_parts.append('<blockquote>')
                in_blockquote = True
            html_parts.append(f'<p>{_inline_format(quote_text)}</p>')
            continue
        elif in_blockquote:
            close_blockquote()

        # Unordered list
        ul_match = re.match(r'^[-*]\s+(.+)$', stripped)
        if ul_match:
            flush_paragraph()
            close_blockquote()
            if in_ol:
                html_parts.append('</ol>')
                in_ol = False
            if not in_ul:
                html_parts.append('<ul>')
                in_ul = True
            html_parts.append(f'<li>{_inline_format(ul_match.group(1))}</li>')
            continue

        # Ordered list
        ol_match = re.match(r'^\d+\.\s+(.+)$', stripped)
        if ol_match:
            flush_paragraph()
            close_blockquote()
            if in_ul:
                html_parts.append('</ul>')
                in_ul = False
            if not in_ol:
                html_parts.append('<ol>')
                in_ol = True
            html_parts.append(f'<li>{_inline_format(ol_match.group(1))}</li>')
            continue

        # If we were in a list but this line isn't a list item, close it
        if in_ul or in_ol:
            close_lists()

        # Regular text — accumulate into paragraph
        paragraph_buffer.append(stripped)

    # Flush any remaining state
    flush_paragraph()
    close_lists()
    close_blockquote()

    return '\n'.join(html_parts)


def _inline_format(text):
    """Apply inline markdown formatting: bold, italic, links, inline code."""
    # Bold
    text = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', text)
    # Italic (single *)
    text = re.sub(r'\*(.+?)\*', r'<em>\1</em>', text)
    # Inline code
    text = re.sub(r'`(.+?)`', r'<code>\1</code>', text)
    # Links
    text = re.sub(r'\[(.+?)\]\((.+?)\)', r'<a href="\2">\1</a>', text)
    return text


# ── OpenAI API ───────────────────────────────────────────────────────────────

def generate_post(topic):
    """Generate blog post content via OpenAI API."""
    if not OPENAI_API_KEY:
        logger.error("No API key configured. Skipping generation.")
        return None

    try:
        import urllib.request
        data = json.dumps({
            "model": "gpt-4o-mini",
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": f"Write a blog post titled: \"{topic['title']}\"\nTarget keywords: {topic['keywords']}"}
            ],
            "max_tokens": 2500,
            "temperature": 0.7
        }).encode('utf-8')

        req = urllib.request.Request(
            'https://api.openai.com/v1/chat/completions',
            data=data,
            headers={
                'Content-Type': 'application/json',
                'Authorization': f'Bearer {OPENAI_API_KEY}'
            }
        )

        with urllib.request.urlopen(req, timeout=60) as response:
            result = json.loads(response.read().decode('utf-8'))
            content = result['choices'][0]['message']['content']
            logger.info(f"API response received — {len(content)} chars")
            return content
    except Exception as e:
        logger.error(f"API error: {e}")
        return None


# ── File Operations ──────────────────────────────────────────────────────────

def create_post_file(topic, content, read_time):
    """Create the HTML file for the blog post."""
    os.makedirs(POSTS_DIR, exist_ok=True)

    html_content = markdown_to_html(content)
    now = datetime.now()

    post_html = POST_TEMPLATE.format(
        title=topic['title'],
        slug=topic['slug'],
        keywords=topic['keywords'],
        meta_description=f"{topic['title']} - Tips and advice from Integrity Plumbing in Owasso, OK.",
        date=now.strftime('%Y-%m-%d'),
        date_display=now.strftime('%B %Y'),
        content=html_content,
        read_time=read_time,
        year=now.strftime('%Y')
    )

    filepath = os.path.join(POSTS_DIR, f"{topic['slug']}.html")
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(post_html)

    logger.info(f"Created post file: {filepath}")
    return filepath


def update_posts_json(topic, read_time, excerpt):
    """Add the new post to blog/posts/posts.json (newest first)."""
    posts = []
    if os.path.exists(POSTS_JSON):
        with open(POSTS_JSON, 'r', encoding='utf-8') as f:
            posts = json.load(f)

    now = datetime.now()
    new_entry = {
        "title": topic['title'],
        "slug": topic['slug'],
        "date": now.strftime('%Y-%m-%d'),
        "date_display": now.strftime('%B %Y'),
        "excerpt": excerpt,
        "keywords": topic['keywords'],
        "read_time": read_time,
        "file": f"{topic['slug']}.html"
    }

    # Insert newest first
    posts.insert(0, new_entry)

    with open(POSTS_JSON, 'w', encoding='utf-8') as f:
        json.dump(posts, f, indent=4)

    logger.info(f"Updated posts.json — now {len(posts)} posts")
    return new_entry


def update_blog_index(post_entry):
    """Insert a new blog card into blog/index.html right after <div class="blog-grid">."""
    if not os.path.exists(BLOG_INDEX):
        logger.error(f"Blog index not found: {BLOG_INDEX}")
        return False

    with open(BLOG_INDEX, 'r', encoding='utf-8') as f:
        html = f.read()

    card_html = BLOG_CARD_TEMPLATE.format(
        title=post_entry['title'],
        file=post_entry['file'],
        date_display=post_entry['date_display'],
        excerpt=post_entry['excerpt']
    )

    # Find the blog-grid div and insert the new card right after it
    marker = '<div class="blog-grid">'
    idx = html.find(marker)
    if idx == -1:
        logger.error("Could not find blog-grid marker in index.html")
        return False

    insert_pos = idx + len(marker)
    html = html[:insert_pos] + '\n' + card_html + html[insert_pos:]

    with open(BLOG_INDEX, 'w', encoding='utf-8') as f:
        f.write(html)

    logger.info("Updated blog/index.html with new card")
    return True


# ── Main ─────────────────────────────────────────────────────────────────────

if __name__ == '__main__':
    logger.info("=" * 60)
    logger.info("Blog generator started")

    topic = select_topic()
    logger.info(f"Selected topic: {topic['title']}")

    content = generate_post(topic)
    if not content:
        logger.error("No content generated. Check API key configuration.")
        raise SystemExit(1)

    read_time = estimate_read_time(content)
    excerpt = generate_excerpt(content)
    logger.info(f"Read time: {read_time} | Excerpt: {excerpt[:60]}...")

    # Create the HTML post file
    filepath = create_post_file(topic, content, read_time)

    # Update posts.json registry
    post_entry = update_posts_json(topic, read_time, excerpt)

    # Update blog index page
    update_blog_index(post_entry)

    # Mark topic as used
    save_used_topic(topic['slug'])

    logger.info(f"Blog post generated successfully: {topic['slug']}")
    logger.info("=" * 60)
