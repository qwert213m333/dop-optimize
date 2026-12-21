/* ============================================================================
   Dop opti — Motion v4
   Частицы на canvas, прожектор за курсором, 3D-отклик карточек,
   плавное появление блоков, состояние шапки и скорость бегущей строки.
   ========================================================================== */
(function () {
    'use strict';

    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    var docEl = document.documentElement;
    var reduceMotion = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var finePointer = typeof window.matchMedia === 'function' ? window.matchMedia('(hover: hover) and (pointer: fine)').matches : true;

    // ==================== 1. ШАПКА ПРИ ПРОКРУТКЕ ====================
    function initHeaderState() {
        var header = document.querySelector('header.site-header');
        if (!header) return;
        var ticking = false;
        var update = function () {
            ticking = false;
            header.classList.toggle('is-scrolled', window.scrollY > 14);
        };
        window.addEventListener('scroll', function () {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(update);
            }
        }, { passive: true });
        update();
    }

    // ==================== 2. ПРОЖЕКТОР ЗА КУРСОРОМ ====================
    function initSpotlight() {
        if (reduceMotion || !finePointer) return;
        var spot = document.getElementById('fxSpotlight');
        if (!spot) return;

        var targetX = 0;
        var targetY = 0;
        var currentX = 0;
        var currentY = 0;
        var rafId = 0;

        var step = function () {
            rafId = 0;
            currentX += (targetX - currentX) * 0.18;
            currentY += (targetY - currentY) * 0.18;
            spot.style.transform = 'translate3d(' + currentX.toFixed(1) + 'px,' + currentY.toFixed(1) + 'px,0)';
            if (Math.abs(targetX - currentX) > 0.6 || Math.abs(targetY - currentY) > 0.6) {
                rafId = window.requestAnimationFrame(step);
            }
        };

        window.addEventListener('pointermove', function (event) {
            if (event.pointerType === 'touch') return;
            targetX = event.clientX;
            targetY = event.clientY;
            if (!spot.classList.contains('is-on')) {
                currentX = targetX;
                currentY = targetY;
                spot.classList.add('is-on');
            }
            if (!rafId) rafId = window.requestAnimationFrame(step);
        }, { passive: true });

        var hide = function () {
            spot.classList.remove('is-on');
        };
        document.addEventListener('mouseleave', hide);
        window.addEventListener('blur', hide);
    }

    // ==================== 3. ЧАСТИЦЫ НА CANVAS ====================
    function initParticles() {
        if (reduceMotion) return;
        var canvas = document.getElementById('fxParticles');
        if (!canvas || !canvas.getContext) return;
        var ctx = canvas.getContext('2d');
        if (!ctx) return;

        var width = 0;
        var height = 0;
        var dpr = 1;
        var parts = [];
        var rafId = 0;
        var running = false;
        var lastTime = 0;
        var time = 0;
        var mouse = { x: -9999, y: -9999, active: false };

        function pixelRatio(w, h) {
            var ratio = Math.min(window.devicePixelRatio || 1, 2);
            var budget = Math.sqrt(5200000 / Math.max(1, w * h));
            return Math.max(1, Math.min(ratio, budget));
        }

        function makeParticle(randomY) {
            var r = Math.random();
            return {
                x: Math.random() * width,
                y: randomY ? Math.random() * height : (Math.random() < 0.5 ? height + 16 + Math.random() * 40 : Math.random() * height),
                r: 0.55 + r * 1.45,
                vy: -(7 + Math.random() * 17),
                vx: (Math.random() - 0.5) * 9,
                base: 0.22 + Math.random() * 0.5,
                phase: Math.random() * Math.PI * 2,
                speed: 0.5 + Math.random() * 1.3,
                sway: 4 + Math.random() * 12,
                spark: Math.random() < 0.1
            };
        }

        function targetCount() {
            var area = width * height;
            var count = Math.round(area / 24500);
            var mobile = width < 700;
            return Math.max(mobile ? 18 : 26, Math.min(mobile ? 34 : 88, count));
        }

        function rebuild() {
            var target = targetCount();
            if (parts.length > target) parts.length = target;
            while (parts.length < target) parts.push(makeParticle(true));
        }

        function resize() {
            width = Math.max(1, window.innerWidth);
            height = Math.max(1, window.innerHeight);
            dpr = pixelRatio(width, height);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            canvas.style.width = width + 'px';
            canvas.style.height = height + 'px';
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            rebuild();
        }

        function draw(now) {
            rafId = 0;
            if (!running) return;
            if (!lastTime) lastTime = now;
            var dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
            lastTime = now;
            time += dt;

            ctx.clearRect(0, 0, width, height);
            ctx.globalCompositeOperation = 'lighter';

            var count = parts.length;
            var px = new Float32Array(count);
            var py = new Float32Array(count);
            var pa = new Float32Array(count);
            var i;
            var j;

            for (i = 0; i < count; i++) {
                var p = parts[i];
                p.y += p.vy * dt;
                p.x += (p.vx + Math.sin(time * p.speed + p.phase) * p.sway) * dt;

                if (p.y < -24) {
                    p.y = height + 18 + Math.random() * 30;
                    p.x = Math.random() * width;
                }
                if (p.x < -24) p.x = width + 20;
                else if (p.x > width + 24) p.x = -20;

                var x = p.x;
                var y = p.y;

                if (mouse.active) {
                    var mdx = x - mouse.x;
                    var mdy = y - mouse.y;
                    var md2 = mdx * mdx + mdy * mdy;
                    var radius = 132;
                    if (md2 < radius * radius && md2 > 0.01) {
                        var md = Math.sqrt(md2);
                        var push = (1 - md / radius) * 26;
                        x += (mdx / md) * push;
                        y += (mdy / md) * push;
                    }
                }

                var twinkle = 0.72 + 0.28 * Math.sin(time * (0.8 + p.speed * 0.6) + p.phase * 1.7);
                var alpha = p.base * twinkle;
                px[i] = x;
                py[i] = y;
                pa[i] = alpha;

                if (p.spark) {
                    ctx.beginPath();
                    ctx.fillStyle = 'rgba(242,242,242,' + (alpha * 0.16).toFixed(3) + ')';
                    ctx.arc(x, y, p.r * 4.2, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.beginPath();
                ctx.fillStyle = 'rgba(242,242,242,' + alpha.toFixed(3) + ')';
                ctx.arc(x, y, p.r, 0, Math.PI * 2);
                ctx.fill();
            }

            // Линии между близкими частицами
            var maxDist = width < 700 ? 84 : 118;
            var maxDist2 = maxDist * maxDist;
            ctx.lineWidth = 0.8;
            for (i = 0; i < count; i++) {
                for (j = i + 1; j < count; j++) {
                    var dx = px[i] - px[j];
                    var dy = py[i] - py[j];
                    var d2 = dx * dx + dy * dy;
                    if (d2 < maxDist2 && d2 > 0.01) {
                        var d = Math.sqrt(d2);
                        var lineAlpha = (1 - d / maxDist) * Math.min(pa[i], pa[j]) * 0.32;
                        if (lineAlpha > 0.008) {
                            ctx.strokeStyle = 'rgba(242,242,242,' + lineAlpha.toFixed(3) + ')';
                            ctx.beginPath();
                            ctx.moveTo(px[i], py[i]);
                            ctx.lineTo(px[j], py[j]);
                            ctx.stroke();
                        }
                    }
                }
            }

            // Нити от курсора к ближайшим частицам
            if (mouse.active) {
                var linkDist = width < 700 ? 130 : 190;
                var linkDist2 = linkDist * linkDist;
                for (i = 0; i < count; i++) {
                    var cdx = px[i] - mouse.x;
                    var cdy = py[i] - mouse.y;
                    var cd2 = cdx * cdx + cdy * cdy;
                    if (cd2 < linkDist2 && cd2 > 0.01) {
                        var cd = Math.sqrt(cd2);
                        var ca = (1 - cd / linkDist) * 0.22;
                        ctx.strokeStyle = 'rgba(242,242,242,' + ca.toFixed(3) + ')';
                        ctx.beginPath();
                        ctx.moveTo(px[i], py[i]);
                        ctx.lineTo(mouse.x, mouse.y);
                        ctx.stroke();
                    }
                }
            }

            ctx.globalCompositeOperation = 'source-over';
            rafId = window.requestAnimationFrame(draw);
        }

        function start() {
            if (running || reduceMotion || document.hidden) return;
            running = true;
            lastTime = 0;
            if (!rafId) rafId = window.requestAnimationFrame(draw);
        }

        function stop() {
            running = false;
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
        }

        resize();
        start();

        var resizeTicking = false;
        window.addEventListener('resize', function () {
            if (resizeTicking) return;
            resizeTicking = true;
            window.requestAnimationFrame(function () {
                resizeTicking = false;
                resize();
            });
        }, { passive: true });

        window.addEventListener('pointermove', function (event) {
            if (event.pointerType === 'touch') return;
            mouse.x = event.clientX;
            mouse.y = event.clientY;
            mouse.active = true;
        }, { passive: true });

        var clearMouse = function () {
            mouse.active = false;
            mouse.x = -9999;
            mouse.y = -9999;
        };
        document.addEventListener('mouseleave', clearMouse);
        window.addEventListener('blur', clearMouse);

        document.addEventListener('visibilitychange', function () {
            if (document.hidden) stop();
            else start();
        });
    }

    // ==================== 4. 3D-ОТКЛИК КАРТОЧЕК ====================
    function initTilt() {
        if (reduceMotion || !finePointer) return;
        var cards = document.querySelectorAll('#benefits .glass-card, #benchmarks .glass-card, #tariffs .glass-card, #key-activation .glass-card');

        Array.prototype.forEach.call(cards, function (card) {
            card.classList.add('fx-tilt');

            card.addEventListener('pointermove', function (event) {
                if (event.pointerType === 'touch') return;
                var rect = card.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                var nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
                var ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
                card.style.setProperty('--fx-ry', ((nx - 0.5) * 7).toFixed(2) + 'deg');
                card.style.setProperty('--fx-rx', ((0.5 - ny) * 5.5).toFixed(2) + 'deg');
                card.style.setProperty('--fx-mx', (nx * 100).toFixed(1) + '%');
                card.style.setProperty('--fx-my', (ny * 100).toFixed(1) + '%');
            }, { passive: true });

            card.addEventListener('pointerleave', function () {
                card.style.setProperty('--fx-ry', '0deg');
                card.style.setProperty('--fx-rx', '0deg');
                card.style.setProperty('--fx-mx', '50%');
                card.style.setProperty('--fx-my', '50%');
            });
        });
    }

    // ==================== 5. ПОЯВЛЕНИЕ ДОПОЛНИТЕЛЬНЫХ БЛОКОВ ====================
    function initExtraReveal() {
        if (reduceMotion || !('IntersectionObserver' in window)) return;
        var selector = [
            'section .sim-slider-box',
            'section .tour-window',
            'section .discord-counter',
            'section .updates-sha',
            'section .sim-kpi',
            'section .sim-stat',
            'section .cat-card',
            'section .changelog-item'
        ].join(', ');
        var elements = Array.prototype.slice.call(document.querySelectorAll(selector));
        if (!elements.length) return;

        elements.forEach(function (el, index) {
            el.classList.add('fx-rise');
            el.style.setProperty('--fx-delay', (Math.min(index % 6, 5) * 55) + 'ms');
        });

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('fx-in');
                observer.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -5% 0px', threshold: 0.05 });

        docEl.classList.add('fx-motion');

        elements.forEach(function (el) {
            var rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.top < window.innerHeight && rect.bottom > 0) {
                el.classList.add('fx-in');
            } else {
                observer.observe(el);
            }
        });
    }

    // ==================== 6. СКОРОСТЬ БЕГУЩЕЙ СТРОКИ ====================
    function initMarquee() {
        if (reduceMotion) return;
        var track = document.querySelector('.fx-marquee-track');
        var group = document.querySelector('.fx-marquee-group');
        if (!track || !group) return;

        var adjust = function () {
            var width = group.getBoundingClientRect().width;
            if (width > 0) {
                // Постоянная скорость ~56 px/с независимо от ширины контента
                track.style.animationDuration = Math.max(18, width / 56).toFixed(2) + 's';
            }
        };

        adjust();
        window.addEventListener('resize', adjust);
        window.addEventListener('load', adjust);
        if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
            document.fonts.ready.then(adjust).catch(function () {});
        }
    }

    // ==================== ЗАПУСК ====================
    function initAll() {
        initHeaderState();
        try { initSpotlight(); } catch (error) { console.warn('FX spotlight:', error); }
        try { initParticles(); } catch (error) { console.warn('FX particles:', error); }
        try { initTilt(); } catch (error) { console.warn('FX tilt:', error); }
        try { initExtraReveal(); } catch (error) { console.warn('FX reveal:', error); }
        try { initMarquee(); } catch (error) { console.warn('FX marquee:', error); }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }
})();
