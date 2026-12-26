/* Dop OPTIMIZE — витрина Command Deck: переключение скриншотов и лайтбокс. */
(function (global) {
    'use strict';

    function initDeckShowcase() {
        var root = document.getElementById('deckShowcase');
        if (!root) return;
        var tabs = Array.prototype.slice.call(root.querySelectorAll('[data-deck-tab]'));
        var mainImage = document.getElementById('deckShowcaseImage');
        var mainButton = document.getElementById('deckShowcaseOpen');
        var caption = document.getElementById('deckShowcaseCaption');
        var counter = document.getElementById('deckShowcaseCounter');
        var windowTitle = document.getElementById('deckShowcaseWindowTitle');
        if (!tabs.length || !mainImage) return;

        var lightbox = document.getElementById('deckLightbox');
        var lightboxImage = document.getElementById('deckLightboxImage');
        var lightboxCaption = document.getElementById('deckLightboxCaption');
        var lightboxCounter = document.getElementById('deckLightboxCounter');
        var lightboxClose = document.getElementById('deckLightboxClose');
        var lightboxPrev = document.getElementById('deckLightboxPrev');
        var lightboxNext = document.getElementById('deckLightboxNext');
        var lightboxOpen = false;
        var activeIndex = 0;

        var hotspots = document.getElementById('deckHotspots');
        var hotspotButtons = hotspots
            ? Array.prototype.slice.call(hotspots.querySelectorAll('.deck-hotspot'))
            : [];

        function closeHotspots(except) {
            hotspotButtons.forEach(function (button) {
                if (button === except) return;
                button.classList.remove('is-open');
                button.setAttribute('aria-expanded', 'false');
            });
        }

        function syncHotspots() {
            if (!hotspots) return;
            var show = activeIndex === 0;
            hotspots.hidden = !show;
            if (!show) closeHotspots(null);
        }

        function pad(value) {
            return value < 10 ? '0' + value : String(value);
        }

        function slideAt(index) {
            var tab = tabs[index];
            return {
                src: tab.getAttribute('data-src') || '',
                title: tab.getAttribute('data-title') || '',
                caption: tab.getAttribute('data-caption') || '',
                alt: tab.getAttribute('data-alt') || tab.getAttribute('data-title') || '',
            };
        }

        function syncLightbox() {
            if (!lightbox) return;
            var slide = slideAt(activeIndex);
            if (lightboxImage) {
                lightboxImage.src = slide.src;
                lightboxImage.alt = slide.alt;
            }
            if (lightboxCaption) lightboxCaption.innerHTML = slide.caption;
            if (lightboxCounter) lightboxCounter.textContent = pad(activeIndex + 1) + ' / ' + pad(tabs.length);
        }

        function selectSlide(index, options) {
            var next = ((index % tabs.length) + tabs.length) % tabs.length;
            activeIndex = next;
            var slide = slideAt(next);
            tabs.forEach(function (tab, tabIndex) {
                var active = tabIndex === next;
                tab.classList.toggle('active', active);
                tab.setAttribute('aria-selected', active ? 'true' : 'false');
                tab.setAttribute('tabindex', active ? '0' : '-1');
            });
            mainImage.src = slide.src;
            mainImage.alt = slide.alt;
            if (mainButton) mainButton.setAttribute('aria-label', 'Открыть скриншот: ' + slide.title);
            if (caption) caption.innerHTML = slide.caption;
            if (counter) counter.textContent = pad(next + 1) + ' / ' + pad(tabs.length);
            if (windowTitle) windowTitle.textContent = 'Dop OPTIMIZE — ' + slide.title;
            syncHotspots();
            if (lightboxOpen) syncLightbox();
            if (options && options.preload) {
                [next + 1, next - 1].forEach(function (neighbor) {
                    var item = tabs[((neighbor % tabs.length) + tabs.length) % tabs.length];
                    var src = item && item.getAttribute('data-src');
                    if (src) new Image().src = src;
                });
            }
        }

        function openLightbox(index) {
            if (!lightbox) return;
            selectSlide(typeof index === 'number' ? index : activeIndex);
            closeHotspots(null);
            lightboxOpen = true;
            lightbox.hidden = false;
            document.body.style.overflow = 'hidden';
            syncLightbox();
            if (lightboxClose) lightboxClose.focus();
        }

        function closeLightbox() {
            if (!lightbox || !lightboxOpen) return;
            lightboxOpen = false;
            lightbox.hidden = true;
            document.body.style.overflow = '';
            if (mainButton) mainButton.focus();
        }

        function stepLightbox(delta) {
            if (!lightboxOpen) return;
            selectSlide(activeIndex + delta);
        }

        tabs.forEach(function (tab, index) {
            tab.addEventListener('click', function () {
                selectSlide(index, { preload: true });
            });
            tab.addEventListener('keydown', function (event) {
                if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft' && event.key !== 'Home' && event.key !== 'End') return;
                event.preventDefault();
                var target = index;
                if (event.key === 'ArrowRight') target = index + 1;
                if (event.key === 'ArrowLeft') target = index - 1;
                if (event.key === 'Home') target = 0;
                if (event.key === 'End') target = tabs.length - 1;
                target = ((target % tabs.length) + tabs.length) % tabs.length;
                selectSlide(target, { preload: true });
                tabs[target].focus();
            });
        });

        hotspotButtons.forEach(function (button) {
            button.addEventListener('click', function (event) {
                event.preventDefault();
                event.stopPropagation();
                var willOpen = !button.classList.contains('is-open');
                closeHotspots(button);
                button.classList.toggle('is-open', willOpen);
                button.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
            });
            button.addEventListener('keydown', function (event) {
                if (event.key !== 'Escape') return;
                event.stopPropagation();
                closeHotspots(null);
                button.blur();
            });
        });
        document.addEventListener('click', function (event) {
            if (!hotspotButtons.length) return;
            var target = event.target;
            if (target && target.closest && target.closest('.deck-hotspot')) return;
            closeHotspots(null);
        });

        if (mainButton) {
            mainButton.addEventListener('click', function () { openLightbox(activeIndex); });
        }
        if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
        if (lightboxPrev) lightboxPrev.addEventListener('click', function () { stepLightbox(-1); });
        if (lightboxNext) lightboxNext.addEventListener('click', function () { stepLightbox(1); });
        if (lightbox) {
            lightbox.addEventListener('click', function (event) {
                if (event.target === lightbox) closeLightbox();
            });
        }
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && hotspotButtons.length) {
                var focused = document.activeElement;
                closeHotspots(null);
                if (focused && focused.classList && focused.classList.contains('deck-hotspot')) focused.blur();
            }
            if (!lightboxOpen) return;
            if (event.key === 'Escape') { event.preventDefault(); closeLightbox(); }
            if (event.key === 'ArrowLeft') { event.preventDefault(); stepLightbox(-1); }
            if (event.key === 'ArrowRight') { event.preventDefault(); stepLightbox(1); }
        });

        selectSlide(0, { preload: true });
    }

    global.DopDeckShowcase = { initDeckShowcase: initDeckShowcase };

    if (typeof document === 'undefined') return;
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initDeckShowcase);
    } else {
        initDeckShowcase();
    }
})(typeof window !== 'undefined' ? window : globalThis);
