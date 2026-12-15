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

    // ----- Highlight the nav link for the section in view -----
    var navLinks = document.querySelectorAll('.site-nav a');
    var sections = Array.prototype.map.call(navLinks, function (link) {
        return document.querySelector(link.getAttribute('href'));
    }).filter(Boolean);

    function setActive(id) {
        navLinks.forEach(function (link) {
            link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
    }

    // Active section = the last one whose top has passed 40% of the viewport.
    // Nothing is active at the very top; the last section is active at the very bottom.
    function updateActive() {
        if (!sections.length) return;
        if (window.scrollY < 40) {
            setActive('');
            return;
        }
        if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
            setActive(sections[sections.length - 1].id);
            return;
        }
        var line = window.innerHeight * 0.4;
        var current = '';
        sections.forEach(function (section) {
            if (section.getBoundingClientRect().top <= line) current = section.id;
        });
        setActive(current);
    }

    var ticking = false;
    window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
            ticking = false;
            updateActive();
        });
    }, { passive: true });
    window.addEventListener('resize', updateActive);
    window.addEventListener('load', updateActive);
    updateActive();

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
})();
