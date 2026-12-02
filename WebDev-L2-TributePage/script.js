/**
 * Chhatrapati Shivaji Maharaj — Tribute Page Interactive Scripts
 * Handles responsive navigation, scroll progress, active nav tracking,
 * timeline era filtering, portrait fallback, and progressive scroll reveal.
 */

(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    initPortraitFallback();
    initNavigation();
    initScrollEffects();
    initTimelineFilters();
    initRevealObserver();
  });

  /**
   * Falls back to secondary public-domain portrait if the primary image fails to load.
   */
  function initPortraitFallback() {
    var portrait = document.getElementById('hero-portrait-img');
    if (!portrait) return;

    portrait.addEventListener('error', function handleImageError() {
      var fallback = portrait.getAttribute('data-fallback-src');
      if (fallback && portrait.src !== fallback) {
        portrait.src = fallback;
        portrait.removeAttribute('data-fallback-src');
      }
    });
  }

  /**
   * Controls accessible mobile drawer navigation.
   */
  function initNavigation() {
    var toggle = document.getElementById('nav-toggle');
    var menu = document.getElementById('nav-menu');
    var links = document.querySelectorAll('.nav-link');

    if (!toggle || !menu) return;

    function setMenuOpen(isOpen) {
      toggle.setAttribute('aria-expanded', String(isOpen));
      menu.classList.toggle('open', isOpen);
    }

    toggle.addEventListener('click', function () {
      var expanded = toggle.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!expanded);
    });

    links.forEach(function (link) {
      link.addEventListener('click', function () {
        setMenuOpen(false);
      });
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && menu.classList.contains('open')) {
        setMenuOpen(false);
        toggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (
        menu.classList.contains('open') &&
        !menu.contains(event.target) &&
        !toggle.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    });
  }

  /**
   * Updates header state, reading progress bar, back-to-top button, and active nav links.
   */
  function initScrollEffects() {
    var header = document.getElementById('site-header');
    var progressBar = document.getElementById('reading-progress');
    var backToTop = document.getElementById('back-to-top');
    var sections = document.querySelectorAll('main section[id]');
    var navLinks = document.querySelectorAll('.nav-link');
    var ticking = false;

    function updateOnScroll() {
      var scrollTop = window.scrollY || window.pageYOffset;
      var docHeight = document.documentElement.scrollHeight - window.innerHeight;
      var progress = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;

      if (header) {
        header.classList.toggle('scrolled', scrollTop > 24);
      }
      if (progressBar) {
        progressBar.style.width = progress.toFixed(1) + '%';
      }
      if (backToTop) {
        backToTop.hidden = scrollTop < 420;
      }

      ticking = false;
    }

    window.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          window.requestAnimationFrame(updateOnScroll);
          ticking = true;
        }
      },
      { passive: true }
    );

    updateOnScroll();

    if (backToTop) {
      backToTop.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
    }

    if ('IntersectionObserver' in window && sections.length && navLinks.length) {
      var sectionObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var id = entry.target.getAttribute('id');
            navLinks.forEach(function (link) {
              var isMatch = link.getAttribute('href') === '#' + id;
              link.classList.toggle('active', isMatch);
            });
          });
        },
        {
          rootMargin: '-35% 0px -55% 0px',
          threshold: 0
        }
      );

      sections.forEach(function (section) {
        sectionObserver.observe(section);
      });
    }
  }

  /**
   * Filters timeline milestones by historical era and updates screen-reader status.
   */
  function initTimelineFilters() {
    var filterButtons = document.querySelectorAll('.filter-btn');
    var items = document.querySelectorAll('.timeline-item');
    var statusEl = document.getElementById('timeline-status');

    if (!filterButtons.length || !items.length) return;

    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var selectedEra = btn.getAttribute('data-filter') || 'all';
        var visibleCount = 0;

        filterButtons.forEach(function (other) {
          var isSelected = other === btn;
          other.classList.toggle('active', isSelected);
          other.setAttribute('aria-pressed', String(isSelected));
        });

        items.forEach(function (item) {
          var itemEra = item.getAttribute('data-era');
          var show = selectedEra === 'all' || itemEra === selectedEra;
          item.classList.toggle('is-hidden', !show);
          if (show) {
            item.classList.add('is-visible');
            visibleCount += 1;
          }
        });

        if (statusEl) {
          statusEl.textContent = 'Showing ' + visibleCount + ' historical milestones.';
        }
      });
    });
  }

  /**
   * Progressively reveals sections and cards as they enter the viewport.
   */
  function initRevealObserver() {
    var revealEls = document.querySelectorAll('.reveal');
    if (!revealEls.length) return;

    var prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      revealEls.forEach(function (el) {
        el.classList.add('is-visible');
      });
      return;
    }

    var revealObserver = new IntersectionObserver(
      function (entries, observer) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -40px 0px'
      }
    );

    revealEls.forEach(function (el) {
      revealObserver.observe(el);
    });
  }
})();
