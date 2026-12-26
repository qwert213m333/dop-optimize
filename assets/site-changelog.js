/* Dop OPTIMIZE — страница «Что нового»: рендер таймлайна из site-data.js. */
(function (global) {
    'use strict';

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
            return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
        });
    }

    function parseDate(input) {
        if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
            var parts = input.split('-').map(Number);
            return new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12));
        }
        return new Date(input);
    }

    function formatDate(input) {
        var date = parseDate(input);
        if (isNaN(date.getTime())) return String(input || '');
        try {
            // Даты журнала всегда в UTC — одинаковы в любом часовом поясе
            return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
        } catch (error) {
            return date.toISOString().slice(0, 10);
        }
    }

    function formatDateShort(input) {
        var date = parseDate(input);
        if (isNaN(date.getTime())) return '';
        try {
            return date.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
        } catch (error) {
            return date.toISOString().slice(0, 10);
        }
    }

    function formatSize(bytes) {
        var value = Number(bytes);
        if (!isFinite(value) || value <= 0) return '—';
        return (value / 1048576).toFixed(2).replace('.', ',') + ' МБ';
    }

    function setText(id, text) {
        var node = document.getElementById(id);
        if (node) node.textContent = text;
    }

    function entryMarkup(entry, index) {
        var items = Array.isArray(entry.items) ? entry.items : [];
        var version = String(entry.version || '');
        var anchor = 'v' + version;
        return '<article class="up-entry' + (index === 0 ? ' is-latest' : '') + '" id="' + escapeHtml(anchor) + '">'
            + '<div class="up-entry-head">'
            + '<a class="up-version" href="#' + escapeHtml(anchor) + '">v' + escapeHtml(version) + '</a>'
            + (index === 0 ? '<span class="up-latest-tag">Последняя версия</span>' : '')
            + '<span class="up-date">' + escapeHtml(formatDate(entry.date)) + '</span>'
            + '</div>'
            + '<h2>' + escapeHtml(entry.title || 'Обновление') + '</h2>'
            + (items.length
                ? '<ul>' + items.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') + '</ul>'
                : '')
            + '</article>';
    }

    function renderChangelog(data) {
        var timeline = document.getElementById('upTimeline');
        if (!timeline) return;
        var payload = data || global.DOP_SITE_DATA;
        if (!payload || !Array.isArray(payload.changelog) || !payload.changelog.length) {
            timeline.innerHTML = '<div class="up-empty">История обновлений пока недоступна. Загляните на главную страницу или в Discord-сообщество.</div>';
            return;
        }
        var changelog = payload.changelog.slice();
        var release = payload.release || {};
        var latest = changelog[0];

        setText('upLatestVersion', 'v' + String(release.appVersion || latest.version || '—'));
        setText('upLatestDate', release.date ? formatDateShort(release.date) : formatDate(latest.date));
        setText('upLatestSize', formatSize(release.setupBytes));
        setText('upLatestTweaks', String(Number(release.tweaks) || 0));
        setText('upStatReleases', String(changelog.length));
        setText('upStatTweaks', String(Number(release.tweaks) || 0));
        setText('upStatActions', String(Number(release.actions) || 0));
        setText('upDownloadVersion', 'v' + String(release.appVersion || latest.version || ''));
        setText('upDownloadSha', release.setupSha256 || '—');

        timeline.innerHTML = changelog.map(entryMarkup).join('');
    }

    global.DopChangelog = { renderChangelog: renderChangelog };

    if (typeof document === 'undefined') return;
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () { renderChangelog(); });
    } else {
        renderChangelog();
    }
})(typeof window !== 'undefined' ? window : globalThis);
