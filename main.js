(function () {
    var root = document.documentElement;
    root.classList.add('js');

    // ----- Theme toggle -----
    var toggle = document.querySelector('.theme-toggle');
    var media = window.matchMedia('(prefers-color-scheme: dark)');

    function currentTheme() {
        return root.getAttribute('data-theme') || (media.matches ? 'dark' : 'light');
    }

    function syncThemeColor() {
        var color = currentTheme() === 'dark' ? '#0c0c0d' : '#fafaf9';
        document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) {
            meta.setAttribute('content', color);
        });
    }

    if (toggle) {
        toggle.addEventListener('click', function () {
            var next = currentTheme() === 'dark' ? 'light' : 'dark';
            root.setAttribute('data-theme', next);
            localStorage.setItem('theme', next);
            syncThemeColor();
        });
    }
    if (root.getAttribute('data-theme')) syncThemeColor();

    // ----- Header border on scroll -----
    var header = document.querySelector('.site-header');
    function onScroll() {
        if (header) header.classList.toggle('scrolled', window.scrollY > 8);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // ----- Footer year -----
    var year = document.getElementById('year');
    if (year) year.textContent = new Date().getFullYear();

    if (!('IntersectionObserver' in window)) {
        document.querySelectorAll('.reveal').forEach(function (el) {
            el.classList.add('visible');
        });
        return;
    }

    // ----- Reveal sections on scroll -----
    var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach(function (el) {
        revealObserver.observe(el);
    });

    // ----- Highlight the nav link for the section in view -----
    var navLinks = document.querySelectorAll('.site-nav a');
    if (!navLinks.length) return;

    var sections = Array.prototype.map.call(navLinks, function (link) {
        return document.querySelector(link.getAttribute('href'));
    }).filter(Boolean);

    function setActive(id) {
        navLinks.forEach(function (link) {
            link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
    }

    var navObserver = new IntersectionObserver(function (entries) {
        if (window.scrollY < 40) {
            setActive('');
            return;
        }
        entries.forEach(function (entry) {
            if (entry.isIntersecting) setActive(entry.target.id);
        });
    }, { rootMargin: '-40% 0px -55% 0px' });
    sections.forEach(function (section) {
        navObserver.observe(section);
    });

    // At the very top, clear the highlight; at the bottom, highlight the last section.
    window.addEventListener('scroll', function () {
        if (window.scrollY < 40) {
            setActive('');
        } else if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) {
            setActive(sections[sections.length - 1].id);
        }
    }, { passive: true });
})();
