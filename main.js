(function () {
    var root = document.documentElement;
    root.classList.add('js');

    // ----- Local preview -----
    // GitHub Pages serves folder/index.html for links like ./library/, but a page opened from
    // disk (file://) shows a folder listing instead. Point such links at index.html locally.
    if (window.location.protocol === 'file:') {
        document.querySelectorAll('a[href]').forEach(function (link) {
            var url = new URL(link.href);
            if (url.protocol === 'file:' && url.pathname.slice(-1) === '/') {
                url.pathname += 'index.html';
                link.href = url.href;
            }
        });
    }

    // ----- Header border on scroll -----
    var header = document.querySelector('.site-header');
    function onScroll() {
        if (header) header.classList.toggle('scrolled', window.scrollY > 8);
    }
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

    // One scroll listener, run at most once per frame, updates the header and the nav.
    var ticking = false;
    window.addEventListener('scroll', function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
            ticking = false;
            onScroll();
            updateActive();
        });
    }, { passive: true });
    window.addEventListener('resize', updateActive);
    window.addEventListener('load', updateActive);
    updateActive();

    // ----- Shared links to a good read (/#<id>) -----
    // Opening the site with a read's id in the hash scrolls to that read and highlights it.
    function highlightRead(id, smooth) {
        var item = id && document.getElementById(id);
        if (!item || !item.classList.contains('read-item')) return;

        var section = item.closest('.reveal');
        if (section) section.classList.add('visible');
        item.scrollIntoView({ behavior: smooth ? 'smooth' : 'instant', block: 'center' });

        item.classList.remove('is-highlighted');
        clearTimeout(item.highlightTimer);
        item.highlightTimer = setTimeout(function () {
            item.classList.add('is-highlighted');
            item.highlightTimer = setTimeout(function () {
                item.classList.remove('is-highlighted');
            }, 3000);
        }, smooth ? 450 : 300);
    }

    function hashId() {
        try {
            return decodeURIComponent(window.location.hash.slice(1));
        } catch (e) {
            return '';
        }
    }

    // The home page shows only a few reads. A shared link to a read that lives only in the
    // library (/#<id> with no such element here) goes to /library/#<id> instead.
    var libraryCard = document.querySelector('.lib-card');
    function redirectToLibrary(id) {
        if (!id || !libraryCard || document.getElementById(id)) return false;
        window.location.replace(libraryCard.href.split('#')[0] + '#' + encodeURIComponent(id));
        return true;
    }

    if (!redirectToLibrary(hashId())) highlightRead(hashId(), false);
    window.addEventListener('hashchange', function () {
        if (!redirectToLibrary(hashId())) highlightRead(hashId(), true);
    });

    // Copy-link buttons next to each read.
    function copyText(value) {
        if (navigator.clipboard && window.isSecureContext) {
            return navigator.clipboard.writeText(value);
        }
        return new Promise(function (resolve, reject) {
            var field = document.createElement('textarea');
            field.value = value;
            field.setAttribute('readonly', '');
            field.style.position = 'fixed';
            field.style.opacity = '0';
            document.body.appendChild(field);
            field.select();
            var ok = false;
            try {
                ok = document.execCommand('copy');
            } catch (e) {
                ok = false;
            }
            document.body.removeChild(field);
            if (ok) resolve();
            else reject(new Error('copy failed'));
        });
    }

    document.querySelectorAll('.read-share').forEach(function (button) {
        var label = button.getAttribute('aria-label');
        button.addEventListener('click', function () {
            var id = button.closest('.read-item').id;
            var url = window.location.href.split('#')[0] + '#' + id;
            copyText(url).then(function () {
                button.classList.add('copied');
                button.setAttribute('aria-label', 'Link copied');
                clearTimeout(button.copiedTimer);
                button.copiedTimer = setTimeout(function () {
                    button.classList.remove('copied');
                    button.setAttribute('aria-label', label);
                }, 1800);
            }, function () {
                // Clipboard unavailable: put the link in the address bar instead.
                history.replaceState(null, '', '#' + id);
            });
        });
    });

    // ----- Reading cat: its eyes follow the pointer -----
    var cats = document.querySelectorAll('.cat');
    if (cats.length) {
        // Pupil travel inside the eye, in SVG units.
        var MAX_X = 4.5;
        var MAX_Y = 2.6;
        // With no pointer, the cat looks part of the way toward the middle of the screen,
        // so it reads the page wherever it sits.
        var REST_REACH = 0.7;

        var eyes = [];
        cats.forEach(function (cat) {
            cat.querySelectorAll('.cat-eye').forEach(function (eye) {
                eyes.push({ shape: eye.querySelector('.cat-eye-shape'), pupil: eye.querySelector('.cat-pupil'), x: 0, y: 0, tx: 0, ty: 0 });
            });
        });
        var pointer = null;
        var frame = 0;

        function aim() {
            var target = pointer || { x: window.innerWidth / 2, y: window.innerHeight / 2 };
            eyes.forEach(function (eye) {
                var box = eye.shape.getBoundingClientRect();
                var dx = target.x - (box.left + box.width / 2);
                var dy = target.y - (box.top + box.height / 2);
                var reach = pointer ? Math.min(1, Math.hypot(dx, dy) / 160) : REST_REACH;
                var angle = Math.atan2(dy, dx);
                eye.tx = Math.cos(angle) * MAX_X * reach;
                eye.ty = Math.sin(angle) * MAX_Y * reach;
            });
        }

        // Ease the pupils toward their targets, then stop until the pointer moves again.
        function step() {
            frame = 0;
            aim();
            var moving = false;
            eyes.forEach(function (eye) {
                eye.x += (eye.tx - eye.x) * 0.25;
                eye.y += (eye.ty - eye.y) * 0.25;
                if (Math.abs(eye.tx - eye.x) > 0.02 || Math.abs(eye.ty - eye.y) > 0.02) moving = true;
                eye.pupil.setAttribute('transform', 'translate(' + eye.x.toFixed(2) + ' ' + eye.y.toFixed(2) + ')');
            });
            if (moving) frame = requestAnimationFrame(step);
        }

        function look() {
            if (!frame) frame = requestAnimationFrame(step);
        }

        function track(event) {
            pointer = { x: event.clientX, y: event.clientY };
            look();
        }

        function rest() {
            pointer = null;
            look();
        }

        window.addEventListener('pointermove', track, { passive: true });
        window.addEventListener('pointerdown', track, { passive: true });
        window.addEventListener('scroll', look, { passive: true });
        window.addEventListener('resize', look);
        window.addEventListener('blur', rest);
        document.documentElement.addEventListener('mouseleave', rest);
        aim();
        eyes.forEach(function (eye) {
            eye.x = eye.tx;
            eye.y = eye.ty;
        });
        step();

        // Blink every few seconds, now and then twice in a row.
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            cats.forEach(function (cat) {
                var blink = function (then) {
                    cat.classList.add('is-blinking');
                    setTimeout(function () {
                        cat.classList.remove('is-blinking');
                        if (then) setTimeout(then, 180);
                    }, 140);
                };
                var scheduleBlink = function () {
                    setTimeout(function () {
                        if (!document.hidden) blink(Math.random() < 0.25 ? function () { blink(); } : null);
                        scheduleBlink();
                    }, 2500 + Math.random() * 4500);
                };
                scheduleBlink();
            });
        }
    }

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
