/**
 * KhataBook – script.js
 * Handles: navbar scroll, dark mode, mobile menu,
 *          scroll animations, FAQ accordion, back-to-top,
 *          active nav link highlighting
 */

'use strict';

/* ============================================================
   DOM References
============================================================ */
const navbar     = document.getElementById('navbar');
const hamburger  = document.getElementById('hamburger');
const navLinks   = document.getElementById('navLinks');
const darkToggle = document.getElementById('darkToggle');
const backToTop  = document.getElementById('backToTop');
const faqItems   = document.querySelectorAll('.faq-item');
const allNavLinks = document.querySelectorAll('.nav-link');
const sections   = document.querySelectorAll('section[id]');

/* ============================================================
   1. NAVBAR – scroll shadow + active link
============================================================ */
function handleScroll() {
  // Sticky shadow
  if (window.scrollY > 20) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }

  // Back-to-top visibility
  if (window.scrollY > 400) {
    backToTop.classList.add('visible');
  } else {
    backToTop.classList.remove('visible');
  }

  // Active nav link based on scroll position
  let current = '';
  sections.forEach(section => {
    const sectionTop = section.offsetTop - 100;
    if (window.scrollY >= sectionTop) {
      current = section.getAttribute('id');
    }
  });

  allNavLinks.forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('href') === `#${current}`) {
      link.classList.add('active');
    }
  });
}

window.addEventListener('scroll', handleScroll, { passive: true });

/* ============================================================
   2. MOBILE MENU – hamburger toggle
============================================================ */
hamburger.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  hamburger.classList.toggle('open', isOpen);
  hamburger.setAttribute('aria-expanded', isOpen);
});

// Close menu when a link is clicked
navLinks.addEventListener('click', e => {
  if (e.target.classList.contains('nav-link')) {
    navLinks.classList.remove('open');
    hamburger.classList.remove('open');
    hamburger.setAttribute('aria-expanded', false);
  }
});

// Close menu on outside click
document.addEventListener('click', e => {
  if (!navbar.contains(e.target)) {
    navLinks.classList.remove('open');
    hamburger.classList.remove('open');
  }
});

/* ============================================================
   3. DARK MODE TOGGLE
============================================================ */
function applyTheme(isDark) {
  document.body.classList.toggle('dark', isDark);
  darkToggle.textContent = isDark ? '☀️' : '🌙';
  darkToggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  localStorage.setItem('kb-theme', isDark ? 'dark' : 'light');
}

// Load saved preference
const savedTheme = localStorage.getItem('kb-theme');
if (savedTheme === 'dark') {
  applyTheme(true);
} else if (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches) {
  applyTheme(true);
}

darkToggle.addEventListener('click', () => {
  applyTheme(!document.body.classList.contains('dark'));
});

/* ============================================================
   4. SCROLL ANIMATIONS – Intersection Observer
============================================================ */
const animatedEls = document.querySelectorAll('.fade-in, .fade-in-delay, .fade-up');

const observerOptions = {
  threshold: 0.12,
  rootMargin: '0px 0px -40px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      // Unobserve after animation to save resources
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

animatedEls.forEach(el => observer.observe(el));

/* ============================================================
   5. FAQ ACCORDION
============================================================ */
faqItems.forEach(item => {
  const question = item.querySelector('.faq-question');
  const answer   = item.querySelector('.faq-answer');

  question.addEventListener('click', () => {
    const isOpen = question.getAttribute('aria-expanded') === 'true';

    // Close all other items
    faqItems.forEach(other => {
      if (other !== item) {
        other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq-answer').classList.remove('open');
      }
    });

    // Toggle current
    question.setAttribute('aria-expanded', !isOpen);
    answer.classList.toggle('open', !isOpen);
  });
});

/* ============================================================
   6. BACK TO TOP
============================================================ */
backToTop.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

/* ============================================================
   7. SMOOTH SCROLL for anchor links
============================================================ */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', e => {
    const target = document.querySelector(anchor.getAttribute('href'));
    if (target) {
      e.preventDefault();
      const offset = target.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: offset, behavior: 'smooth' });
    }
  });
});

/* ============================================================
   8. MINI CHART – animated bar heights on load
============================================================ */
function animateChartBars() {
  const bars = document.querySelectorAll('.chart-bar, .ag-bar, .aps-bar');
  bars.forEach(bar => {
    const targetHeight = bar.style.height;
    bar.style.height = '0%';
    setTimeout(() => {
      bar.style.transition = 'height 1s cubic-bezier(.4,0,.2,1)';
      bar.style.height = targetHeight;
    }, 600);
  });
}

// Run chart animation once hero is visible
const heroObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      animateChartBars();
      heroObserver.disconnect();
    }
  });
}, { threshold: 0.2 });

const heroSection = document.getElementById('home');
if (heroSection) heroObserver.observe(heroSection);

/* ============================================================
   9. COUNTER ANIMATION – trust number
============================================================ */
function animateCounter(el, target, duration = 1500) {
  let start = 0;
  const step = target / (duration / 16);
  const timer = setInterval(() => {
    start += step;
    if (start >= target) {
      el.textContent = target.toLocaleString('en-IN') + '+';
      clearInterval(timer);
    } else {
      el.textContent = Math.floor(start).toLocaleString('en-IN') + '+';
    }
  }, 16);
}

// Observe the trust text for counter trigger
const trustText = document.querySelector('.trust-text strong');
if (trustText) {
  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        animateCounter(trustText, 50000);
        counterObserver.disconnect();
      }
    });
  }, { threshold: 0.5 });
  counterObserver.observe(trustText);
}

/* ============================================================
   10. NAVBAR link click – close mobile menu & smooth scroll
============================================================ */
allNavLinks.forEach(link => {
  link.addEventListener('click', () => {
    allNavLinks.forEach(l => l.classList.remove('active'));
    link.classList.add('active');
  });
});

/* ============================================================
   Init – trigger scroll handler once on load
============================================================ */
handleScroll();
