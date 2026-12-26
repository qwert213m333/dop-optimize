/* Dop OPTIMIZE — интерактивные возможности сайта: симулятор буста, тур по приложению,
   каталог твиков, квиз «Сколько FPS ты теряешь?», Discord-счётчик, «Что нового» и parallax. */
(function (global) {
    'use strict';

    // ==================== ОБЩИЕ ДАННЫЕ И ФУНКЦИИ ====================
    var RESOLUTIONS = {
        '720p': { label: '1280×720', mult: 1.42 },
        '1080p': { label: '1920×1080 (Full HD)', mult: 1.0 },
        '1440p': { label: '2560×1440 (2K)', mult: 0.68 },
        '2160p': { label: '3840×2160 (4K)', mult: 0.40 },
    };

    var SIM_GAMES = [
        { id: 'cs2', label: 'Counter-Strike 2' },
        { id: 'rust', label: 'Rust' },
        { id: 'dota2', label: 'Dota 2' },
        { id: 'valorant', label: 'Valorant' },
    ];

    var SIM_DEFAULTS = {
        game: 'cs2',
        cpu: 'r5-5600',
        gpu: 'rtx-3060',
        ram: '16gb-dual-3200',
        res: '1080p',
        mix: 100,
    };

    var QUIZ_QUESTIONS = [
        {
            id: 'power-plan',
            title: 'Какая схема электропитания выбрана в Windows?',
            hint: 'Панель управления → Электропитание → Выбор схемы.',
            options: [
                { label: 'Сбалансированная', points: 22, loss: 'Сбалансированная схема парковит ядра и снижает частоты в простое', plan: 'Переключи схему на «Высокая производительность» или «Максимальная производительность»' },
                { label: 'Высокая производительность', points: 7, loss: 'Схема неплохая, но таймеры и PCIe-энергосбережение могут остаться стандартными', plan: 'Добавь максимальную производительность и отключи энергосбережение PCIe' },
                { label: 'Максимальная производительность', points: 0, loss: '', plan: '' },
                { label: 'Не знаю / не проверял', points: 14, loss: 'Неизвестная схема питания — частая скрытая потеря плавности', plan: 'Проверь активную схему питания и выбери максимальную производительность' },
            ],
        },
        {
            id: 'game-dvr',
            title: 'Что с Xbox Game Bar и записью Game DVR?',
            hint: 'Параметры → Игры → Xbox Game Bar / Захват.',
            options: [
                { label: 'Включены', points: 15, loss: 'Game DVR и оверлей Xbox пишут буфер и подъедают FPS в играх', plan: 'Отключи Game DVR и фоновую запись в параметрах игр Windows' },
                { label: 'Выключены', points: 0, loss: '', plan: '' },
                { label: 'Не знаю', points: 8, loss: 'Настройки Game DVR не проверены', plan: 'Проверь и отключи Game DVR / Xbox Game Bar' },
            ],
        },
        {
            id: 'startup',
            title: 'Сколько лишних программ висит в автозагрузке?',
            hint: 'Диспетчер задач (Ctrl+Shift+Esc) → Автозагрузка.',
            options: [
                { label: '10 и больше', points: 15, loss: 'Забитая автозагрузка создаёт лишние фоновые процессы и нагрузку на диск', plan: 'Почисти автозагрузку: оставь только драйверы, антивирус и нужные утилиты' },
                { label: '3–9 программ', points: 8, loss: 'В автозагрузке есть лишние фоновые приложения', plan: 'Отключи в автозагрузке мессенджеры, лаунчеры и «оптимизаторы»' },
                { label: '0–2 программы', points: 0, loss: '', plan: '' },
                { label: 'Не знаю', points: 7, loss: 'Автозагрузка не проверялась', plan: 'Открой автозагрузку и отключи всё лишнее' },
            ],
        },
        {
            id: 'hags',
            title: 'Включено ли аппаратное планирование GPU (HAGS)?',
            hint: 'Параметры → Система → Дисплей → Графика → Настройки графики.',
            options: [
                { label: 'Включено', points: 0, loss: '', plan: '' },
                { label: 'Выключено', points: 10, loss: 'Без HAGS видеокарта реже отдаёт кадры напрямую в очередь вывода', plan: 'Включи «Аппаратное планирование графики GPU» и перезагружись' },
                { label: 'Не знаю', points: 5, loss: 'Неизвестно, включено ли аппаратное планирование GPU', plan: 'Проверь переключатель «Аппаратное планирование графики GPU»' },
            ],
        },
        {
            id: 'monitor',
            title: 'Какая частота обновления реально выставлена в Windows?',
            hint: 'Параметры → Система → Дисплей → Дополнительные параметры дисплея.',
            options: [
                { label: '60 Гц', points: 16, loss: '60 Гц ограничивает плавность даже при высоком FPS', plan: 'Выстави в Windows максимальную частоту монитора (144/165/240 Гц)' },
                { label: '120–144 Гц', points: 6, loss: 'Частота выставлена не на максимум монитора', plan: 'Проверь максимальную частоту монитора в настройках дисплея' },
                { label: '165–240 Гц и выше', points: 0, loss: '', plan: '' },
                { label: 'Монитор 144+ Гц, но в Windows стоит 60 Гц', points: 16, loss: 'Монитор умеет больше, но Windows работает на 60 Гц', plan: 'Переключи частоту обновления в Windows на максимальную' },
                { label: 'Не знаю', points: 8, loss: 'Частота обновления дисплея не проверена', plan: 'Открой дополнительные параметры дисплея и проверь частоту' },
            ],
        },
        {
            id: 'drivers',
            title: 'Как давно и как обновлялись драйверы видеокарты?',
            hint: 'Драйвер NVIDIA / AMD и утилита видеокарты.',
            options: [
                { label: 'Старые или обновляю редко', points: 12, loss: 'Устаревший драйвер теряет оптимизации новых игр и исправления задержек', plan: 'Обнови драйвер видеокарты с чистой установкой' },
                { label: 'Обновляю поверх старых', points: 6, loss: 'Обновление поверх старых файлов иногда тянет мусор и конфликты', plan: 'При следующем обновлении выбери «Чистая установка» или DDU' },
                { label: 'Чистая установка / DDU', points: 0, loss: '', plan: '' },
                { label: 'Не знаю', points: 6, loss: 'Состояние драйвера видеокарты неизвестно', plan: 'Проверь версию драйвера и при необходимости переустанови чисто' },
            ],
        },
        {
            id: 'usb-pcie',
            title: 'Отключено ли энергосбережение USB и PCIe?',
            hint: 'Электропитание → Настройка схемы → Дополнительные параметры.',
            options: [
                { label: 'Включено / не отключено', points: 10, loss: 'Windows может усыплять USB-устройства и экономить на линии PCIe', plan: 'Отключи временное отключение USB-портов и PCI Express Link State Power Management' },
                { label: 'Отключено', points: 0, loss: '', plan: '' },
                { label: 'Не знаю', points: 5, loss: 'Настройки энергосбережения USB/PCIe не проверены', plan: 'Проверь USB selective suspend и PCIe Link State Power Management' },
            ],
        },
    ];

    var QUIZ_KEYS = ['А', 'Б', 'В', 'Г', 'Д'];

    var TOUR_RUST_CONFIG = [
        '# Dop OPTIMIZE — Rust (демо-пример)',
        '# Файлы создаются только если их ещё нет',
        'graphics.quality 1',
        'graphics.shadowmode 0',
        'graphics.shadowdistance 0',
        'graphics.antialiasing 0',
        'graphics.anisotropicfiltering 1',
        'client.censor.0.gorepref 1',
    ].join('\n');

    function escapeHtml(value) {
        return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
        });
    }

    function prefersReducedMotion() {
        return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function formatNumber(value) {
        try {
            return Number(value).toLocaleString('ru-RU');
        } catch (error) {
            return String(value);
        }
    }

    function formatRuDate(input) {
        var date;
        if (typeof input === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(input)) {
            var parts = input.split('-').map(Number);
            date = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2], 12));
        } else {
            date = new Date(input);
        }
        if (isNaN(date.getTime())) return String(input || '');
        try {
            // UTC фиксирует дату релиза одинаково для всех часовых поясов (19:02 UTC = 25 декабря)
            return date.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
        } catch (error) {
            return date.toISOString().slice(0, 10);
        }
    }

    function copyText(text, done) {
        var finish = function (ok) { if (typeof done === 'function') done(ok); };
        var legacy = function () {
            try {
                var ta = document.createElement('textarea');
                ta.value = text;
                ta.setAttribute('readonly', '');
                ta.style.position = 'fixed';
                ta.style.top = '-1000px';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                var ok = document.execCommand('copy');
                document.body.removeChild(ta);
                finish(Boolean(ok));
            } catch (error) {
                finish(false);
            }
        };
        if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(text).then(function () { finish(true); }, legacy);
        } else {
            legacy();
        }
    }

    function downloadCanvas(canvas, filename) {
        var save = function (url, revoke) {
            var a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            if (revoke) setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        };
        if (canvas.toBlob) {
            canvas.toBlob(function (blob) {
                if (!blob) { save(canvas.toDataURL('image/png'), false); return; }
                save(URL.createObjectURL(blob), true);
            }, 'image/png');
        } else {
            save(canvas.toDataURL('image/png'), false);
        }
    }

    // ==================== СИМУЛЯТОР БУСТА: МОДЕЛЬ ====================
    function simDb() {
        return {
            cpus: typeof CALC_CPUS !== 'undefined' ? CALC_CPUS : {},
            gpus: typeof CALC_GPUS !== 'undefined' ? CALC_GPUS : {},
            rams: typeof CALC_RAMS !== 'undefined' ? CALC_RAMS : {},
            games: typeof CALC_GAMES !== 'undefined' ? CALC_GAMES : {},
        };
    }

    function parseSimParams(search, valid) {
        var params;
        try {
            params = new URLSearchParams(search || '');
        } catch (error) {
            params = null;
        }
        var state = {
            game: SIM_DEFAULTS.game,
            cpu: SIM_DEFAULTS.cpu,
            gpu: SIM_DEFAULTS.gpu,
            ram: SIM_DEFAULTS.ram,
            res: SIM_DEFAULTS.res,
            mix: SIM_DEFAULTS.mix,
        };
        if (!params) return state;
        var lists = valid || {};
        var pick = function (name, list) {
            var value = params.get(name);
            if (!value || !Array.isArray(list) || list.indexOf(value) === -1) return null;
            return value;
        };
        var game = pick('game', lists.games);
        var cpu = pick('cpu', lists.cpus);
        var gpu = pick('gpu', lists.gpus);
        var ram = pick('ram', lists.rams);
        var res = pick('res', lists.resolutions);
        if (game) state.game = game;
        if (cpu) state.cpu = cpu;
        if (gpu) state.gpu = gpu;
        if (ram) state.ram = ram;
        if (res) state.res = res;
        var afterRaw = params.get('after');
        if (afterRaw !== null && afterRaw !== '') {
            var after = Number(afterRaw);
            if (isFinite(after)) state.mix = Math.max(0, Math.min(100, Math.round(after)));
        }
        return state;
    }

    function buildSimQuery(state) {
        return '?game=' + encodeURIComponent(state.game)
            + '&cpu=' + encodeURIComponent(state.cpu)
            + '&gpu=' + encodeURIComponent(state.gpu)
            + '&ram=' + encodeURIComponent(state.ram)
            + '&res=' + encodeURIComponent(state.res)
            + '&after=' + encodeURIComponent(Math.round(state.mix));
    }

    function computeSimulation(state, dbOverride) {
        var db = dbOverride || simDb();
        var cpus = db.cpus || {};
        var gpus = db.gpus || {};
        var rams = db.rams || {};
        var games = db.games || {};
        var cpu = cpus[state.cpu] || cpus['r5-5600'];
        var gpu = gpus[state.gpu] || gpus['rtx-3060'];
        var ram = rams[state.ram] || rams['16gb-dual-3200'];
        var game = games[state.game] || games.cs2;
        if (!cpu || !gpu || !ram || !game) return null;
        var res = RESOLUTIONS[state.res] || RESOLUTIONS['1080p'];
        var mix = Math.max(0, Math.min(1, Number(state.mix == null ? 100 : state.mix) / 100));
        var isLaptop = Boolean(cpu.laptop || gpu.laptop);

        var cpuFps = game.cpuLimit * (cpu.score / 100) * ram.cpu;
        var gpuFps = game.gpuRef * (gpu.score / 100) * res.mult;
        var stockAvg = Math.max(20, Math.round(Math.min(cpuFps, gpuFps) * ram.avg * 0.96));
        var stockLow = Math.max(10, Math.round(stockAvg * game.lowRatio * 0.88 * ram.low));

        // Та же детерминированная поправка +10–20%, что и в калькуляторе выше.
        var bonusSeed = Math.abs(Math.round(cpu.score * 31 + gpu.score * 17 + ram.avg * 100 * 11 + (isLaptop ? 7 : 0)));
        var bonusPct = 10 + (bonusSeed % 11);
        var bonusMult = 1 + bonusPct / 100;
        var boostAvg = Math.max(stockAvg, Math.round(stockAvg * (1 + game.cpuGain * (isLaptop ? 0.8 : 1)) * bonusMult));
        var boostLow = Math.max(stockLow, Math.round(stockLow * (1 + game.lowGain * (isLaptop ? 0.8 : 1)) * bonusMult));

        var currentAvg = Math.round(stockAvg + (boostAvg - stockAvg) * mix);
        var currentLow = Math.round(stockLow + (boostLow - stockLow) * mix);

        var stockLag = Math.round((4 + (1000 / stockAvg) * 1.2 + 1.3 * 1.1) * 10) / 10;
        var boostLag = Math.round((4 + (1000 / boostAvg) * 1.2 + 1.3 * 0.45) * 10) / 10;
        var currentLag = Math.round((stockLag + (boostLag - stockLag) * mix) * 10) / 10;

        var stockJitter = Math.round((3.2 + (1 - game.lowRatio) * 9.5) * 10) / 10;
        var boostJitter = Math.round((1.1 + (1 - game.lowRatio) * 2.2) * 10) / 10;
        var currentJitter = Math.round((stockJitter + (boostJitter - stockJitter) * mix) * 10) / 10;

        var gainPct = stockAvg > 0 ? Math.round((boostAvg / stockAvg - 1) * 100) : 0;
        var lowGainPct = stockLow > 0 ? Math.round((boostLow / stockLow - 1) * 100) : 0;

        return {
            gameId: state.game,
            gameTitle: game.title,
            cpuKey: state.cpu,
            gpuKey: state.gpu,
            ramKey: state.ram,
            resKey: state.res,
            cpuLabel: cpu.label,
            gpuLabel: gpu.label,
            ramLabel: ram.label,
            resLabel: res.label,
            mix: mix,
            stockAvg: stockAvg,
            stockLow: stockLow,
            boostAvg: boostAvg,
            boostLow: boostLow,
            currentAvg: currentAvg,
            currentLow: currentLow,
            stockLag: stockLag,
            boostLag: boostLag,
            currentLag: currentLag,
            stockJitter: stockJitter,
            boostJitter: boostJitter,
            currentJitter: currentJitter,
            bonusPct: bonusPct,
            gainPct: gainPct,
            lowGainPct: lowGainPct,
        };
    }

    // ==================== КВИЗ: МОДЕЛЬ ====================
    function scoreQuiz(answers) {
        var total = 0;
        var losses = [];
        var plan = [];
        var picked = Array.isArray(answers) ? answers : [];
        QUIZ_QUESTIONS.forEach(function (question, qIndex) {
            var optionIndex = picked[qIndex];
            var option = question.options[optionIndex];
            if (!option) return;
            total += option.points || 0;
            if (option.points > 0) {
                losses.push({
                    qIndex: qIndex,
                    title: question.title,
                    label: option.label,
                    points: option.points,
                    loss: option.loss || '',
                    plan: option.plan || '',
                });
            }
        });
        total = Math.max(0, Math.min(100, total));
        losses.sort(function (a, b) { return b.points - a.points; });
        var usedPlan = {};
        losses.forEach(function (item) {
            if (item.plan && !usedPlan[item.plan]) {
                usedPlan[item.plan] = true;
                plan.push({ title: item.plan, points: item.points });
            }
        });
        if (!plan.length) {
            plan.push({ title: 'Держи систему в тонусе: обновляй драйверы, не засоряй автозагрузку и следи за температурой.', points: 0 });
        }
        var lossPct = Math.round(total * 0.22);
        var level;
        if (total <= 12) {
            level = { key: 'great', title: 'Почти идеально', desc: 'Система настроена близко к максимуму. Осталось только поддерживать порядок.' };
        } else if (total <= 35) {
            level = { key: 'ok', title: 'Есть что подтянуть', desc: 'Основные настройки в порядке, но несколько скрытых потерь всё же есть.' };
        } else if (total <= 65) {
            level = { key: 'warn', title: 'Потери заметные', desc: 'Windows и настройки питания забирают часть плавности и FPS.' };
        } else {
            level = { key: 'bad', title: 'Ты теряешь много FPS', desc: 'Скрытые потери серьёзные — начни с плана ниже.' };
        }
        return {
            score: total,
            lossPct: lossPct,
            level: level,
            losses: losses,
            plan: plan,
        };
    }

    // ==================== КАТАЛОГ ТВИКОВ: МОДЕЛЬ ====================
    function filterTweaks(tweaks, filters) {
        var f = filters || {};
        var q = String(f.q || '').trim().toLowerCase();
        var category = f.category || 'all';
        var risk = f.risk || 'all';
        var list = Array.isArray(tweaks) ? tweaks : [];
        return list.filter(function (tweak) {
            if (category !== 'all' && tweak.category !== category) return false;
            if (risk !== 'all' && tweak.risk !== risk) return false;
            if (f.noAdmin && tweak.admin) return false;
            if (!q) return true;
            var haystack = [tweak.title, tweak.desc, tweak.why, tweak.id, tweak.category].join(' ').toLowerCase();
            return haystack.indexOf(q) !== -1;
        });
    }

    // ==================== СИМУЛЯТОР БУСТА: DOM И ГРАФИК ====================
    function hashString(text) {
        var hash = 2166136261;
        for (var i = 0; i < text.length; i++) {
            hash ^= text.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return hash >>> 0;
    }

    function mulberry32(seed) {
        var value = seed >>> 0;
        return function () {
            value = (value + 0x6D2B79F5) >>> 0;
            var t = value;
            t = Math.imul(t ^ (t >>> 15), t | 1);
            t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
            return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
    }

    function buildFrametimeSeries(result) {
        var count = 110;
        var seed = hashString([result.gameId, result.cpuKey, result.gpuKey, result.ramKey, result.resKey].join('|'));
        var rand = mulberry32(seed);
        var spikes = {};
        var spikeIndex = 3 + Math.floor(rand() * 5);
        while (spikeIndex < count - 2) {
            spikes[spikeIndex] = 1;
            spikeIndex += 11 + Math.floor(rand() * 9);
        }
        var stockBase = 1000 / result.stockAvg;
        var boostBase = 1000 / result.boostAvg;
        var phase = (seed % 100) / 16;
        var stock = [];
        var boost = [];
        for (var i = 0; i < count; i++) {
            var noise = Math.sin(i * 0.62 + phase) * 0.05 + (rand() - 0.5) * 0.11;
            var spikeFactor = spikes[i] ? (1.0 + (0.9 + rand() * 1.7)) : 1;
            stock.push(Math.max(0.35, stockBase * (1 + noise + (spikeFactor - 1) * 0.92)));
            var boostNoise = Math.sin(i * 0.55 + phase + 1.2) * 0.028 + (rand() - 0.5) * 0.045;
            var boostBump = spikes[i] && rand() > 0.55 ? 0.16 + rand() * 0.12 : 0;
            boost.push(Math.max(0.25, boostBase * (1 + boostNoise + boostBump)));
        }
        var maxMs = 0;
        for (var j = 0; j < count; j++) maxMs = Math.max(maxMs, stock[j], boost[j]);
        return { stock: stock, boost: boost, maxMs: maxMs * 1.08, count: count };
    }

    function initBoostSimulator() {
        var section = document.getElementById('boost-simulator');
        if (!section) return;
        // Калькулятор и симулятор делят одни и те же поля железа, игры и разрешения.
        var calcCpu = document.getElementById('calcCpu');
        var calcGpu = document.getElementById('calcGpu');
        var calcRam = document.getElementById('calcRam');
        var calcRes = document.getElementById('calcRes');
        var gameSel = document.getElementById('calcGame');
        var sharedSelects = Boolean(calcCpu && calcGpu && calcRam && calcRes);
        var cpuSel = calcCpu || document.getElementById('simCpu');
        var gpuSel = calcGpu || document.getElementById('simGpu');
        var ramSel = calcRam || document.getElementById('simRam');
        var resSel = calcRes || document.getElementById('simRes');
        var slider = document.getElementById('simMixSlider');
        var canvas = document.getElementById('simFrametimeCanvas');
        if (!cpuSel || !gpuSel || !ramSel || !resSel || !slider || !canvas) return;

        var db = simDb();
        var reduceMotion = prefersReducedMotion();
        var ctx = canvas.getContext ? canvas.getContext('2d') : null;

        var fillSelect = function (select, map, selected) {
            select.innerHTML = '';
            Object.keys(map).forEach(function (key) {
                var option = document.createElement('option');
                option.value = key;
                option.textContent = map[key].label || key;
                select.appendChild(option);
            });
            if (selected && map[selected]) select.value = selected;
        };
        if (!sharedSelects) {
            fillSelect(cpuSel, db.cpus, SIM_DEFAULTS.cpu);
            fillSelect(gpuSel, db.gpus, SIM_DEFAULTS.gpu);
            fillSelect(ramSel, db.rams, SIM_DEFAULTS.ram);
            resSel.innerHTML = '';
            Object.keys(RESOLUTIONS).forEach(function (key) {
                var option = document.createElement('option');
                option.value = key;
                option.textContent = RESOLUTIONS[key].label;
                resSel.appendChild(option);
            });
            resSel.value = SIM_DEFAULTS.res;
        }

        var valid = {
            games: Object.keys(db.games),
            cpus: Object.keys(db.cpus),
            gpus: Object.keys(db.gpus),
            rams: Object.keys(db.rams),
            resolutions: Object.keys(RESOLUTIONS),
        };
        var parsed = parseSimParams(window.location.search, valid);
        if (!db.games[parsed.game]) parsed.game = SIM_DEFAULTS.game;
        if (!db.cpus[parsed.cpu]) parsed.cpu = SIM_DEFAULTS.cpu;
        if (!db.gpus[parsed.gpu]) parsed.gpu = SIM_DEFAULTS.gpu;
        if (!db.rams[parsed.ram]) parsed.ram = SIM_DEFAULTS.ram;
        if (!RESOLUTIONS[parsed.res]) parsed.res = SIM_DEFAULTS.res;

        var state = {
            game: parsed.game,
            cpu: parsed.cpu,
            gpu: parsed.gpu,
            ram: parsed.ram,
            res: parsed.res,
            mix: parsed.mix,
        };
        cpuSel.value = state.cpu;
        gpuSel.value = state.gpu;
        ramSel.value = state.ram;
        resSel.value = state.res;
        if (gameSel && db.games[state.game]) gameSel.value = state.game;
        slider.value = String(state.mix);

        // Если поля общие с калькулятором, синхронизируем его цифры с параметрами из URL.
        // Слушатель dop-calc-change подключается ниже, поэтому этот вызов его не запустит.
        if (sharedSelects && typeof global.recalculatePcBoost === 'function') {
            try { global.recalculatePcBoost(); } catch (error) { /* калькулятор не критичен для симулятора */ }
        }

        var result = null;
        var series = null;
        var rafId = 0;
        var sectionVisible = true;

        var gameTabs = Array.prototype.slice.call(section.querySelectorAll('[data-sim-game]'));
        var syncGameTabs = function () {
            gameTabs.forEach(function (tab) {
                var active = tab.getAttribute('data-sim-game') === state.game;
                tab.classList.toggle('active', active);
                tab.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
        };
        syncGameTabs();

        var writeUrl = function () {
            try {
                var url = window.location.pathname + buildSimQuery(state) + (window.location.hash || '');
                window.history.replaceState(null, '', url);
            } catch (error) { /* file:// или ограниченный history — не критично */ }
        };

        var mixPercentEl = document.getElementById('simMixPercent');
        var mixButtons = Array.prototype.slice.call(section.querySelectorAll('[data-sim-mix]'));
        var syncMixUi = function () {
            var pct = Math.max(0, Math.min(100, Math.round(state.mix)));
            if (slider.value !== String(pct)) slider.value = String(pct);
            slider.style.setProperty('--sim-fill', pct + '%');
            var label = pct >= 100 ? 'После 100%' : (pct <= 0 ? 'Сток 0%' : 'После ' + pct + '%');
            slider.setAttribute('aria-valuetext', pct + '% буста — ' + label);
            if (mixPercentEl) mixPercentEl.textContent = pct + '%';
            mixButtons.forEach(function (btn) {
                var active = Number(btn.getAttribute('data-sim-mix')) === pct;
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
            return label;
        };

        var updateTexts = function () {
            var set = function (id, text) {
                var el = document.getElementById(id);
                if (el) el.textContent = text;
            };
            var pct = result.stockAvg > 0 ? Math.round((result.currentAvg / result.stockAvg - 1) * 100) : 0;
            var lowPct = result.stockLow > 0 ? Math.round((result.currentLow / result.stockLow - 1) * 100) : 0;
            var diff = result.currentAvg - result.stockAvg;
            var lowDiff = result.currentLow - result.stockLow;
            set('simCurrentFps', result.currentAvg + ' FPS');
            set('simCurrentLow', result.currentLow + ' FPS');
            set('simGainFps', (diff > 0 ? '+' : '') + diff + ' FPS (' + (pct > 0 ? '+' : '') + pct + '%)');
            set('simLowGain', (lowDiff > 0 ? '+' : '') + lowDiff + ' FPS (' + (lowPct > 0 ? '+' : '') + lowPct + '%)');
            set('simJitter', '≈ ' + result.currentJitter.toFixed(1) + ' мс');
            set('simLag', '≈ ' + result.currentLag.toFixed(1) + ' мс');
            set('simStockFps', result.stockAvg + ' FPS');
            set('simBoostFps', result.boostAvg + ' FPS');
            set('simBonus', '+' + result.bonusPct + '%');
            set('simGameStat', result.gameTitle);
            var currentPct = Math.round(result.mix * 100);
            set('simMixLabel', syncMixUi());
            var subtitle = document.getElementById('simGraphSubtitle');
            if (subtitle) {
                if (result.mix <= 0.001) subtitle.textContent = 'Сток: пики и микрофризы';
                else if (result.mix >= 0.999) subtitle.textContent = 'Dop OPTIMIZE: ровная линия и стабильный 1% Low';
                else subtitle.textContent = 'Переход: ' + currentPct + '% пути к бусту';
            }
            canvas.setAttribute('aria-label', 'График времени кадра: сток ' + result.stockAvg + ' FPS, после ' + result.boostAvg + ' FPS, сейчас ' + result.currentAvg + ' FPS');
        };

        // Статичная часть графика кэшируется в offscreen-canvas: каждый кадр
        // перерисовываются только «игла» и пульс пика, а не сетка, текст и линии.
        var baseCanvas = document.createElement('canvas');
        var baseCtx = baseCanvas.getContext ? baseCanvas.getContext('2d') : null;
        var baseReady = false;
        var currentLine = null;
        var maxIdx = 0;
        var lastW = 0;
        var lastH = 0;
        var lastDpr = 0;

        var invalidateBase = function () { baseReady = false; };

        var drawGraph = function (time) {
            if (!ctx || !series || !result || !baseCtx) return;
            var rect = canvas.getBoundingClientRect();
            if (rect.width < 10 || rect.height < 10) return;
            var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            var pixelW = Math.max(1, Math.round(rect.width * dpr));
            var pixelH = Math.max(1, Math.round(rect.height * dpr));
            var w = rect.width;
            var h = rect.height;
            if (lastW !== w || lastH !== h || lastDpr !== dpr) {
                lastW = w;
                lastH = h;
                lastDpr = dpr;
                canvas.width = pixelW;
                canvas.height = pixelH;
                baseReady = false;
            }

            var padL = 16;
            var padR = 16;
            var padT = 26;
            var padB = 26;
            var plotW = Math.max(10, w - padL - padR);
            var plotH = Math.max(10, h - padT - padB);
            var count = series.count;
            var mix = result.mix;
            var maxMs = series.maxMs;
            var xOf = function (index) { return padL + plotW * (index / (count - 1)); };
            var yOf = function (ms) { return padT + plotH * (1 - Math.min(1, Math.max(0, ms / maxMs))); };

            if (!baseReady) {
                baseCanvas.width = pixelW;
                baseCanvas.height = pixelH;
                var b = baseCtx;
                b.setTransform(dpr, 0, 0, dpr, 0, 0);
                b.clearRect(0, 0, w, h);

                // Сетка
                b.lineWidth = 1;
                b.strokeStyle = 'rgba(232,232,232,0.07)';
                for (var g = 1; g <= 4; g++) {
                    var gy = padT + (plotH * g) / 5;
                    b.beginPath();
                    b.moveTo(padL, gy);
                    b.lineTo(w - padR, gy);
                    b.stroke();
                }
                for (var v = 1; v <= 7; v++) {
                    var gx = padL + (plotW * v) / 8;
                    b.beginPath();
                    b.moveTo(gx, padT);
                    b.lineTo(gx, padT + plotH);
                    b.stroke();
                }

                // График «До» — приглушённый серый
                b.beginPath();
                for (var i = 0; i < count; i++) {
                    var sx = xOf(i);
                    var sy = yOf(series.stock[i]);
                    if (i === 0) b.moveTo(sx, sy); else b.lineTo(sx, sy);
                }
                b.strokeStyle = 'rgba(150,150,150,0.42)';
                b.lineWidth = 1.4;
                b.lineJoin = 'round';
                b.stroke();

                // Текущая линия (смесь стока и буста по ползунку)
                currentLine = new Array(count);
                maxIdx = 0;
                var maxValue = 0;
                for (var k = 0; k < count; k++) {
                    var value = series.stock[k] * (1 - mix) + series.boost[k] * mix;
                    currentLine[k] = value;
                    if (value > maxValue) { maxValue = value; maxIdx = k; }
                }
                b.beginPath();
                b.moveTo(xOf(0), yOf(currentLine[0]));
                for (var j = 1; j < count; j++) b.lineTo(xOf(j), yOf(currentLine[j]));
                b.lineTo(xOf(count - 1), padT + plotH);
                b.lineTo(xOf(0), padT + plotH);
                b.closePath();
                var fill = b.createLinearGradient(0, padT, 0, padT + plotH);
                fill.addColorStop(0, 'rgba(242,242,242,0.24)');
                fill.addColorStop(1, 'rgba(242,242,242,0)');
                b.fillStyle = fill;
                b.fill();

                b.beginPath();
                b.moveTo(xOf(0), yOf(currentLine[0]));
                for (var m = 1; m < count; m++) b.lineTo(xOf(m), yOf(currentLine[m]));
                b.lineJoin = 'round';
                b.lineCap = 'round';
                // Свечение двумя обводками вместо медленного shadowBlur
                b.strokeStyle = 'rgba(242,242,242,0.16)';
                b.lineWidth = 6;
                b.stroke();
                b.strokeStyle = '#f2f2f2';
                b.lineWidth = 2.3;
                b.stroke();

                // Линия 1% Low
                var lowMs = 1000 / result.currentLow;
                var lowY = yOf(lowMs);
                b.setLineDash([5, 5]);
                b.beginPath();
                b.moveTo(padL, lowY);
                b.lineTo(w - padR, lowY);
                b.strokeStyle = 'rgba(242,242,242,0.38)';
                b.lineWidth = 1;
                b.stroke();
                b.setLineDash([]);

                // Подписи на графике
                b.font = '10px "JetBrains Mono", Consolas, monospace';
                b.fillStyle = 'rgba(175,175,175,0.8)';
                b.textBaseline = 'middle';
                b.fillText('1% Low: ' + result.currentLow + ' FPS', padL + 6, Math.max(padT + 8, lowY - 8));
                b.fillStyle = 'rgba(130,130,130,0.75)';
                b.fillText('время кадра, мс', padL, 13);
                b.textAlign = 'right';
                b.fillText(maxMs.toFixed(1) + ' мс', w - padR, 13);
                b.textAlign = 'left';
                b.fillText('0 мс', padL, h - 11);
                b.textAlign = 'right';
                b.fillText('время →', w - padR, h - 11);
                b.textAlign = 'left';

                baseReady = true;
            }

            // Быстрый блит статичного слоя
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            ctx.clearRect(0, 0, pixelW, pixelH);
            ctx.drawImage(baseCanvas, 0, 0);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // Анимированная «игла» сканирования и пульс на самом высоком пике
            if (!reduceMotion && typeof time === 'number' && currentLine) {
                var progress = (time % 4600) / 4600;
                var idx = Math.min(count - 1, Math.max(0, progress * (count - 1)));
                var left = Math.floor(idx);
                var right = Math.min(count - 1, left + 1);
                var frac = idx - left;
                var needleMs = currentLine[left] * (1 - frac) + currentLine[right] * frac;
                var nx = padL + plotW * progress;
                var ny = yOf(needleMs);
                ctx.strokeStyle = 'rgba(242,242,242,0.2)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(nx, padT);
                ctx.lineTo(nx, padT + plotH);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(nx, ny, 6, 0, Math.PI * 2);
                ctx.fillStyle = 'rgba(242,242,242,0.2)';
                ctx.fill();
                ctx.beginPath();
                ctx.arc(nx, ny, 3.6, 0, Math.PI * 2);
                ctx.fillStyle = '#f2f2f2';
                ctx.fill();

                // Пульс на пике
                var pulse = (Math.sin(time / 260) + 1) / 2;
                var px = xOf(maxIdx);
                var py = yOf(currentLine[maxIdx]);
                ctx.beginPath();
                ctx.arc(px, py, 4 + pulse * 7, 0, Math.PI * 2);
                ctx.strokeStyle = 'rgba(242,242,242,' + (0.35 - pulse * 0.25).toFixed(3) + ')';
                ctx.lineWidth = 1.2;
                ctx.stroke();
            }
        };

        var lastFrame = 0;
        var tick = function (time) {
            // Ограничиваем анимацию графика 30 fps — этого достаточно для иглы и пульса
            if (!lastFrame || time - lastFrame >= 30) {
                lastFrame = time;
                drawGraph(time);
            }
            if (!reduceMotion && sectionVisible) {
                rafId = window.requestAnimationFrame(tick);
            } else {
                rafId = 0;
            }
        };

        var startAnimation = function () {
            if (reduceMotion) { drawGraph(0); return; }
            if (!sectionVisible || rafId) return;
            rafId = window.requestAnimationFrame(tick);
        };

        var stopAnimation = function () {
            if (rafId) {
                window.cancelAnimationFrame(rafId);
                rafId = 0;
            }
        };

        var refresh = function (updateUrl) {
            result = computeSimulation(state, db);
            if (!result) return;
            series = buildFrametimeSeries(result);
            updateTexts();
            lastFrame = 0;
            invalidateBase();
            if (reduceMotion) drawGraph(0); else startAnimation();
            if (updateUrl) writeUrl();
        };

        // События
        gameTabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                var game = tab.getAttribute('data-sim-game');
                if (!db.games[game] || state.game === game) return;
                state.game = game;
                if (gameSel) gameSel.value = game;
                syncGameTabs();
                refresh(true);
            });
        });

        // Общие поля калькулятора: изменения приходят событием dop-calc-change
        // (его отправляет recalculatePcBoost после пересчёта, в том числе из пресетов).
        var syncFromInputs = function () {
            var changed = false;
            if (cpuSel.value && cpuSel.value !== state.cpu) { state.cpu = cpuSel.value; changed = true; }
            if (gpuSel.value && gpuSel.value !== state.gpu) { state.gpu = gpuSel.value; changed = true; }
            if (ramSel.value && ramSel.value !== state.ram) { state.ram = ramSel.value; changed = true; }
            if (resSel.value && resSel.value !== state.res) { state.res = resSel.value; changed = true; }
            if (gameSel && gameSel.value && gameSel.value !== state.game && db.games[gameSel.value]) {
                state.game = gameSel.value;
                changed = true;
            }
            if (changed) refresh(true);
        };
        if (sharedSelects) {
            document.addEventListener('dop-calc-change', syncFromInputs);
        } else {
            cpuSel.addEventListener('change', syncFromInputs);
            gpuSel.addEventListener('change', syncFromInputs);
            ramSel.addEventListener('change', syncFromInputs);
            resSel.addEventListener('change', syncFromInputs);
            if (gameSel) gameSel.addEventListener('change', syncFromInputs);
        }
        slider.addEventListener('input', function () {
            state.mix = Math.max(0, Math.min(100, Number(slider.value) || 0));
            refresh(true);
        });
        slider.addEventListener('change', function () {
            state.mix = Math.max(0, Math.min(100, Number(slider.value) || 0));
            refresh(true);
        });
        mixButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                state.mix = Math.max(0, Math.min(100, Number(btn.getAttribute('data-sim-mix')) || 0));
                refresh(true);
            });
        });

        // Копирование конфига
        var copyBtn = document.getElementById('simCopyConfig');
        var copyBtnText = document.getElementById('simCopyConfigText');
        if (copyBtn) {
            copyBtn.addEventListener('click', function () {
                if (!result) return;
                var link = window.location.origin && window.location.origin !== 'null'
                    ? window.location.origin + window.location.pathname + buildSimQuery(state)
                    : buildSimQuery(state);
                var lines = [
                    'Dop OPTIMIZE — симулятор буста',
                    'Игра: ' + result.gameTitle + ' · Разрешение: ' + result.resLabel,
                    'ПК: ' + result.cpuLabel + ' / ' + result.gpuLabel + ' / ' + result.ramLabel,
                    'До: ' + result.stockAvg + ' FPS (1% Low ' + result.stockLow + ' FPS)',
                    'После: ' + result.boostAvg + ' FPS (+' + result.gainPct + '%), 1% Low ' + result.boostLow + ' FPS (+' + result.lowGainPct + '%)',
                    'Сейчас на ползунке: ' + result.currentAvg + ' FPS (1% Low ' + result.currentLow + ' FPS)',
                    'Поправка конфигурации: +' + result.bonusPct + '%',
                    'Ссылка: ' + link,
                    'Оценка по модели сайта, не замер.',
                ];
                copyText(lines.join('\n'), function (ok) {
                    if (!copyBtnText) return;
                    copyBtnText.textContent = ok ? 'Скопировано!' : 'Не удалось скопировать';
                    setTimeout(function () { copyBtnText.textContent = 'Скопировать конфиг'; }, 2200);
                });
            });
        }

        // Скачивание PNG-карточки
        var downloadBtn = document.getElementById('simDownloadPng');
        if (downloadBtn) {
            downloadBtn.addEventListener('click', function () {
                if (!result || !series) return;
                var card = drawSimShareCard(result, series);
                downloadCanvas(card, 'dop-opti-sim-' + result.gameId + '-' + result.resKey + '.png');
            });
        }

        // Анимация только пока секция видна
        if ('IntersectionObserver' in window) {
            var observer = new IntersectionObserver(function (entries) {
                entries.forEach(function (entry) {
                    sectionVisible = entry.isIntersecting;
                    if (sectionVisible) startAnimation(); else stopAnimation();
                });
            }, { threshold: 0.05 });
            observer.observe(section);
        }
        window.addEventListener('resize', function () {
            invalidateBase();
            if (reduceMotion) drawGraph(0);
        });
        if (document.fonts && document.fonts.ready && typeof document.fonts.ready.then === 'function') {
            document.fonts.ready.then(function () {
                invalidateBase();
                if (reduceMotion) drawGraph(0);
            }).catch(function () {});
        }

        refresh(false);
    }

    function fillRoundRect(ctx, x, y, w, h, r) {
        var radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    function drawDarkCardBackground(ctx, width, height) {
        ctx.fillStyle = '#050505';
        ctx.fillRect(0, 0, width, height);
        var glow = ctx.createRadialGradient(width * 0.82, height * 0.12, 20, width * 0.82, height * 0.12, width * 0.6);
        glow.addColorStop(0, 'rgba(242,242,242,0.13)');
        glow.addColorStop(1, 'rgba(242,242,242,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = 'rgba(232,232,232,0.055)';
        ctx.lineWidth = 1;
        for (var x = 0; x <= width; x += 44) {
            ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
        }
        for (var y = 0; y <= height; y += 44) {
            ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(232,232,232,0.22)';
        ctx.lineWidth = 2;
        fillRoundRect(ctx, 24, 24, width - 48, height - 48, 26);
        ctx.stroke();
    }

    function fitText(ctx, text, maxWidth) {
        var value = String(text);
        if (ctx.measureText(value).width <= maxWidth) return value;
        while (value.length > 3 && ctx.measureText(value + '…').width > maxWidth) value = value.slice(0, -1);
        return value + '…';
    }

    function drawSimShareCard(result, series) {
        var canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 630;
        var ctx = canvas.getContext('2d');
        drawDarkCardBackground(ctx, 1200, 630);

        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#f2f2f2';
        ctx.font = '800 22px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('DOP OPTIMIZE', 64, 84);
        ctx.fillStyle = '#8f8f8f';
        ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'right';
        ctx.fillText('СИМУЛЯТОР БУСТА', 1136, 84);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 48px "Segoe UI", Arial, sans-serif';
        ctx.fillText(fitText(ctx, result.gameTitle + ' · ' + result.resKey.toUpperCase(), 660), 64, 152);

        ctx.fillStyle = '#b5b5b5';
        ctx.font = '500 18px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(fitText(ctx, result.cpuLabel, 660), 64, 196);
        ctx.fillText(fitText(ctx, result.gpuLabel + ' / ' + result.ramLabel, 660), 64, 226);

        // Метрики
        ctx.fillStyle = '#8a8a8a';
        ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('ДО', 64, 296);
        ctx.fillStyle = '#a3a3a3';
        ctx.font = '800 56px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(result.stockAvg + ' FPS', 64, 356);
        ctx.fillStyle = '#666666';
        ctx.font = '700 36px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('→', 352, 350);
        ctx.fillStyle = '#d4d4d4';
        ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('ПОСЛЕ', 420, 296);
        ctx.fillStyle = '#ffffff';
        ctx.font = '800 68px "JetBrains Mono", Consolas, monospace';
        ctx.fillText(result.boostAvg + ' FPS', 420, 362);

        // Плашка прироста
        var pillText = '+' + result.gainPct + '%';
        ctx.font = '800 22px "JetBrains Mono", Consolas, monospace';
        var pillW = ctx.measureText(pillText).width + 32;
        fillRoundRect(ctx, 420 + ctx.measureText(result.boostAvg + ' FPS').width + 24, 318, pillW, 40, 20);
        ctx.fillStyle = '#f2f2f2';
        ctx.fill();
        ctx.fillStyle = '#0a0a0a';
        ctx.fillText(pillText, 420 + ctx.measureText(result.boostAvg + ' FPS').width + 40, 346);

        ctx.fillStyle = '#d4d4d4';
        ctx.font = '600 19px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('1% Low: ' + result.stockLow + ' → ' + result.boostLow + ' FPS (+' + result.lowGainPct + '%)', 64, 420);
        ctx.fillText('Задержка вывода: ' + result.stockLag.toFixed(1) + ' → ' + result.boostLag.toFixed(1) + ' мс', 64, 452);
        ctx.fillStyle = '#8a8a8a';
        ctx.font = '500 15px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('Поправка конфигурации: +' + result.bonusPct + '%', 64, 486);

        // Мини-график
        if (series) {
            var gx = 760;
            var gy = 124;
            var gw = 376;
            var gh = 184;
            fillRoundRect(ctx, gx, gy, gw, gh, 18);
            ctx.fillStyle = 'rgba(5,5,5,0.72)';
            ctx.fill();
            ctx.strokeStyle = 'rgba(232,232,232,0.18)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            var count = series.count;
            var maxMs = series.maxMs;
            var plotL = gx + 14;
            var plotR = gx + gw - 14;
            var plotT = gy + 16;
            var plotB = gy + gh - 16;
            var plotW = plotR - plotL;
            var plotH = plotB - plotT;
            var px = function (i) { return plotL + (plotW * i) / (count - 1); };
            var py = function (ms) { return plotT + plotH * (1 - Math.min(1, Math.max(0, ms / maxMs))); };
            ctx.beginPath();
            for (var i = 0; i < count; i++) {
                if (i === 0) ctx.moveTo(px(i), py(series.stock[i])); else ctx.lineTo(px(i), py(series.stock[i]));
            }
            ctx.strokeStyle = 'rgba(150,150,150,0.5)';
            ctx.lineWidth = 1.5;
            ctx.stroke();
            ctx.beginPath();
            for (var j = 0; j < count; j++) {
                if (j === 0) ctx.moveTo(px(j), py(series.boost[j])); else ctx.lineTo(px(j), py(series.boost[j]));
            }
            ctx.strokeStyle = '#f2f2f2';
            ctx.lineWidth = 2.4;
            ctx.stroke();
            ctx.fillStyle = '#8a8a8a';
            ctx.font = '600 13px "JetBrains Mono", Consolas, monospace';
            ctx.fillText('фреймтайм: до / после', gx + 14, gy + gh + 24);
        }

        // Футер
        ctx.fillStyle = '#7a7a7a';
        ctx.font = '500 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('Оценка по модели сайта, не замер.', 64, 582);
        ctx.textAlign = 'right';
        ctx.fillText('qwert213m333.github.io/dop-optimize', 1136, 582);
        ctx.textAlign = 'left';
        return canvas;
    }

    // ==================== ТУР ПО ПРИЛОЖЕНИЮ ====================
    function initAppTour() {
        var windowEl = document.getElementById('tourWindow');
        if (!windowEl) return;
        var reduceMotion = prefersReducedMotion();
        var tabs = Array.prototype.slice.call(windowEl.querySelectorAll('[data-tour-tab]'));
        var panels = Array.prototype.slice.call(windowEl.querySelectorAll('[data-tour-panel]'));

        tabs.forEach(function (tab) {
            tab.addEventListener('click', function () {
                var name = tab.getAttribute('data-tour-tab');
                tabs.forEach(function (item) {
                    var active = item === tab;
                    item.classList.toggle('active', active);
                    item.setAttribute('aria-selected', active ? 'true' : 'false');
                });
                panels.forEach(function (panel) {
                    panel.classList.toggle('hidden', panel.getAttribute('data-tour-panel') !== name);
                });
            });
        });

        var runSequence = function (lines, logEl, barEl, button, finalLabel) {
            if (!logEl) return;
            if (button) button.disabled = true;
            logEl.innerHTML = '';
            if (barEl) barEl.style.width = '0%';
            var original = button ? button.getAttribute('data-label') || button.textContent : '';
            if (button) button.setAttribute('data-label', original);
            var finish = function () {
                if (button) {
                    button.disabled = false;
                    button.textContent = finalLabel || 'Запустить ещё раз';
                }
            };
            if (reduceMotion) {
                lines.forEach(function (line) {
                    var div = document.createElement('div');
                    div.textContent = line.text;
                    if (line.ok) div.className = 'ok';
                    logEl.appendChild(div);
                });
                if (barEl) barEl.style.width = '100%';
                finish();
                return;
            }
            var index = 0;
            var next = function () {
                if (index >= lines.length) { finish(); return; }
                var line = lines[index];
                var div = document.createElement('div');
                div.textContent = line.text;
                if (line.ok) div.className = 'ok';
                logEl.appendChild(div);
                index += 1;
                if (barEl) barEl.style.width = Math.round((index / lines.length) * 100) + '%';
                setTimeout(next, 520);
            };
            next();
        };

        var boostBtn = document.getElementById('tourBoostRun');
        if (boostBtn) {
            boostBtn.addEventListener('click', function () {
                runSequence([
                    { text: '1/5  Создаю снимок реестра и служб…' },
                    { text: '2/5  Применяю профиль Maximum…' },
                    { text: '3/5  Запускаю удержание таймера 0,500 мс…' },
                    { text: '4/5  Отключаю парковку ядер (Core Parking)…' },
                    { text: '5/5  Аудит системы завершён.', ok: true },
                    { text: 'Демо: реальные изменения на ПК не вносятся.', ok: true },
                ], document.getElementById('tourBoostLog'), document.getElementById('tourBoostBar'), boostBtn, 'Запустить ещё раз');
            });
        }

        var rustBtn = document.getElementById('tourRustCopy');
        if (rustBtn) {
            rustBtn.addEventListener('click', function () {
                var status = document.getElementById('tourRustStatus');
                copyText(TOUR_RUST_CONFIG, function (ok) {
                    if (status) status.textContent = ok ? 'Пример конфига скопирован.' : 'Не удалось скопировать — выделите текст вручную.';
                    if (ok) {
                        var label = rustBtn.textContent;
                        rustBtn.textContent = 'Скопировано!';
                        setTimeout(function () { rustBtn.textContent = label; }, 2000);
                    }
                });
            });
        }

        var revertBtn = document.getElementById('tourRevertRun');
        if (revertBtn) {
            revertBtn.addEventListener('click', function () {
                runSequence([
                    { text: '1/4  Проверяю снимок реестра и служб…' },
                    { text: '2/4  Возвращаю схему питания и парковку ядер…' },
                    { text: '3/4  Восстанавливаю параметры из бэкапа…' },
                    { text: '4/4  Готово: система возвращена в исходное состояние.', ok: true },
                    { text: 'Демо: реальные изменения на ПК не вносятся.', ok: true },
                ], document.getElementById('tourRevertLog'), document.getElementById('tourRevertBar'), revertBtn, 'Показать откат ещё раз');
            });
        }
    }

    // ==================== КАТАЛОГ ТВИКОВ ====================
    function initTweakCatalog() {
        var listEl = document.getElementById('tweakList');
        if (!listEl) return;
        var data = global.DOP_SITE_DATA;
        var tweaks = data && Array.isArray(data.tweaks) ? data.tweaks : [];
        if (!tweaks.length) {
            // Данные каталога подключаются из site-data.js: если их нет, ждём не дольше 3.5 с
            // и показываем статичную заглушку вместо вечной «Загрузки…».
            var countEl0 = document.getElementById('tweakCount');
            var statsEl0 = document.getElementById('catalogStats');
            var fallbackShown = false;
            var showCatalogFallback = function () {
                if (fallbackShown) return;
                fallbackShown = true;
                // Статичная заглушка вместо вечной «Загрузки…».
                var fallbackHtml = '<div class="text-sm text-gray-400">Каталог 246 твиков сейчас недоступен: данные не загрузились. Обновите страницу или откройте <a href="changelog.html" class="text-neonGreen underline">страницу обновлений</a>.</div>';
                if (listEl.children.length) {
                    // В HTML уже лежат 8 популярных твиков — не затираем их, только поясняем статус.
                    if (countEl0) countEl0.textContent = 'Показаны 8 популярных твиков из 246 · полный каталог временно недоступен';
                    return;
                }
                if (countEl0) countEl0.textContent = 'Каталог временно недоступен';
                if (statsEl0) statsEl0.innerHTML = '';
                listEl.innerHTML = fallbackHtml;
            };
            var waitStarted = Date.now();
            var waitForCatalogData = function () {
                if (fallbackShown) return;
                var delayed = global.DOP_SITE_DATA;
                if (delayed && Array.isArray(delayed.tweaks) && delayed.tweaks.length) {
                    clearTimeout(catalogFallbackTimer);
                    initTweakCatalog();
                    return;
                }
                if (Date.now() - waitStarted >= 3500) { showCatalogFallback(); return; }
                setTimeout(waitForCatalogData, 100);
            };
            var catalogFallbackTimer = setTimeout(showCatalogFallback, 3500);
            waitForCatalogData();
            return;
        }

        var CATEGORY_LABELS = { privacy: 'Приватность', performance: 'Производительность', interface: 'Интерфейс' };
        var catLabels = { all: 'Все', privacy: 'Приватность', performance: 'Производительность', interface: 'Интерфейс' };
        var state = { q: '', category: 'all', risk: 'all', noAdmin: false, limit: 24 };

        var searchEl = document.getElementById('tweakSearch');
        var countEl = document.getElementById('tweakCount');
        var loadMoreEl = document.getElementById('tweakLoadMore');
        var emptyEl = document.getElementById('tweakEmpty');
        var resetEl = document.getElementById('tweakReset');
        var noAdminEl = document.getElementById('tweakNoAdmin');
        var categoryGroup = document.getElementById('tweakCategory');
        var riskGroup = document.getElementById('tweakRisk');
        var statsEl = document.getElementById('catalogStats');

        if (statsEl && data.stats) {
            var s = data.stats;
            var chips = [
                ['Всего', s.total],
                ['Приватность', s.byCategory.privacy],
                ['Производительность', s.byCategory.performance],
                ['Интерфейс', s.byCategory.interface],
                ['Безопасные', s.byRisk.safe],
                ['Умеренный риск', s.byRisk.moderate],
            ];
            statsEl.innerHTML = chips.map(function (chip) {
                return '<span class="cat-stat-chip">' + escapeHtml(chip[0]) + ': <b>' + escapeHtml(chip[1]) + '</b></span>';
            }).join('');
        }

        var setActiveChip = function (group, attr, value) {
            if (!group) return;
            Array.prototype.slice.call(group.querySelectorAll('[data-' + attr + ']')).forEach(function (chip) {
                chip.classList.toggle('active', chip.getAttribute('data-' + attr) === value);
            });
        };

        var render = function () {
            var filtered = filterTweaks(tweaks, state);
            var visible = filtered.slice(0, state.limit);
            listEl.innerHTML = visible.map(function (tweak) {
                var badges = [
                    '<span class="cat-badge">' + escapeHtml(CATEGORY_LABELS[tweak.category] || tweak.category) + '</span>',
                    '<span class="cat-badge risk-' + escapeHtml(tweak.risk) + '">' + (tweak.risk === 'moderate' ? 'умеренный риск' : 'безопасный') + '</span>',
                ];
                if (tweak.admin) badges.push('<span class="cat-badge admin">нужны права администратора</span>');
                else badges.push('<span class="cat-badge">без прав администратора</span>');
                return '<article class="cat-card">'
                    + '<div><h3 class="cat-card-title">' + escapeHtml(tweak.title) + '</h3>'
                    + '<div class="cat-badges">' + badges.join('') + '</div></div>'
                    + '<p class="cat-desc">' + escapeHtml(tweak.desc) + '</p>'
                    + (tweak.why ? '<p class="cat-why"><b>Зачем:</b> ' + escapeHtml(tweak.why) + '</p>' : '')
                    + '<div class="cat-id">' + escapeHtml(tweak.id) + '</div>'
                    + '</article>';
            }).join('');
            if (countEl) {
                var hasFilter = Boolean(state.q || state.category !== 'all' || state.risk !== 'all' || state.noAdmin);
                countEl.textContent = 'Показано ' + visible.length + ' из ' + filtered.length
                    + (hasFilter ? ' (всего в каталоге ' + tweaks.length + ')' : ' твиков');
            }
            if (loadMoreEl) loadMoreEl.classList.toggle('hidden', visible.length >= filtered.length);
            if (emptyEl) emptyEl.classList.toggle('hidden', filtered.length > 0);
        };

        if (searchEl) {
            searchEl.addEventListener('input', function () {
                state.q = searchEl.value || '';
                state.limit = 24;
                render();
            });
        }
        if (categoryGroup) {
            categoryGroup.addEventListener('click', function (event) {
                var chip = event.target.closest ? event.target.closest('[data-cat]') : null;
                if (!chip) return;
                state.category = chip.getAttribute('data-cat');
                state.limit = 24;
                setActiveChip(categoryGroup, 'cat', state.category);
                render();
            });
        }
        if (riskGroup) {
            riskGroup.addEventListener('click', function (event) {
                var chip = event.target.closest ? event.target.closest('[data-risk]') : null;
                if (!chip) return;
                state.risk = chip.getAttribute('data-risk');
                state.limit = 24;
                setActiveChip(riskGroup, 'risk', state.risk);
                render();
            });
        }
        if (noAdminEl) {
            noAdminEl.addEventListener('change', function () {
                state.noAdmin = Boolean(noAdminEl.checked);
                state.limit = 24;
                render();
            });
        }
        if (resetEl) {
            resetEl.addEventListener('click', function () {
                state = { q: '', category: 'all', risk: 'all', noAdmin: false, limit: 24 };
                if (searchEl) searchEl.value = '';
                if (noAdminEl) noAdminEl.checked = false;
                setActiveChip(categoryGroup, 'cat', 'all');
                setActiveChip(riskGroup, 'risk', 'all');
                render();
            });
        }
        if (loadMoreEl) {
            loadMoreEl.addEventListener('click', function () {
                state.limit += 24;
                render();
            });
        }
        render();
    }

    // ==================== КВИЗ ====================
    function initFpsQuiz() {
        var root = document.getElementById('fpsQuiz');
        if (!root) return;
        var reduceMotion = prefersReducedMotion();
        var state = { step: 0, answers: new Array(QUIZ_QUESTIONS.length).fill(null), result: null, status: '' };

        var progressHtml = function (percent) {
            return '<div class="quiz-progress"><div style="width:' + percent + '%"></div></div>';
        };

        var renderQuestion = function () {
            var q = QUIZ_QUESTIONS[state.step];
            var selected = state.answers[state.step];
            var percent = Math.round((state.step / QUIZ_QUESTIONS.length) * 100);
            var optionsHtml = q.options.map(function (option, index) {
                var active = selected === index;
                return '<button type="button" class="quiz-option' + (active ? ' selected' : '') + '" data-quiz-option="' + index + '" aria-pressed="' + (active ? 'true' : 'false') + '">'
                    + '<span class="quiz-option-key">' + QUIZ_KEYS[index] + '</span>'
                    + '<span>' + escapeHtml(option.label) + '</span>'
                    + '</button>';
            }).join('');
            root.innerHTML = progressHtml(percent)
                + '<div class="quiz-kicker">Вопрос ' + (state.step + 1) + ' из ' + QUIZ_QUESTIONS.length + '</div>'
                + '<h3 class="quiz-question">' + escapeHtml(q.title) + '</h3>'
                + '<p class="quiz-hint">' + escapeHtml(q.hint) + '</p>'
                + '<div class="quiz-options" role="group" aria-label="Варианты ответа">' + optionsHtml + '</div>'
                + '<div class="quiz-actions">'
                + '<button type="button" class="quiz-btn" id="quizBack"' + (state.step === 0 ? ' disabled' : '') + '>← Назад</button>'
                + '<button type="button" class="quiz-btn primary" id="quizNext"' + (selected === null ? ' disabled' : '') + '>'
                + (state.step === QUIZ_QUESTIONS.length - 1 ? 'Показать результат' : 'Далее →') + '</button>'
                + '</div>';
        };

        var renderResult = function () {
            var result = state.result;
            var lossesHtml = result.losses.length
                ? result.losses.map(function (item) {
                    return '<div class="quiz-loss-item"><div>' + escapeHtml(item.label) + '<small>' + escapeHtml(item.loss) + '</small></div>'
                        + '<span class="quiz-loss-points">+' + item.points + '</span></div>';
                }).join('')
                : '<div class="quiz-loss-item"><div>Скрытых потерь не найдено — отличная работа!<small>Проверяй настройки после крупных обновлений Windows и драйверов.</small></div><span class="quiz-loss-points">0</span></div>';
            var planHtml = result.plan.map(function (item, index) {
                return '<div class="quiz-plan-item"><span class="quiz-plan-num">' + (index + 1) + '</span><span>' + escapeHtml(item.title) + '</span></div>';
            }).join('');
            root.innerHTML = progressHtml(100)
                + '<div class="quiz-result-top">'
                + '<div><div class="quiz-kicker">Индекс скрытых потерь</div>'
                + '<div class="quiz-score-big" id="quizScoreBig">' + result.score + '<small>/100</small></div></div>'
                + '<div style="text-align:right"><div class="quiz-kicker">Потенциальная потеря</div>'
                + '<div class="font-mono font-extrabold text-2xl text-neonGreen">до −' + result.lossPct + '% FPS</div></div>'
                + '</div>'
                + '<div class="quiz-gauge"><div style="width:' + result.score + '%"></div></div>'
                + '<h3 class="text-xl sm:text-2xl font-black text-white mb-1">' + escapeHtml(result.level.title) + '</h3>'
                + '<p class="text-sm text-gray-400 mb-6">' + escapeHtml(result.level.desc) + '</p>'
                + '<div class="quiz-section-title">Скрытые потери</div>'
                + '<div class="quiz-list">' + lossesHtml + '</div>'
                + '<div class="quiz-section-title">Персональный план</div>'
                + '<div class="quiz-list">' + planHtml + '</div>'
                + '<div class="quiz-actions">'
                + '<button type="button" class="quiz-btn" id="quizRetry">Пройти заново</button>'
                + '<div class="flex flex-wrap gap-2">'
                + '<button type="button" class="quiz-btn" id="quizDownload">Скачать картинку</button>'
                + '<button type="button" class="quiz-btn primary" id="quizShare">Поделиться</button>'
                + '</div></div>'
                + '<div class="quiz-status" id="quizStatus" aria-live="polite"></div>';
        };

        var show = function () {
            if (state.result) renderResult(); else renderQuestion();
        };

        root.addEventListener('click', function (event) {
            var target = event.target;
            var optionBtn = target.closest ? target.closest('[data-quiz-option]') : null;
            if (optionBtn) {
                var index = Number(optionBtn.getAttribute('data-quiz-option'));
                state.answers[state.step] = index;
                Array.prototype.slice.call(root.querySelectorAll('[data-quiz-option]')).forEach(function (btn) {
                    var active = btn === optionBtn;
                    btn.classList.toggle('selected', active);
                    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
                var nextBtn = document.getElementById('quizNext');
                if (nextBtn) nextBtn.disabled = false;
                return;
            }
            if (target.closest && target.closest('#quizNext')) {
                if (state.answers[state.step] === null) return;
                if (state.step < QUIZ_QUESTIONS.length - 1) {
                    state.step += 1;
                    show();
                } else {
                    state.result = scoreQuiz(state.answers);
                    show();
                }
                return;
            }
            if (target.closest && target.closest('#quizBack')) {
                if (state.step > 0) {
                    state.step -= 1;
                    show();
                }
                return;
            }
            if (target.closest && target.closest('#quizRetry')) {
                state.step = 0;
                state.answers = new Array(QUIZ_QUESTIONS.length).fill(null);
                state.result = null;
                show();
                return;
            }
            if (target.closest && target.closest('#quizDownload')) {
                if (!state.result) return;
                var card = drawQuizCard(state.result);
                downloadCanvas(card, 'dop-opti-fps-test-' + state.result.score + '.png');
                return;
            }
            if (target.closest && target.closest('#quizShare')) {
                if (!state.result) return;
                var statusEl = document.getElementById('quizStatus');
                var baseUrl = (window.location.origin && window.location.origin !== 'null')
                    ? window.location.origin + window.location.pathname
                    : 'https://qwert213m333.github.io/dop-optimize/';
                var shareUrl = baseUrl + '#fps-quiz';
                var topLosses = state.result.losses.slice(0, 3).map(function (item) { return item.label; }).join(', ');
                var text = 'Dop OPTIMIZE — тест «Сколько FPS ты теряешь?»: индекс потерь ' + state.result.score + '/100 (до −'
                    + state.result.lossPct + '% FPS). Главные потери: ' + (topLosses || 'не найдены') + '. Пройди тест: ' + shareUrl;
                if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
                    navigator.share({ title: 'Сколько FPS ты теряешь? — Dop OPTIMIZE', text: text, url: shareUrl })
                        .then(function () { if (statusEl) statusEl.textContent = 'Отправлено.'; })
                        .catch(function () {
                            copyText(text, function (ok) {
                                if (statusEl) statusEl.textContent = ok ? 'Результат скопирован в буфер обмена.' : 'Не удалось поделиться — скопируйте ссылку вручную: ' + shareUrl;
                            });
                        });
                } else {
                    copyText(text, function (ok) {
                        if (statusEl) statusEl.textContent = ok ? 'Результат скопирован в буфер обмена.' : 'Не удалось скопировать — ссылка: ' + shareUrl;
                    });
                }
            }
        });

        show();
    }

    function drawQuizCard(result) {
        var canvas = document.createElement('canvas');
        canvas.width = 1200;
        canvas.height = 630;
        var ctx = canvas.getContext('2d');
        drawDarkCardBackground(ctx, 1200, 630);

        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#f2f2f2';
        ctx.font = '800 22px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('DOP OPTIMIZE', 64, 84);
        ctx.fillStyle = '#8f8f8f';
        ctx.font = '600 15px "JetBrains Mono", Consolas, monospace';
        ctx.textAlign = 'right';
        ctx.fillText('ТЕСТ: СКОЛЬКО FPS ТЫ ТЕРЯЕШЬ?', 1136, 84);
        ctx.textAlign = 'left';

        ctx.fillStyle = '#ffffff';
        ctx.font = '800 62px "Segoe UI", Arial, sans-serif';
        ctx.fillText(result.score + '/100', 64, 188);
        ctx.fillStyle = '#f2f2f2';
        ctx.font = '800 34px "Segoe UI", Arial, sans-serif';
        ctx.fillText(fitText(ctx, result.level.title, 560), 330, 164);
        ctx.fillStyle = '#b5b5b5';
        ctx.font = '600 17px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('Потенциальная потеря: до −' + result.lossPct + '% FPS', 330, 200);

        // Шкала
        var gaugeX = 64;
        var gaugeY = 232;
        var gaugeW = 1072;
        fillRoundRect(ctx, gaugeX, gaugeY, gaugeW, 14, 7);
        ctx.fillStyle = '#1a1a1a';
        ctx.fill();
        if (result.score > 0) {
            fillRoundRect(ctx, gaugeX, gaugeY, Math.max(14, gaugeW * result.score / 100), 14, 7);
            ctx.fillStyle = '#f2f2f2';
            ctx.fill();
        }

        // Скрытые потери
        ctx.fillStyle = '#a3a3a3';
        ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('СКРЫТЫЕ ПОТЕРИ', 64, 292);
        ctx.fillStyle = '#d4d4d4';
        ctx.font = '600 20px "Segoe UI", Arial, sans-serif';
        if (!result.losses.length) {
            ctx.fillText('Скрытых потерь не найдено — система настроена отлично.', 64, 330);
        } else {
            result.losses.slice(0, 4).forEach(function (item, index) {
                ctx.fillStyle = '#ffffff';
                ctx.font = '700 18px "JetBrains Mono", Consolas, monospace';
                ctx.fillText('+' + item.points, 64, 330 + index * 38);
                ctx.fillStyle = '#d4d4d4';
                ctx.font = '500 20px "Segoe UI", Arial, sans-serif';
                ctx.fillText(fitText(ctx, item.label + ' — ' + item.loss, 700), 126, 330 + index * 38);
            });
        }

        // План
        ctx.strokeStyle = 'rgba(232,232,232,0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(860, 270);
        ctx.lineTo(860, 540);
        ctx.stroke();
        ctx.fillStyle = '#a3a3a3';
        ctx.font = '700 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('ПЕРСОНАЛЬНЫЙ ПЛАН', 892, 292);
        ctx.fillStyle = '#d4d4d4';
        ctx.font = '500 18px "Segoe UI", Arial, sans-serif';
        var planY = 332;
        result.plan.slice(0, 4).forEach(function (item, index) {
            var text = (index + 1) + '. ' + item.title;
            var words = text.split(' ');
            var line = '';
            words.forEach(function (word) {
                var test = line ? line + ' ' + word : word;
                if (ctx.measureText(test).width > 270 && line) {
                    ctx.fillText(line, 892, planY);
                    planY += 24;
                    line = word;
                } else {
                    line = test;
                }
            });
            if (line) ctx.fillText(line, 892, planY);
            planY += 38;
        });

        ctx.fillStyle = '#7a7a7a';
        ctx.font = '500 14px "JetBrains Mono", Consolas, monospace';
        ctx.fillText('Оценка по ответам, не замер. Пройди тест на сайте.', 64, 582);
        ctx.textAlign = 'right';
        ctx.fillText('qwert213m333.github.io/dop-optimize', 1136, 582);
        ctx.textAlign = 'left';
        return canvas;
    }

    // ==================== DISCORD-СЧЁТЧИК ====================
    function initDiscordCounter() {
        var box = document.getElementById('discordCounter');
        var textEl = document.getElementById('discordCounterText');
        var noteEl = document.getElementById('discordCounterNote');
        if (!box || !textEl) return;
        var endpoint = 'https://discord.com/api/v10/invites/jJXSXeSyY?with_counts=true&with_expiration=true';
        var cacheKey = 'dop_discord_invite_v1';
        var ttl = 5 * 60 * 1000;

        var apply = function (payload, fromCache) {
            if (!payload || typeof payload.memberCount !== 'number') return false;
            box.setAttribute('data-state', 'live');
            var title = payload.guildName ? 'DOP OPTIMIZE' : 'Discord';
            textEl.innerHTML = '<strong>' + escapeHtml(formatNumber(payload.memberCount)) + '</strong> участников'
                + ' · <strong>' + escapeHtml(formatNumber(payload.onlineCount || 0)) + '</strong> онлайн';
            box.setAttribute('aria-label', 'Discord ' + title + ': ' + payload.memberCount + ' участников, ' + (payload.onlineCount || 0) + ' онлайн');
            if (noteEl) {
                noteEl.textContent = fromCache
                    ? 'Данные Discord из кэша браузера (обновляются раз в 5 минут).'
                    : 'Актуальные данные сообщества на момент загрузки страницы.';
            }
            return true;
        };

        var fallback = function () {
            box.setAttribute('data-state', 'fallback');
            textEl.textContent = 'Сообщество Dop OPTIMIZE в Discord';
            box.setAttribute('aria-label', 'Сообщество Dop OPTIMIZE в Discord');
            if (noteEl) noteEl.textContent = 'Живой счётчик сейчас недоступен — загляни в сообщество по кнопке ниже.';
        };

        try {
            var cached = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
            if (cached && cached.ts && Date.now() - cached.ts < ttl && apply(cached.data, true)) return;
        } catch (error) { /* кэш недоступен */ }

        if (typeof fetch !== 'function') { fallback(); return; }
        var controller = typeof AbortController === 'function' ? new AbortController() : null;
        var settled = false;
        var timeoutMs = 3500;
        var timer = setTimeout(function () {
            if (settled) return;
            settled = true;
            if (controller) controller.abort();
            fallback();
        }, timeoutMs);
        var options = { headers: { Accept: 'application/json' } };
        if (controller) options.signal = controller.signal;
        fetch(endpoint, options)
            .then(function (response) {
                if (!response.ok) throw new Error('HTTP ' + response.status);
                return response.json();
            })
            .then(function (payload) {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                var data = {
                    memberCount: Number(payload.approximate_member_count),
                    onlineCount: Number(payload.approximate_presence_count),
                    guildName: payload.guild && payload.guild.name ? payload.guild.name : '',
                };
                if (!apply(data, false)) { fallback(); return; }
                try { sessionStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: data })); } catch (error) { /* ignore */ }
            })
            .catch(function () {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                fallback();
            });
    }

    // ==================== «ЧТО НОВОГО» ====================
    function initWhatsNew() {
        var listEl = document.getElementById('whatsNewList');
        if (!listEl) return;
        var data = global.DOP_SITE_DATA;
        if (!data || !data.release) {
            var fallbackShown = false;
            var showWhatsNewFallback = function () {
                if (fallbackShown) return;
                fallbackShown = true;
                listEl.innerHTML = '<div class="text-sm text-gray-400">Список обновлений временно недоступен. Актуальную версию и историю изменений смотрите на <a href="changelog.html" class="text-neonGreen underline">странице «Что нового»</a>.</div>';
            };
            var waitStarted = Date.now();
            var waitForWhatsNew = function () {
                if (fallbackShown) return;
                var delayed = global.DOP_SITE_DATA;
                if (delayed && delayed.release) {
                    clearTimeout(whatsNewFallbackTimer);
                    initWhatsNew();
                    return;
                }
                if (Date.now() - waitStarted >= 3500) { showWhatsNewFallback(); return; }
                setTimeout(waitForWhatsNew, 100);
            };
            var whatsNewFallbackTimer = setTimeout(showWhatsNewFallback, 3500);
            waitForWhatsNew();
            return;
        }
        var release = data.release;
        var setText = function (id, text) {
            var el = document.getElementById(id);
            if (el) el.textContent = text;
        };
        setText('releaseVersion', 'v' + release.version);
        setText('releaseDate', formatRuDate(release.date));
        setText('releaseSize', release.setupBytes ? (release.setupBytes / 1048576).toFixed(2).replace('.', ',') + ' МБ' : '—');
        setText('releaseSha', release.setupSha256 || '—');
        var shaBtn = document.getElementById('copySetupSha');
        if (shaBtn) {
            shaBtn.addEventListener('click', function () {
                var sha = release.setupSha256 || '';
                if (!sha) return;
                copyText(sha, function (ok) {
                    var old = shaBtn.textContent;
                    shaBtn.textContent = ok ? 'Скопировано!' : 'Ошибка';
                    setTimeout(function () { shaBtn.textContent = old; }, 1800);
                });
            });
        }
        var changelog = Array.isArray(data.changelog) ? data.changelog : [];
        if (!changelog.length) {
            listEl.innerHTML = '<div class="text-sm text-gray-400">Список изменений пуст.</div>';
            return;
        }
        listEl.innerHTML = changelog.slice(0, 3).map(function (entry) {
            var items = Array.isArray(entry.items) ? entry.items : [];
            return '<article class="changelog-item">'
                + '<div class="changelog-head"><h4 class="changelog-title">' + escapeHtml(entry.title) + '</h4>'
                + '<span class="changelog-meta"><span class="changelog-version">' + escapeHtml(entry.version) + '</span>'
                + '<span>' + escapeHtml(formatRuDate(entry.date)) + '</span></span></div>'
                + '<ul>' + items.map(function (item) { return '<li>' + escapeHtml(item) + '</li>'; }).join('') + '</ul>'
                + '</article>';
        }).join('');
    }

    // ==================== MOUSE-PARALLAX ФОНА ====================
    function initAmbientParallax() {
        var ambient = document.getElementById('dotaAmbient');
        if (!ambient) return;
        if (prefersReducedMotion()) return;
        if (typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches) return;
        var rustLayer = ambient.querySelector('.ambient-rust-layer');
        var heroLayer = ambient.querySelector('.ambient-hero-layer');
        if (!rustLayer || !heroLayer) return;

        var targetX = 0;
        var targetY = 0;
        var currentX = 0;
        var currentY = 0;
        var rafId = 0;
        var active = false;

        var clamp = function (value) { return Math.max(-1, Math.min(1, value)); };
        var apply = function () {
            ambient.style.setProperty('--px-rust', (-currentX * 16).toFixed(2) + 'px');
            ambient.style.setProperty('--py-rust', (-currentY * 11).toFixed(2) + 'px');
            ambient.style.setProperty('--px-hero', (currentX * 26).toFixed(2) + 'px');
            ambient.style.setProperty('--py-hero', (currentY * 18).toFixed(2) + 'px');
        };
        var step = function () {
            currentX += (targetX - currentX) * 0.09;
            currentY += (targetY - currentY) * 0.09;
            apply();
            if (Math.abs(targetX - currentX) > 0.002 || Math.abs(targetY - currentY) > 0.002) {
                rafId = window.requestAnimationFrame(step);
            } else {
                currentX = targetX;
                currentY = targetY;
                apply();
                rafId = 0;
            }
        };
        var kick = function () {
            if (!active) {
                active = true;
                ambient.classList.add('is-parallax');
            }
            if (!rafId) rafId = window.requestAnimationFrame(step);
        };

        window.addEventListener('pointermove', function (event) {
            if (event.pointerType === 'touch') return;
            targetX = clamp((event.clientX / Math.max(1, window.innerWidth) - 0.5) * 2);
            targetY = clamp((event.clientY / Math.max(1, window.innerHeight) - 0.5) * 2);
            kick();
        }, { passive: true });
        var reset = function () {
            targetX = 0;
            targetY = 0;
            if (active) kick();
        };
        document.addEventListener('mouseleave', reset);
        window.addEventListener('blur', reset);
    }

    // ==================== ЭКСПОРТ ДЛЯ ТЕСТОВ И ИНИЦИАЛИЗАЦИЯ ====================
    global.DopSiteFeatures = {
        RESOLUTIONS: RESOLUTIONS,
        SIM_GAMES: SIM_GAMES,
        SIM_DEFAULTS: SIM_DEFAULTS,
        QUIZ_QUESTIONS: QUIZ_QUESTIONS,
        TOUR_RUST_CONFIG: TOUR_RUST_CONFIG,
        parseSimParams: parseSimParams,
        buildSimQuery: buildSimQuery,
        computeSimulation: computeSimulation,
        scoreQuiz: scoreQuiz,
        filterTweaks: filterTweaks,
        buildFrametimeSeries: buildFrametimeSeries,
    };

    if (typeof document === 'undefined') return;

    var initAll = function () {
        try { initBoostSimulator(); } catch (error) { console.error('Симулятор буста:', error); }
        try { initAppTour(); } catch (error) { console.error('Тур по приложению:', error); }
        try { initTweakCatalog(); } catch (error) { console.error('Каталог твиков:', error); }
        try { initFpsQuiz(); } catch (error) { console.error('Квиз:', error); }
        try { initDiscordCounter(); } catch (error) { console.error('Discord-счётчик:', error); }
        try { initWhatsNew(); } catch (error) { console.error('Что нового:', error); }
        try { initAmbientParallax(); } catch (error) { console.error('Parallax:', error); }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initAll);
    } else {
        initAll();
    }
})(typeof window !== 'undefined' ? window : globalThis);
