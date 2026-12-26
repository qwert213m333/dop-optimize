/* ============================================================================
   Dop OPTIMIZE — Motion v4.1 (performance edition)
   Лёгкие частицы на canvas (30 fps, DPR 1, без аллокаций в кадре), прожектор
   за курсором, 3D-отклик карточек, появление блоков, шапка, пауза вне экрана.
   ========================================================================== */
(function () {
    'use strict';

    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    var docEl = document.documentElement;
    var mq = function (query) {
        return typeof window.matchMedia === 'function' && window.matchMedia(query).matches;
    };
    var reduceMotion = mq('(prefers-reduced-motion: reduce)');
    var finePointer = mq('(hover: hover) and (pointer: fine)');
    var coarsePointer = mq('(pointer: coarse)');
    var nav = window.navigator || {};
    var lowPower = !!(
        (nav.connection && nav.connection.saveData) ||
        (typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 && nav.hardwareConcurrency <= 2) ||
        (typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 && nav.deviceMemory <= 2)
    );
    if (lowPower) docEl.classList.add('fx-lite');

    // ==================== 1. ШАПКА ПРИ ПРОКРУТКЕ ====================
    function initHeaderState() {
        var header = document.querySelector('header.site-header');
        if (!header) return;
        var ticking = false;
        var lastState = null;
        var update = function () {
            ticking = false;
            var next = window.scrollY > 14;
            if (next !== lastState) {
                lastState = next;
                header.classList.toggle('is-scrolled', next);
            }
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
        if (reduceMotion || lowPower || coarsePointer || !finePointer) return;
        var spot = document.getElementById('fxSpotlight');
        if (!spot) return;

        var targetX = 0;
        var targetY = 0;
        var currentX = 0;
        var currentY = 0;
        var rafId = 0;

        var step = function () {
            rafId = 0;
            currentX += (targetX - currentX) * 0.2;
            currentY += (targetY - currentY) * 0.2;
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

    // ==================== 3. ЧАСТИЦЫ НА CANVAS (ЛЁГКАЯ ВЕРСИЯ) ====================
    function initParticles() {
        if (reduceMotion || lowPower || coarsePointer) return;
        var canvas = document.getElementById('fxParticles');
        if (!canvas || !canvas.getContext) return;
        var ctx = canvas.getContext('2d');
        if (!ctx) return;

        var MAX_PARTS = 40;
        var FRAME_MS = 1000 / 30;
        var width = 0;
        var height = 0;
        var parts = [];
        var px = new Float32Array(MAX_PARTS);
        var py = new Float32Array(MAX_PARTS);
        var pa = new Float32Array(MAX_PARTS);
        var rafId = 0;
        var running = false;
        var lastTime = 0;
        var time = 0;
        var mouse = { x: -9999, y: -9999, active: false };

        function makeParticle(randomY) {
            var r = Math.random();
            return {
                x: Math.random() * width,
                y: randomY ? Math.random() * height : (Math.random() < 0.5 ? height + 16 + Math.random() * 40 : Math.random() * height),
                r: 0.6 + r * 1.5,
                vy: -(7 + Math.random() * 15),
                vx: (Math.random() - 0.5) * 8,
                base: 0.22 + Math.random() * 0.48,
                phase: Math.random() * Math.PI * 2,
                speed: 0.5 + Math.random() * 1.2,
                sway: 4 + Math.random() * 10,
                spark: Math.random() < 0.1
            };
        }

        function targetCount() {
            var count = Math.round((width * height) / 42000);
            return Math.max(16, Math.min(34, count));
        }

        function rebuild() {
            var target = Math.min(MAX_PARTS, targetCount());
            if (parts.length > target) parts.length = target;
            while (parts.length < target) parts.push(makeParticle(true));
        }

        function resize() {
            width = Math.max(1, window.innerWidth);
            height = Math.max(1, window.innerHeight);
            // DPR 1: частицы мягкие и полупрозрачные — ретина не нужна, экономим пиксели GPU
            canvas.width = width;
            canvas.height = height;
            canvas.style.width = width + 'px';
            canvas.style.height = height + 'px';
            rebuild();
        }

        function draw(now) {
            if (!running) { rafId = 0; return; }
            rafId = window.requestAnimationFrame(draw);
            if (!lastTime) lastTime = now;
            var elapsed = now - lastTime;
            if (elapsed < FRAME_MS) return;
            var dt = Math.min(0.06, Math.max(0.001, elapsed / 1000));
            lastTime = now;
            time += dt;

            ctx.clearRect(0, 0, width, height);

            var count = parts.length;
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
                    if (md2 < 17424 && md2 > 0.01) {
                        var md = Math.sqrt(md2);
                        var push = (1 - md / 132) * 24;
                        x += (mdx / md) * push;
                        y += (mdy / md) * push;
                    }
                }

                var twinkle = 0.74 + 0.26 * Math.sin(time * (0.8 + p.speed * 0.6) + p.phase * 1.7);
                var alpha = p.base * twinkle;
                px[i] = x;
                py[i] = y;
                pa[i] = alpha;

                if (p.spark) {
                    ctx.fillStyle = 'rgba(242,242,242,' + (alpha * 0.14).toFixed(3) + ')';
                    ctx.beginPath();
                    ctx.arc(x, y, p.r * 3.8, 0, 6.2832);
                    ctx.fill();
                }
                ctx.fillStyle = 'rgba(242,242,242,' + alpha.toFixed(3) + ')';
                ctx.beginPath();
                ctx.arc(x, y, p.r, 0, 6.2832);
                ctx.fill();
            }

            // Линии между близкими частицами
            var maxDist = 110;
            var maxDist2 = maxDist * maxDist;
            ctx.lineWidth = 0.7;
            for (i = 0; i < count; i++) {
                var xi = px[i];
                var yi = py[i];
                for (j = i + 1; j < count; j++) {
                    var dx = xi - px[j];
                    var dy = yi - py[j];
                    var d2 = dx * dx + dy * dy;
                    if (d2 < maxDist2 && d2 > 0.01) {
                        var lineAlpha = (1 - Math.sqrt(d2) / maxDist) * Math.min(pa[i], pa[j]) * 0.3;
                        if (lineAlpha > 0.012) {
                            ctx.strokeStyle = 'rgba(242,242,242,' + lineAlpha.toFixed(3) + ')';
                            ctx.beginPath();
                            ctx.moveTo(xi, yi);
                            ctx.lineTo(px[j], py[j]);
                            ctx.stroke();
                        }
                    }
                }
            }

            // Нити от курсора к ближайшим частицам
            if (mouse.active) {
                var linkDist = 170;
                var linkDist2 = linkDist * linkDist;
                for (i = 0; i < count; i++) {
                    var cdx = px[i] - mouse.x;
                    var cdy = py[i] - mouse.y;
                    var cd2 = cdx * cdx + cdy * cdy;
                    if (cd2 < linkDist2 && cd2 > 0.01) {
                        var ca = (1 - Math.sqrt(cd2) / linkDist) * 0.2;
                        if (ca > 0.012) {
                            ctx.strokeStyle = 'rgba(242,242,242,' + ca.toFixed(3) + ')';
                            ctx.beginPath();
                            ctx.moveTo(px[i], py[i]);
                            ctx.lineTo(mouse.x, mouse.y);
                            ctx.stroke();
                        }
                    }
                }
            }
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
        if (reduceMotion || lowPower || coarsePointer || !finePointer) return;
        var cards = document.querySelectorAll('#benefits .glass-card, #benchmarks .glass-card, #tariffs .glass-card, #key-activation .glass-card');

        Array.prototype.forEach.call(cards, function (card) {
            card.classList.add('fx-tilt');
            var rect = null;
            var rafId = 0;
            var nx = 0.5;
            var ny = 0.5;

            var apply = function () {
                rafId = 0;
                if (!rect || !rect.width || !rect.height) return;
                card.style.setProperty('--fx-ry', ((nx - 0.5) * 7).toFixed(2) + 'deg');
                card.style.setProperty('--fx-rx', ((0.5 - ny) * 5.5).toFixed(2) + 'deg');
            };

            card.addEventListener('pointerenter', function (event) {
                if (event.pointerType === 'touch') return;
                rect = card.getBoundingClientRect();
            });

            card.addEventListener('pointermove', function (event) {
                if (event.pointerType === 'touch') return;
                if (!rect) rect = card.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
                ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
                if (!rafId) rafId = window.requestAnimationFrame(apply);
            }, { passive: true });

            card.addEventListener('pointerleave', function () {
                rect = null;
                if (rafId) {
                    window.cancelAnimationFrame(rafId);
                    rafId = 0;
                }
                card.style.setProperty('--fx-ry', '0deg');
                card.style.setProperty('--fx-rx', '0deg');
            });
        });
    }

    // ==================== 4.1. SPOTLIGHT КАРТОЧЕК У КУРСОРА ====================
    function initCardSpotlight() {
        if (reduceMotion || lowPower || coarsePointer || !finePointer) return;
        var selector = '.glass-card, .cat-card, .popular-card';
        var active = null;
        var rafId = 0;
        var lastX = 0;
        var lastY = 0;

        var ensureSpot = function (card) {
            card.classList.add('fx-spot-card');
            var hasSpot = false;
            for (var node = card.firstElementChild; node; node = node.nextElementSibling) {
                if (node.classList && node.classList.contains('fx-spot')) {
                    hasSpot = true;
                    break;
                }
            }
            if (hasSpot) return;
            var spot = document.createElement('span');
            spot.className = 'fx-spot';
            spot.setAttribute('aria-hidden', 'true');
            card.appendChild(spot);
        };

        var updateSpot = function () {
            rafId = 0;
            if (!active) return;
            var rect = active.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            active.style.setProperty('--mouse-x', (lastX - rect.left).toFixed(1) + 'px');
            active.style.setProperty('--mouse-y', (lastY - rect.top).toFixed(1) + 'px');
        };

        var setActive = function (card) {
            if (card === active) return;
            if (active) active.classList.remove('is-spotting');
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
            active = card;
            if (!active) return;
            ensureSpot(active);
            active.classList.add('is-spotting');
        };

        document.addEventListener('pointermove', function (event) {
            if (event.pointerType === 'touch') return;
            var target = event.target;
            var card = target && target.closest ? target.closest(selector) : null;
            if (card && (!card.getClientRects || !card.getClientRects().length)) card = null;
            setActive(card);
            if (!active) return;
            lastX = event.clientX;
            lastY = event.clientY;
            if (!rafId) rafId = window.requestAnimationFrame(updateSpot);
        }, { passive: true });

        var clear = function () { setActive(null); };
        document.addEventListener('pointerout', function (event) {
            if (!event.relatedTarget) clear();
        });
        document.addEventListener('pointercancel', clear);
        window.addEventListener('blur', clear);
        document.documentElement.addEventListener('pointerleave', clear);
    }

    // ==================== 4.2. 3D-НАКЛОН ВИТРИНЫ COMMAND DECK ====================
    function initDeckTilt() {
        if (reduceMotion || lowPower || coarsePointer || !finePointer) return;
        var stage = document.getElementById('deckShowcase');
        if (!stage) return;
        stage.classList.add('deck-tilt-ready');
        var rect = null;
        var rafId = 0;
        var nx = 0.5;
        var ny = 0.5;

        var apply = function () {
            rafId = 0;
            if (!rect || !rect.width || !rect.height) return;
            stage.style.setProperty('--deck-ry', ((nx - 0.5) * 5.2).toFixed(2) + 'deg');
            stage.style.setProperty('--deck-rx', ((0.5 - ny) * 3.8).toFixed(2) + 'deg');
        };

        stage.addEventListener('pointerenter', function (event) {
            if (event.pointerType === 'touch') return;
            rect = stage.getBoundingClientRect();
        });

        stage.addEventListener('pointermove', function (event) {
            if (event.pointerType === 'touch') return;
            if (!rect) rect = stage.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            nx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
            ny = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
            if (!rafId) rafId = window.requestAnimationFrame(apply);
        }, { passive: true });

        stage.addEventListener('pointerleave', function () {
            rect = null;
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
            stage.style.setProperty('--deck-ry', '0deg');
            stage.style.setProperty('--deck-rx', '0deg');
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
            el.style.setProperty('--fx-delay', (Math.min(index % 6, 5) * 45) + 'ms');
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

    // ==================== 6. БЕГУЩАЯ СТРОКА ====================
    function initMarquee() {
        if (reduceMotion) return;
        var track = document.querySelector('.fx-marquee-track');
        var group = document.querySelector('.fx-marquee-group');
        if (!track || !group) return;
        var wrap = track.closest ? track.closest('.fx-marquee') : track.parentNode;

        var adjust = function () {
            var width = group.getBoundingClientRect().width;
            if (width > 0) {
                // Постоянная скорость ~56 px/с независимо от ширины контента
                track.style.animationDuration = Math.max(18, width / 56).toFixed(2) + 's';
            }
        };

        adjust();
        var resizeTicking = false;
        window.addEventListener('resize', function () {
            if (resizeTicking) return;
            resizeTicking = true;
            window.requestAnimationFrame(function () {
                resizeTicking = false;
                adjust();
            });
        }, { passive: true });
        window.addEventListener('load', adjust);
        if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
            document.fonts.ready.then(adjust).catch(function () {});
        }

        // Пауза, когда лента вне экрана или вкладка скрыта
        if (wrap && 'IntersectionObserver' in window) {
            var visible = true;
            var sync = function () {
                wrap.classList.toggle('is-paused', !visible || document.hidden);
            };
            new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    visible = entry.isIntersecting;
                    sync();
                });
            }, { threshold: 0 }).observe(wrap);
            document.addEventListener('visibilitychange', sync);
        }
    }

    // ==================== 7. ПАУЗА АНИМАЦИЙ HERO ВНЕ ЭКРАНА ====================
    function initHeroPause() {
        if (!('IntersectionObserver' in window)) return;
        var hero = document.getElementById('hero');
        if (!hero) return;
        new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                hero.classList.toggle('fx-paused', !entry.isIntersecting);
            });
        }, { threshold: 0 }).observe(hero);
    }

    // ==================== ЗАПУСК ====================
    function initAll() {
        initHeaderState();
        try { initSpotlight(); } catch (error) { console.warn('FX spotlight:', error); }
        try { initParticles(); } catch (error) { console.warn('FX particles:', error); }
        try { initTilt(); } catch (error) { console.warn('FX tilt:', error); }
        try { initCardSpotlight(); } catch (error) { console.warn('FX card spotlight:', error); }
        try { initDeckTilt(); } catch (error) { console.warn('FX deck tilt:', error); }
        try { initExtraReveal(); } catch (error) { console.warn('FX reveal:', error); }
        try { initMarquee(); } catch (error) { console.warn('FX marquee:', error); }
        try { initHeroPause(); } catch (error) { console.warn('FX hero pause:', error); }
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }
})();
