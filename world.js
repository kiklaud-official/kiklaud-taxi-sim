let isPlaying = false;
let money = 15000;
let coins = 100;
let playerXP = 0;
let bpPremium = false;
let bpClaimedFree = [];
let bpClaimedPrem = [];

// Эксклюзивные предметы за монеты KC
let kcShopOwned = []; // ['gold_wrap', 'vip_tax', 'eco_chip', 'jesko']
let rentedCarId = null;
let rentTimerSec = 0;

let bankDebt = 0;
let fuel = 100.0;
let driverName = 'Водитель #01';
let driverRating = 5.0;
let completedTrips = 0;
let driverReviews = [
    { author: 'Анна', stars: 5, text: 'Доехали аккуратно, хоть машина и старенькая.', tag: 'Аккуратность' },
    { author: 'Дмитрий', stars: 5, text: 'Приехал быстро, отлично знает оба города.', tag: 'Быстрая подача' },
    { author: 'Елена', stars: 5, text: 'Вежливый водитель, спасибо за поездку!', tag: 'Вежливость' }
];

let isOnDuty = false;
let ownedEstateIds = [];
let pendingPassiveIncome = 0;
let yandexMusicUrl = 'https://yandex.ru';
let spotifyMusicUrl = 'https://spotify.com';

let gameMode = 'career';
let activeOrder = null;
let incomingOffer = null;
let incomingOfferTimer = 0;
let savedWaypoint = null;
let missionStage = 'none';
let tripFines = 0;
let lastFineTime = 0;
let trafficCount = 65;
let showFps = false;
let currentGfxPreset = 'high';
let currentSteerType = 'buttons';

// СТАРТОВАЯ МАШИНА (ВАЗ-2107 1998 г.) + РЕАЛИСТИЧНЫЕ ЦЕНЫ НА АВТО
const CARS_DB = [
    { id: 'vaz2107',  name: 'ВАЗ-2107 Классика (1998)', tariff: 'Эконом-',  price: 0,        rentPerMin: 0,    maxSpd: 29, accel: 13, fuelRate: 1.55, color: 0xb45309, bodyType: 'sedan',    grill: 'lada',     owned: true },
    { id: 'granta',   name: 'Lada Granta FL',           tariff: 'Эконом',   price: 980000,   rentPerMin: 350,  maxSpd: 40, accel: 24, fuelRate: 1.00, color: 0xfacc15, bodyType: 'sedan',    grill: 'lada',     owned: false },
    { id: 'rio',      name: 'Kia Rio X-Line',           tariff: 'Эконом',   price: 1650000,  rentPerMin: 520,  maxSpd: 43, accel: 26, fuelRate: 0.95, color: 0xf8fafc, bodyType: 'sedan',    grill: 'kia',      owned: false },
    { id: 'solaris',  name: 'Hyundai Solaris II',       tariff: 'Эконом',   price: 1790000,  rentPerMin: 560,  maxSpd: 44, accel: 27, fuelRate: 0.95, color: 0xfacc15, bodyType: 'sedan',    grill: 'hyundai',  owned: false },
    { id: 'octavia',  name: 'Skoda Octavia A8',         tariff: 'Комфорт',  price: 2850000,  rentPerMin: 890,  maxSpd: 50, accel: 31, fuelRate: 0.90, color: 0xf8fafc, bodyType: 'liftback', grill: 'skoda',    owned: false },
    { id: 'camry',    name: 'Toyota Camry XV70 3.5',    tariff: 'Комфорт+', price: 4400000,  rentPerMin: 1350, maxSpd: 56, accel: 35, fuelRate: 1.15, color: 0x0f172a, bodyType: 'sedan',    grill: 'toyota',   owned: false },
    { id: 'bmw5',     name: 'BMW M5 F90 Competition',   tariff: 'Бизнес',   price: 11500000, rentPerMin: 2800, maxSpd: 64, accel: 42, fuelRate: 1.35, color: 0x1d4ed8, bodyType: 'sport',    grill: 'bmw',      owned: false },
    { id: 'eclass',   name: 'Mercedes-AMG E63 S',       tariff: 'Бизнес',   price: 13200000, rentPerMin: 3100, maxSpd: 65, accel: 43, fuelRate: 1.35, color: 0x090d16, bodyType: 'sport',    grill: 'mercedes', owned: false },
    { id: 'taycan',   name: 'Porsche Taycan Turbo S',   tariff: 'Премиум',  price: 18500000, rentPerMin: 4200, maxSpd: 69, accel: 49, fuelRate: 0.70, color: 0xe2e8f0, bodyType: 'coupe',    grill: 'porsche',  owned: false },
    { id: 'maybach',  name: 'Mercedes-Maybach S580',    tariff: 'Премиум',  price: 24000000, rentPerMin: 5200, maxSpd: 67, accel: 44, fuelRate: 1.40, color: 0x05070c, bodyType: 'sedan',    grill: 'mercedes', owned: false },
    { id: 'g63',      name: 'Mercedes-AMG G63',         tariff: 'Премиум',  price: 27500000, rentPerMin: 5800, maxSpd: 65, accel: 45, fuelRate: 1.50, color: 0x111827, bodyType: 'suv',      grill: 'mercedes', owned: false },
    { id: 'jesko',    name: 'Koenigsegg Jesko [KC]',    tariff: 'Премиум',  price: 0,        rentPerMin: 0,    maxSpd: 78, accel: 56, fuelRate: 1.10, color: 0xfacc15, bodyType: 'coupe',    grill: 'porsche',  owned: false, kcOnly: true }
];
let activeCarId = 'vaz2107';

const KC_SHOP_DB = [
    { id: 'gold_wrap', name: 'Эксклюзивный золотой винил',  cost: 180, desc: 'Зеркальный золотой хром-покрас для любого вашего авто' },
    { id: 'vip_tax',   name: 'VIP-Лицензия перевозчика',    cost: 300, desc: '+25% к оплате всех заказов и гарантированные чаевые' },
    { id: 'eco_chip',  name: 'Эко-чип нулевого расхода',    cost: 420, desc: 'Снижает расход топлива на 65% на всех автомобилях' },
    { id: 'jesko',     name: 'Гиперкар Koenigsegg Jesko',   cost: 750, desc: 'Эксклюзивный гиперкар (280 км/ч), недоступный за рубли' }
];

const ESTATE_DB = [
    { id: 'house_south',  type: 'Квартира', name: '1-комн. кв. · Sunset Heights',       price: 3800000,  income: 1200,  gx: -2,  gz: 8,   desc: 'Уютная квартира в 5-этажной сталинке у южной набережной' },
    { id: 'biz_coffee',   type: 'Бизнес',   name: 'Кофейня «Neon Bean» (1 этаж)',       price: 6500000,  income: 2600,  gx: -4,  gz: -2,  desc: 'Популярная кофейня на 1 этаже в Chrome Valley' },
    { id: 'house_villa',  type: 'Дом',      name: 'Коттедж №7 · Oakwood Villas',        price: 9200000,  income: 3800,  gx: -11, gz: 8,   desc: 'Частный дом с зелёным газоном и забором в тихом секторе' },
    { id: 'house_park',   type: 'Квартира', name: '3-комн. кв. · Emerald Park',         price: 12500000, income: 5200,  gx: -3,  gz: -9,  desc: 'Просторная квартира с видом на хвойный парк' },
    { id: 'biz_wash',     type: 'Бизнес',   name: 'Детейлинг «Crystal Wash»',           price: 16000000, income: 7500,  gx: 5,   gz: 5,   desc: 'Автомойка и детейлинг-центр в Vortex Industrial' },
    { id: 'house_novo',   type: 'Дом',      name: 'Вилла №3 · Pine Creek (Novograd)',   price: 21000000, income: 10500, gx: 15,  gz: -6,  desc: 'Загородный коттедж с участком во втором городе' },
    { id: 'biz_market',   type: 'Бизнес',   name: 'Супермаркет «Kiklaud 24/7»',         price: 28000000, income: 14500, gx: 3,   gz: -4,  desc: 'Круглосуточный супермаркет в Skyline Ridge' },
    { id: 'house_city',   type: 'Квартира', name: 'Пентхаус · Kiklaud Tower',           price: 36000000, income: 19000, gx: 1,   gz: 2,   desc: 'Видовые апартаменты в сердце Kiklaud City' },
    { id: 'biz_taxipark', type: 'Бизнес',   name: 'Таксопарк · Novograd Fleet',         price: 48000000, income: 28000, gx: 13,  gz: 4,   desc: 'Крупный таксопарк во втором городе за рекой' }
];

const BATTLEPASS_DB = [
    { lvl: 1,  freeType: 'money', freeVal: 12000,     freeLabel: '12 000 ₽',         premType: 'coins', premVal: 80,        premLabel: '80 KC' },
    { lvl: 2,  freeType: 'coins', freeVal: 50,        freeLabel: '50 KC',            premType: 'money', premVal: 45000,     premLabel: '45 000 ₽' },
    { lvl: 3,  freeType: 'money', freeVal: 25000,     freeLabel: '25 000 ₽',         premType: 'tune',  premVal: 'tint',    premLabel: 'Тонировка 95%' },
    { lvl: 4,  freeType: 'coins', freeVal: 70,        freeLabel: '70 KC',            premType: 'money', premVal: 80000,     premLabel: '80 000 ₽' },
    { lvl: 5,  freeType: 'money', freeVal: 40000,     freeLabel: '40 000 ₽',         premType: 'tune',  premVal: 'neon',    premLabel: 'Неон днища' },
    { lvl: 6,  freeType: 'coins', freeVal: 90,        freeLabel: '90 KC',            premType: 'money', premVal: 120000,    premLabel: '120 000 ₽' },
    { lvl: 7,  freeType: 'money', freeVal: 65000,     freeLabel: '65 000 ₽',         premType: 'tune',  premVal: 'spoiler', premLabel: 'Карбон-спойлер' },
    { lvl: 8,  freeType: 'coins', freeVal: 120,       freeLabel: '120 KC',           premType: 'money', premVal: 180000,    premLabel: '180 000 ₽' },
    { lvl: 9,  freeType: 'money', freeVal: 95000,     freeLabel: '95 000 ₽',         premType: 'coins', premVal: 220,       premLabel: '220 KC' },
    { lvl: 10, freeType: 'car',   freeVal: 'granta',  freeLabel: 'Lada Granta FL',   premType: 'car',   premVal: 'octavia', premLabel: 'Skoda Octavia A8' },
    { lvl: 11, freeType: 'coins', freeVal: 150,       freeLabel: '150 KC',           premType: 'money', premVal: 250000,    premLabel: '250 000 ₽' },
    { lvl: 12, freeType: 'money', freeVal: 150000,    freeLabel: '150 000 ₽',        premType: 'coins', premVal: 300,       premLabel: '300 KC' },
    { lvl: 13, freeType: 'coins', freeVal: 200,       freeLabel: '200 KC',           premType: 'money', premVal: 350000,    premLabel: '350 000 ₽' },
    { lvl: 14, freeType: 'money', freeVal: 250000,    freeLabel: '250 000 ₽',        premType: 'coins', premVal: 450,       premLabel: '450 KC' },
    { lvl: 15, freeType: 'car',   freeVal: 'rio',     freeLabel: 'Kia Rio X-Line',   premType: 'car',   premVal: 'camry',   premLabel: 'Toyota Camry XV70' }
];

function getPlayerLevelInfo() {
    const xpPerLvl = 250;
    const lvl = Math.min(15, Math.floor(playerXP / xpPerLvl) + 1);
    const curLvlXp = playerXP % xpPerLvl;
    const pct = lvl >= 15 ? 100 : Math.round((curLvlXp / xpPerLvl) * 100);
    return { lvl, curLvlXp, xpPerLvl, pct };
}

let carTuningMap = {};
function getCarTuning(carId) {
    if (!carTuningMap[carId]) {
        carTuningMap[carId] = { engineStage: 0, sportSusp: false, spoiler: false, tint: false, neon: false };
    }
    return carTuningMap[carId];
}

const SAVE_KEY = 'kiklaud_rp_v16';

function saveGameProgress() {
    try {
        const ownedIds = CARS_DB.filter(c => c.owned).map(c => c.id);
        const carColors = {};
        CARS_DB.forEach(c => { carColors[c.id] = c.color; });
        const data = {
            driverName, money, coins, playerXP, bpPremium,
            bpClaimedFree: bpClaimedFree.map(Number),
            bpClaimedPrem: bpClaimedPrem.map(Number),
            kcShopOwned, rentedCarId,
            ownedEstateIds, pendingPassiveIncome, yandexMusicUrl, spotifyMusicUrl,
            bankDebt, fuel: Math.round(fuel * 10) / 10,
            driverRating, completedTrips, driverReviews: driverReviews.slice(0, 20),
            activeCarId, ownedIds, carColors, carTuningMap,
            savedActiveOrder: activeOrder,
            savedMissionStage: (missionStage === 'pickup' || missionStage === 'dropoff' || missionStage === 'custom') ? missionStage : 'none',
            savedCustomWaypoint: savedWaypoint,
            trafficCount, showFps, currentGfxPreset, currentSteerType
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) {}
}

function loadGameProgress() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (typeof data.driverName === 'string' && data.driverName.trim()) driverName = data.driverName.trim();
        if (typeof data.money === 'number') money = data.money;
        if (typeof data.coins === 'number') coins = data.coins;
        if (typeof data.playerXP === 'number') playerXP = data.playerXP;
        if (typeof data.bpPremium === 'boolean') bpPremium = data.bpPremium;
        if (Array.isArray(data.bpClaimedFree)) bpClaimedFree = data.bpClaimedFree.map(Number);
        if (Array.isArray(data.bpClaimedPrem)) bpClaimedPrem = data.bpClaimedPrem.map(Number);
        if (Array.isArray(data.kcShopOwned)) kcShopOwned = data.kcShopOwned;
        if (typeof data.rentedCarId === 'string') rentedCarId = data.rentedCarId;
        if (Array.isArray(data.ownedEstateIds)) ownedEstateIds = data.ownedEstateIds;
        if (typeof data.pendingPassiveIncome === 'number') pendingPassiveIncome = data.pendingPassiveIncome;
        if (typeof data.yandexMusicUrl === 'string') yandexMusicUrl = data.yandexMusicUrl;
        if (typeof data.spotifyMusicUrl === 'string') spotifyMusicUrl = data.spotifyMusicUrl;
        if (typeof data.bankDebt === 'number') bankDebt = Math.max(0, data.bankDebt);
        if (typeof data.fuel === 'number') fuel = Math.max(5, Math.min(100, data.fuel));
        if (typeof data.driverRating === 'number') driverRating = data.driverRating;
        if (typeof data.completedTrips === 'number') completedTrips = data.completedTrips;
        if (Array.isArray(data.driverReviews) && data.driverReviews.length > 0) driverReviews = data.driverReviews.slice(0, 20);
        if (data.carTuningMap && typeof data.carTuningMap === 'object') carTuningMap = data.carTuningMap;
        if (Array.isArray(data.ownedIds)) {
            CARS_DB.forEach(c => { c.owned = data.ownedIds.includes(c.id) || c.id === 'vaz2107'; });
        }
        if (data.carColors) {
            CARS_DB.forEach(c => { if (typeof data.carColors[c.id] === 'number') c.color = data.carColors[c.id]; });
        }
        if (typeof data.activeCarId === 'string' && CARS_DB.some(c => c.id === data.activeCarId && (c.owned || c.id === rentedCarId))) {
            activeCarId = data.activeCarId;
        }
        if (data.savedActiveOrder && typeof data.savedActiveOrder === 'object') {
            activeOrder = data.savedActiveOrder;
            missionStage = data.savedMissionStage || 'pickup';
        } else if (data.savedCustomWaypoint && typeof data.savedCustomWaypoint === 'object') {
            savedWaypoint = data.savedCustomWaypoint;
            missionStage = 'custom';
        }
        if (typeof data.trafficCount === 'number') trafficCount = data.trafficCount;
        if (typeof data.showFps === 'boolean') showFps = data.showFps;
        if (typeof data.currentGfxPreset === 'string') currentGfxPreset = data.currentGfxPreset;
        if (typeof data.currentSteerType === 'string') currentSteerType = data.currentSteerType;
    } catch (e) {}
}
loadGameProgress();

window.updateDriverName = function(val) {
    const clean = (val || '').trim();
    driverName = clean ? clean : 'Водитель #01';
    if (window.updateShowcaseUI) window.updateShowcaseUI();
    saveGameProgress();
};

window.toggleFpsCounter = function(enabled) {
    showFps = !!enabled;
    const box = document.getElementById('fps-stat-box');
    const sel = document.getElementById('fps-toggle-select');
    if (box) box.style.display = showFps ? 'flex' : 'none';
    if (sel) sel.value = showFps ? '1' : '0';
    saveGameProgress();
};

window.resetAccountSave = function() {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
};

let audioCtx = null, engineOsc = null, engineGain = null, soundEnabled = true;

function initAudio() {
    if (audioCtx) return;
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        engineOsc = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        engineGain = audioCtx.createGain();
        engineOsc.type = 'sawtooth';
        engineOsc.frequency.value = 46;
        filter.type = 'lowpass';
        filter.frequency.value = 155;
        engineGain.gain.value = 0.0;
        engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(audioCtx.destination);
        engineOsc.start();
    } catch (e) {}
}

window.enterGame = function(mode) {
    initAudio();
    try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(() => {});
        }
    } catch (e) {}
    isPlaying = true;
    document.getElementById('title-overlay').classList.add('hidden');
    document.getElementById('hud-layer').classList.add('active');
    if (window.setGameMode) window.setGameMode(mode, true);
};

window.returnToTitle = function() {
    saveGameProgress();
    isPlaying = false;
    if (window.closeGameModal) window.closeGameModal();
    document.getElementById('hud-layer').classList.remove('active');
    document.getElementById('title-overlay').classList.remove('hidden');
    if (window.updateShowcaseUI) window.updateShowcaseUI();
};

window.openSettingsFromTitle = function(tab) {
    if (window.openGameModal) window.openGameModal(tab);
};

window.toggleSound = function() {
    soundEnabled = !soundEnabled;
    document.getElementById('sound-btn').style.opacity = soundEnabled ? '1' : '0.45';
    if (!soundEnabled && engineGain) engineGain.gain.value = 0;
};

window.playHorn = function() {
    initAudio();
    if (!audioCtx || !soundEnabled) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    [330, 415].forEach(freq => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.36);
    });
};

function playRelayClick() {
    if (!audioCtx || !soundEnabled) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(950, now);
    g.gain.setValueAtTime(0.025, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.03);
}

function playCashSound() {
    if (!audioCtx || !soundEnabled) return;
    const now = audioCtx.currentTime;
    [523, 659, 784].forEach((f, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, now + idx * 0.08);
        g.gain.setValueAtTime(0.12, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now + idx * 0.08); o.stop(now + idx * 0.08 + 0.26);
    });
}

function showToast(text, isGood = false) {
    const el = document.getElementById('toast-alert');
    el.textContent = text;
    el.style.background = isGood ? 'rgba(22, 163, 74, 0.92)' : 'rgba(220, 38, 38, 0.92)';
    el.style.display = 'block';
    clearTimeout(el._timer);
    el._timer = setTimeout(() => { el.style.display = 'none'; }, 2800);
}
// --- END WORLD PART 1 ---
function buildCityEnvironment(scene, renderer) {
    const BLOCK_SIZE = 68;
    const GRID_RADIUS = 19;
    const CELLS = GRID_RADIUS * 2 + 1;
    const CITY_SPAN = BLOCK_SIZE * CELLS;
    const HALF_CITY = CITY_SPAN / 2;

    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');

    const rc = document.createElement('canvas');
    rc.width = 1024; rc.height = 1024;
    const rctx = rc.getContext('2d');

    ctx.fillStyle = '#181e29';
    ctx.fillRect(0, 0, 1024, 1024);
    rctx.fillStyle = '#888888';
    rctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 42000; i++) {
        const gx = Math.random() * 1024;
        const gy = Math.random() * 1024;
        const shade = 20 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 7})`;
        ctx.fillRect(gx, gy, 1.2, 1.2);
    }

    for (let cr = 0; cr < 20; cr++) {
        let cx0 = Math.random() * 1024;
        let cy0 = Math.random() * 1024;
        let ang = Math.random() * Math.PI * 2;
        ctx.strokeStyle = 'rgba(8, 11, 18, 0.72)';
        ctx.lineWidth = 1.1;
        rctx.strokeStyle = '#303030';
        rctx.lineWidth = 1.4;

        ctx.beginPath(); rctx.beginPath();
        ctx.moveTo(cx0, cy0); rctx.moveTo(cx0, cy0);
        for (let seg = 0; seg < 12; seg++) {
            ang += (Math.random() - 0.5) * 0.85;
            cx0 += Math.cos(ang) * (4 + Math.random() * 6);
            cy0 += Math.sin(ang) * (4 + Math.random() * 6);
            ctx.lineTo(cx0, cy0); rctx.lineTo(cx0, cy0);
        }
        ctx.stroke(); rctx.stroke();
    }

    const roadHalf = 148;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    for (let s = roadHalf + 48; s < 1024 - roadHalf - 48; s += 44) {
        ctx.fillRect(s, 0, 22, 4);
        ctx.fillRect(s, 1020, 22, 4);
        ctx.fillRect(0, s, 4, 22);
        ctx.fillRect(1020, s, 4, 22);
    }

    ctx.fillRect(roadHalf + 42, 4, 4, roadHalf - 10);
    ctx.fillRect(1024 - roadHalf - 46, 4, 4, roadHalf - 10);
    ctx.fillRect(roadHalf + 42, 1024 - roadHalf + 6, 4, roadHalf - 10);
    ctx.fillRect(1024 - roadHalf - 46, 1024 - roadHalf + 6, 4, roadHalf - 10);

    for (let z = 12; z < roadHalf - 10; z += 22) {
        ctx.fillRect(roadHalf + 8, z, 30, 10);
        ctx.fillRect(1024 - roadHalf - 38, z, 30, 10);
        ctx.fillRect(roadHalf + 8, 1024 - roadHalf + z, 30, 10);
        ctx.fillRect(1024 - roadHalf - 38, 1024 - roadHalf + z, 30, 10);
        ctx.fillRect(z, roadHalf + 8, 10, 30);
        ctx.fillRect(z, 1024 - roadHalf - 38, 10, 30);
        ctx.fillRect(1024 - roadHalf + z, roadHalf + 8, 10, 30);
        ctx.fillRect(1024 - roadHalf + z, 1024 - roadHalf - 38, 10, 30);
    }

    const groundTex = new THREE.CanvasTexture(c);
    groundTex.wrapS = THREE.RepeatWrapping; groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(CELLS, CELLS);

    const roughTex = new THREE.CanvasTexture(rc);
    roughTex.wrapS = THREE.RepeatWrapping; roughTex.wrapT = THREE.RepeatWrapping;
    roughTex.repeat.set(CELLS, CELLS);

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN, CITY_SPAN),
        new THREE.MeshStandardMaterial({ map: groundTex, roughnessMap: roughTex, roughness: 0.48, metalness: 0.36 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = 128; tileCanvas.height = 128;
    const tctx = tileCanvas.getContext('2d');
    tctx.fillStyle = '#475569'; tctx.fillRect(0, 0, 128, 128);
    const tileSize = 16;
    for (let ty = 0; ty < 128; ty += tileSize) {
        for (let tx = 0; tx < 128; tx += tileSize) {
            const off = ((ty / tileSize) % 2) * (tileSize / 2);
            const v = 68 + ((tx + ty) % 3) * 8;
            tctx.fillStyle = `rgb(${v},${v + 8},${v + 18})`;
            tctx.fillRect((tx + off) % 128 + 1, ty + 1, tileSize - 2, tileSize - 2);
        }
    }
    const tileTex = new THREE.CanvasTexture(tileCanvas);
    tileTex.wrapS = THREE.RepeatWrapping; tileTex.wrapT = THREE.RepeatWrapping;
    tileTex.repeat.set(16, 16);
    const sidewalkPavingMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.72, metalness: 0.12 });
    const graniteCurbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.55, metalness: 0.25 });
    const portalSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 });

    const HIGHWAY_GZ = 0;
    const HIGHWAY_Z = HIGHWAY_GZ * BLOCK_SIZE + BLOCK_SIZE / 2;
    const hwyOverlay = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN - 40, 22),
        new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.34, metalness: 0.42 })
    );
    hwyOverlay.rotation.x = -Math.PI / 2;
    hwyOverlay.position.set(0, 0.025, HIGHWAY_Z);
    scene.add(hwyOverlay);

    [-0.25, 0.25].forEach(offZ => {
        const dblLine = new THREE.Mesh(new THREE.PlaneGeometry(CITY_SPAN - 40, 0.18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        dblLine.rotation.x = -Math.PI / 2;
        dblLine.position.set(0, 0.04, HIGHWAY_Z + offZ);
        scene.add(dblLine);
    });

    const RIVER_GX = 7;
    const RIVER_X = RIVER_GX * BLOCK_SIZE;
    const RIVER_WIDTH = 42;
    const BRIDGE_GZ_LIST = [-15, -9, -3, 0, 6, 13];

    const riverMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(RIVER_WIDTH, CITY_SPAN),
        new THREE.MeshStandardMaterial({ color: 0x052c44, metalness: 0.92, roughness: 0.08 })
    );
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.position.set(RIVER_X, 0.04, 0);
    scene.add(riverMesh);

    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x161d29, roughness: 0.35, metalness: 0.4 });
    const archGeo = new THREE.TorusGeometry(22, 0.48, 6, 20, Math.PI);
    BRIDGE_GZ_LIST.forEach(gz => {
        const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
        const isMainHwy = (gz === HIGHWAY_GZ);
        const deckW = isMainHwy ? 22.0 : 15.0;
        const bridgeSpan = RIVER_WIDTH + 6;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.44, deckW), bridgeDeckMat); deck.position.set(RIVER_X, 0.22, bz);
        const centerLine = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.04, 0.28), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); centerLine.position.set(RIVER_X, 0.45, bz);
        const archL = new THREE.Mesh(archGeo, portalSteelMat); archL.position.set(RIVER_X, 0.44, bz - deckW / 2 - 0.3);
        const archR = new THREE.Mesh(archGeo, portalSteelMat); archR.position.set(RIVER_X, 0.44, bz + deckW / 2 + 0.3);
        scene.add(deck, centerLine, archL, archR);
    });

    function createSignBoardTex(bgHex, borderHex, title, subTitle) {
        const sc = document.createElement('canvas'); sc.width = 512; sc.height = 128;
        const sctx = sc.getContext('2d');
        sctx.fillStyle = bgHex; sctx.fillRect(0, 0, 512, 128);
        sctx.strokeStyle = borderHex; sctx.lineWidth = 8; sctx.strokeRect(4, 4, 504, 120);
        sctx.fillStyle = '#ffffff'; sctx.font = '900 42px Arial'; sctx.textAlign = 'center';
        sctx.fillText(title, 256, 62);
        sctx.fillStyle = borderHex; sctx.font = '800 21px Arial';
        sctx.fillText(subTitle, 256, 102);
        return new THREE.CanvasTexture(sc);
    }

    const salonDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.25 });

    // БАЗА ТАКСОПАРКА (СТАРТ)
    const TAXI_BASE_GX = -2, TAXI_BASE_GZ = 2;
    const taxiBaseCenter = {
        x: TAXI_BASE_GX * BLOCK_SIZE,
        z: TAXI_BASE_GZ * BLOCK_SIZE,
        spawnX: TAXI_BASE_GX * BLOCK_SIZE + 8,
        spawnZ: TAXI_BASE_GZ * BLOCK_SIZE + 14,
        name: 'База Таксопарка Kiklaud'
    };
    const tbLot = new THREE.Mesh(new THREE.BoxGeometry(44, 0.24, 44), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    tbLot.position.set(taxiBaseCenter.x, 0.12, taxiBaseCenter.z);
    const tbOffice = new THREE.Mesh(new THREE.BoxGeometry(28, 7.5, 14), salonDarkMat);
    tbOffice.position.set(taxiBaseCenter.x, 3.8, taxiBaseCenter.z - 12);
    const tbRoofStripe = new THREE.Mesh(new THREE.BoxGeometry(28.6, 0.5, 14.6), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    tbRoofStripe.position.set(taxiBaseCenter.x, 7.6, taxiBaseCenter.z - 12);
    const tbSign = new THREE.Mesh(
        new THREE.PlaneGeometry(22, 4.8),
        new THREE.MeshBasicMaterial({ map: createSignBoardTex('#18181b', '#facc15', 'KIKLAUD TAXI BASE', 'ДИСПЕТЧЕРСКАЯ · ПАРКОВКА ТАКСИ') })
    );
    tbSign.position.set(taxiBaseCenter.x, 10.2, taxiBaseCenter.z - 4.8);
    scene.add(tbLot, tbOffice, tbRoofStripe, tbSign);

    for (let slot = -14; slot <= 14; slot += 7) {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.25, 8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        line.rotation.x = -Math.PI / 2;
        line.position.set(taxiBaseCenter.x + slot, 0.25, taxiBaseCenter.z + 12);
        scene.add(line);
    }

    // ЗДАНИЕ КАРШЕРИНГА «KIKLAUD DRIVE» (ПОМИНУТНАЯ АРЕНДА АВТО ПОД ТАКСИ)
    const CS_GX = -3, CS_GZ = 2;
    const carsharingCenter = {
        x: CS_GX * BLOCK_SIZE,
        z: CS_GZ * BLOCK_SIZE,
        name: 'Каршеринг Kiklaud Drive'
    };
    const csLot = new THREE.Mesh(new THREE.BoxGeometry(44, 0.24, 44), new THREE.MeshStandardMaterial({ color: 0x1e1b2e, roughness: 0.6 }));
    csLot.position.set(carsharingCenter.x, 0.12, carsharingCenter.z);
    const csOffice = new THREE.Mesh(new THREE.BoxGeometry(28, 8.0, 16), salonDarkMat);
    csOffice.position.set(carsharingCenter.x, 4.0, carsharingCenter.z - 10);
    const csNeon = new THREE.Mesh(new THREE.BoxGeometry(28.6, 0.45, 16.6), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
    csNeon.position.set(carsharingCenter.x, 8.1, carsharingCenter.z - 10);
    const csSign = new THREE.Mesh(
        new THREE.PlaneGeometry(23, 5.0),
        new THREE.MeshBasicMaterial({ map: createSignBoardTex('#4c0519', '#fb7185', 'KIKLAUD DRIVE', 'КАРШЕРИНГ И АРЕНДА ТАКСИ') })
    );
    csSign.position.set(carsharingCenter.x, 10.8, carsharingCenter.z - 1.8);
    const csZoneRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf43f5e, side: THREE.DoubleSide }));
    csZoneRing.position.set(carsharingCenter.x, 0.28, carsharingCenter.z + 16.0);
    scene.add(csLot, csOffice, csNeon, csSign, csZoneRing);

    // ГЛАВНЫЙ АВТОСАЛОН «KIKLAUD MOTORS»
    const SALON_GX = -1, SALON_GZ = -1;
    const salonCenter = { x: SALON_GX * BLOCK_SIZE, z: SALON_GZ * BLOCK_SIZE, name: 'Автосалон Kiklaud Motors' };
    const salonGlassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.08, transparent: true, opacity: 0.52 });

    const salonBase = new THREE.Mesh(new THREE.BoxGeometry(38, 1.2, 32), salonDarkMat); salonBase.position.set(salonCenter.x, 0.6, salonCenter.z - 4);
    const salonHall = new THREE.Mesh(new THREE.BoxGeometry(34, 11, 26), salonGlassMat); salonHall.position.set(salonCenter.x, 6.5, salonCenter.z - 4);
    const salonRoof = new THREE.Mesh(new THREE.BoxGeometry(40, 1.6, 34), salonDarkMat); salonRoof.position.set(salonCenter.x, 12.6, salonCenter.z - 4);
    const salonNeonTrim = new THREE.Mesh(new THREE.BoxGeometry(40.4, 0.35, 34.4), new THREE.MeshBasicMaterial({ color: 0xa855f7 })); salonNeonTrim.position.set(salonCenter.x, 12.6, salonCenter.z - 4);
    const salonSignMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 5.2),
        new THREE.MeshBasicMaterial({ map: createSignBoardTex('#1e1b4b', '#c084fc', 'KIKLAUD MOTORS', 'ОФИЦИАЛЬНЫЙ АВТОСАЛОН') })
    );
    salonSignMesh.position.set(salonCenter.x, 15.6, salonCenter.z + 12.8);
    const salonZoneRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xa855f7, side: THREE.DoubleSide }));
    salonZoneRing.position.set(salonCenter.x, 0.28, salonCenter.z + 18.0);
    scene.add(salonBase, salonHall, salonRoof, salonNeonTrim, salonSignMesh, salonZoneRing);

    // АГЕНТСТВО НЕДВИЖИМОСТИ «KIKLAUD ESTATE»
    const ESTATE_HUB_GX = 1, ESTATE_HUB_GZ = -1;
    const estateCenter = { x: ESTATE_HUB_GX * BLOCK_SIZE, z: ESTATE_HUB_GZ * BLOCK_SIZE, name: 'Агентство недвижимости Kiklaud Estate' };
    const estTower = new THREE.Mesh(new THREE.BoxGeometry(28, 42, 26), new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.78, roughness: 0.18 }));
    estTower.position.set(estateCenter.x, 21, estateCenter.z - 4);
    const estPodium = new THREE.Mesh(new THREE.BoxGeometry(36, 8, 32), salonDarkMat);
    estPodium.position.set(estateCenter.x, 4, estateCenter.z - 4);
    const estNeon = new THREE.Mesh(new THREE.BoxGeometry(36.4, 0.35, 32.4), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    estNeon.position.set(estateCenter.x, 8.1, estateCenter.z - 4);
    const estSignMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 5.2),
        new THREE.MeshBasicMaterial({ map: createSignBoardTex('#052e16', '#4ade80', 'KIKLAUD ESTATE', 'ПОКУПКА ДОМОВ И БИЗНЕСОВ') })
    );
    estSignMesh.position.set(estateCenter.x, 11.2, estateCenter.z + 12.2);
    const estZoneRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 5.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide }));
    estZoneRing.position.set(estateCenter.x, 0.28, estateCenter.z + 18.0);
    scene.add(estTower, estPodium, estNeon, estSignMesh, estZoneRing);

    // АЗС И СТО
    const gasStations = [
        { x: -BLOCK_SIZE, z: BLOCK_SIZE, name: 'АЗС Kiklaud City' },
        { x: -8 * BLOCK_SIZE, z: -8 * BLOCK_SIZE, name: 'АЗС Emerald Park' },
        { x: 4 * BLOCK_SIZE, z: -5 * BLOCK_SIZE, name: 'АЗС Neon Hills' },
        { x: -4 * BLOCK_SIZE, z: 10 * BLOCK_SIZE, name: 'АЗС Sunset Heights' },
        { x: 12 * BLOCK_SIZE, z: 1 * BLOCK_SIZE, name: 'АЗС Novograd Center' },
        { x: 15 * BLOCK_SIZE, z: -10 * BLOCK_SIZE, name: 'АЗС North Horizon' }
    ];

    const tuningStations = [
        { x: 2 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'СТО Kiklaud City' },
        { x: -9 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'СТО Chrome Valley' },
        { x: 5 * BLOCK_SIZE, z: 8 * BLOCK_SIZE, name: 'СТО Vortex Industrial' },
        { x: 13 * BLOCK_SIZE, z: 5 * BLOCK_SIZE, name: 'СТО Novograd Tuning' }
    ];

    const roofOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.4 });
    const gasSignTex = createSignBoardTex('#431407', '#fb923c', 'KIKLAUD FUEL', 'АИ-95 · АИ-100 · ДТ (65 ₽/Л)');
    const stoSignTex = createSignBoardTex('#082f49', '#38bdf8', 'TUNING GARAGE', 'ЧИП-ТЮНИНГ · ПОДВЕСКА · СТАЙЛИНГ');

    gasStations.forEach(gs => {
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 15), roofOrangeMat); canopy.position.set(gs.x, 5.6, gs.z - 2);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(22.3, 0.25, 15.3), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); stripe.position.set(gs.x, 5.2, gs.z - 2);
        [-7, 7].forEach(px => {
            [-5, 3].forEach(pz => {
                const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.6, 10), portalSteelMat);
                col.position.set(gs.x + px, 2.8, gs.z - 2 + pz);
                const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
                pump.position.set(gs.x + px * 0.6, 1.05, gs.z - 2 + pz);
                scene.add(col, pump);
            });
        });
        const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: gasSignTex }));
        signBoard.position.set(gs.x, 7.6, gs.z + 5.6);
        const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }));
        ring.position.set(gs.x, 0.28, gs.z + 8.5);
        scene.add(canopy, stripe, signBoard, ring);
    });

    tuningStations.forEach(ts => {
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 6.4, 1.2), salonDarkMat); backWall.position.set(ts.x, 3.2, ts.z - 9);
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.4, 13), salonDarkMat); leftWall.position.set(ts.x - 9.4, 3.2, ts.z - 3);
        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.4, 13), salonDarkMat); rightWall.position.set(ts.x + 9.4, 3.2, ts.z - 3);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(21, 1.0, 14.5), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5 })); roof.position.set(ts.x, 6.8, ts.z - 3);
        const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.4), new THREE.MeshBasicMaterial({ map: stoSignTex }));
        signBoard.position.set(ts.x, 8.8, ts.z + 4.3);
        const zoneRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.8, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
        zoneRing.position.set(ts.x, 0.28, ts.z + 8.5);
        scene.add(backWall, leftWall, rightWall, roof, signBoard, zoneRing);
    });

    const estateMarkers = [];
    ESTATE_DB.forEach(est => {
        const ex = est.gx * BLOCK_SIZE;
        const ez = est.gz * BLOCK_SIZE + 23.5;
        const mColor = est.type === 'Бизнес' ? 0xfacc15 : 0x22c55e;
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.7, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: mColor, side: THREE.DoubleSide }));
        ring.position.set(ex, 0.28, ez);
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.2, 8), new THREE.MeshBasicMaterial({ color: mColor, transparent: true, opacity: 0.5 }));
        pillar.position.set(ex, 1.6, ez);
        scene.add(ring, pillar);
        estateMarkers.push({ id: est.id, x: ex, z: ez, item: est });
    });

    function makeFacadeWithGlow(baseColor, glassDark, glassLit, frameColor) {
        const fc = document.createElement('canvas'); fc.width = 256; fc.height = 512;
        const fctx = fc.getContext('2d');
        const ec = document.createElement('canvas'); ec.width = 256; ec.height = 512;
        const ectx2 = ec.getContext('2d');

        fctx.fillStyle = baseColor; fctx.fillRect(0, 0, 256, 512);
        ectx2.fillStyle = '#000000'; ectx2.fillRect(0, 0, 256, 512);
        fctx.fillStyle = frameColor;
        for (let y = 0; y < 512; y += 22) fctx.fillRect(0, y, 256, 2);

        const cols = 8, rows = 22, padX = 7, padY = 5;
        const wW = (256 - padX * (cols + 1)) / cols, wH = (512 - padY * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
                const wx = padX + col * (wW + padX), wy = padY + r * (wH + padY);
                const isLit = ((r * 11 + col * 19 + r * col) % 7 === 0);
                fctx.fillStyle = isLit ? glassLit : glassDark;
                fctx.fillRect(wx, wy, wW, wH);
                if (isLit) { ectx2.fillStyle = glassLit; ectx2.fillRect(wx, wy, wW, wH); }
            }
        }
        return { map: new THREE.CanvasTexture(fc), emissiveMap: new THREE.CanvasTexture(ec) };
    }

    function makeConstructionFacade() {
        const cc = document.createElement('canvas'); cc.width = 256; cc.height = 512;
        const cctx = cc.getContext('2d');
        cctx.fillStyle = '#475569'; cctx.fillRect(0, 0, 256, 512);
        for (let y = 0; y < 512; y += 36) {
            cctx.fillStyle = '#334155'; cctx.fillRect(0, y, 256, 6);
            cctx.clearRect(14, y + 6, 228, 28);
            cctx.fillStyle = '#1e293b';
            for (let x = 14; x < 242; x += 56) cctx.fillRect(x, y + 6, 7, 28);
        }
        cctx.strokeStyle = '#f97316'; cctx.lineWidth = 3;
        for (let sx = 8; sx < 256; sx += 32) { cctx.beginPath(); cctx.moveTo(sx, 0); cctx.lineTo(sx, 512); cctx.stroke(); }
        const tex = new THREE.CanvasTexture(cc);
        return new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, roughness: 0.85 });
    }

    function makeRoadSignTex(type) {
        const sc = document.createElement('canvas'); sc.width = 64; sc.height = 64;
        const sctx = sc.getContext('2d');
        if (type === '60') {
            sctx.fillStyle = '#ffffff'; sctx.beginPath(); sctx.arc(32, 32, 28, 0, Math.PI * 2); sctx.fill();
            sctx.strokeStyle = '#dc2626'; sctx.lineWidth = 7; sctx.stroke();
            sctx.fillStyle = '#0f172a'; sctx.font = '900 24px Arial'; sctx.textAlign = 'center';
            sctx.fillText('60', 32, 41);
        } else if (type === 'work') {
            sctx.fillStyle = '#facc15'; sctx.beginPath(); sctx.moveTo(32, 6); sctx.lineTo(58, 56); sctx.lineTo(6, 56); sctx.closePath(); sctx.fill();
            sctx.strokeStyle = '#dc2626'; sctx.lineWidth = 6; sctx.stroke();
            sctx.fillStyle = '#0f172a'; sctx.font = '900 26px Arial'; sctx.textAlign = 'center';
            sctx.fillText('!', 32, 48);
        } else {
            sctx.fillStyle = '#2563eb'; sctx.fillRect(4, 4, 56, 56);
            sctx.fillStyle = '#ffffff'; sctx.beginPath(); sctx.moveTo(32, 12); sctx.lineTo(52, 50); sctx.lineTo(12, 50); sctx.closePath(); sctx.fill();
        }
        return new THREE.CanvasTexture(sc);
    }

    const fCity = makeFacadeWithGlow('#0c1629', '#1e3a8a', '#bae6fd', '#0284c7');
    const fStalin = makeFacadeWithGlow('#6b5e4c', '#1e293b', '#fef08a', '#3f372c');
    const fPanel = makeFacadeWithGlow('#3b4759', '#0f172a', '#fde68a', '#475569');
    const fBrick = makeFacadeWithGlow('#5c3d33', '#18202c', '#fed7aa', '#291d1a');
    const fCottage = makeFacadeWithGlow('#78553a', '#1e293b', '#fef08a', '#451a03');

    const styles = [
        new THREE.MeshStandardMaterial({ map: fCity.map, emissiveMap: fCity.emissiveMap, emissive: 0x7dd3fc, emissiveIntensity: 0.72, metalness: 0.85, roughness: 0.16 }),
        new THREE.MeshStandardMaterial({ map: fStalin.map, emissiveMap: fStalin.emissiveMap, emissive: 0xfef08a, emissiveIntensity: 0.65, roughness: 0.68 }),
        new THREE.MeshStandardMaterial({ map: fPanel.map, emissiveMap: fPanel.emissiveMap, emissive: 0xfde68a, emissiveIntensity: 0.65, roughness: 0.62 }),
        new THREE.MeshStandardMaterial({ map: fBrick.map, emissiveMap: fBrick.emissiveMap, emissive: 0xfed7aa, emissiveIntensity: 0.65, roughness: 0.72 }),
        new THREE.MeshStandardMaterial({ map: fCottage.map, emissiveMap: fCottage.emissiveMap, emissive: 0xfef08a, emissiveIntensity: 0.60, roughness: 0.75 }),
        makeConstructionFacade()
    ];

    const instBuckets = [[], [], [], [], [], []];
    const corniceList = [];
    const sidewalkList = [];
    const lawnList = [];
    const curbHList = [];
    const curbVList = [];
    const fenceHList = [];
    const fenceVList = [];
    const treeTrunkList = [];
    const treeCrownList = [];
    const pineTrunkList = [];
    const pineTier1List = [];
    const pineTier2List = [];
    const roofList = [];
    const craneList = [];
    const benchList = [];
    const binList = [];
    const dumpsterList = [];
    const busStopList = [];
    const lampPoleList = [];
    const lampGlowList = [];
    const signPoleList = [];
    const sign60List = [];
    const signPedList = [];

    const colliders = [];
    const roadNodes = [];
    const trafficLights = [];
    const buildingFootprints = [];
    const roadWorks = [];

    function getDistrictName(gx, gz) {
        if (gx > RIVER_GX) {
            if (gx <= 13 && Math.abs(gz) <= 4) return 'Novograd Center';
            if (gx <= 13 && gz > 4) return 'Cyber Docks';
            if (gx > 13 && gz <= -4) return 'Pine Creek';
            if (gz < -4) return 'North Horizon';
            return 'Amber Quarters';
        }
        if (Math.abs(gx) <= 3 && Math.abs(gz) <= 3) return 'Kiklaud City';
        if (gx <= -3 && gz <= -6) return 'Emerald Park';
        if (gx > -3 && gz <= -6) return 'Neon Hills';
        if (gx >= 3 && gz < 0) return 'Skyline Ridge';
        if (gx >= 2 && gz >= 2) return 'Vortex Industrial';
        if (gx >= -4 && gz >= 7) return 'Sunset Heights';
        if (gx <= -8 && gz >= 5) return 'Oakwood Villas';
        if (gx <= -7 && gz >= -2) return 'Chrome Valley';
        if (gx >= 4 && gz < 2) return 'Crystal Bay';
        return 'Old Brickyard';
    }

    function queueBuilding(x, z, w, d, h, styleIdx, hasGableRoof) {
        instBuckets[styleIdx].push({ x, y: h / 2 + 0.24, z, w, h, d });
        if (styleIdx !== 5) corniceList.push({ x, y: h + 0.45, z, w: w + 0.7, d: d + 0.7 });
        if (hasGableRoof) roofList.push({ x, y: h + 1.9, z, w: w + 1.2, d: d + 1.2 });
        if (styleIdx === 5) craneList.push({ x: x + w / 2 + 2.5, z, h: h + 14 });
        colliders.push({ minX: x - w / 2 - 0.5, maxX: x + w / 2 + 0.5, minZ: z - d / 2 - 0.5, maxZ: z + d / 2 + 0.5 });
        buildingFootprints.push({ x, z, w, d, isPark: false });
    }

    const workSpots = [
        { gx: -3, gz: -1, laneOffset: 3.4 },
        { gx: 2,  gz: 3,  laneOffset: -3.4 },
        { gx: -6, gz: 5,  laneOffset: 3.4 },
        { gx: 10, gz: -2, laneOffset: 3.4 },
        { gx: 13, gz: 7,  laneOffset: -3.4 }
    ];
    const coneGeo = new THREE.ConeGeometry(0.28, 0.75, 8);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const barrierMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
    const workSignTex = makeRoadSignTex('work');

    workSpots.forEach(ws => {
        const wx = ws.gx * BLOCK_SIZE + BLOCK_SIZE / 2;
        const wz = ws.gz * BLOCK_SIZE + ws.laneOffset;
        const barrier = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.1, 1.8), barrierMat);
        barrier.position.set(wx, 0.55, wz);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.35, 1.85), new THREE.MeshBasicMaterial({ color: 0xffffff }));
        stripe.position.set(wx, 0.65, wz);
        const signP = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 6), portalSteelMat);
        signP.position.set(wx - 4.5, 1.2, wz);
        const signB = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.9), new THREE.MeshBasicMaterial({ map: workSignTex, transparent: true, side: THREE.DoubleSide }));
        signB.position.set(wx - 4.5, 2.1, wz);
        scene.add(barrier, stripe, signP, signB);

        [-4.2, -2.5, 2.5, 4.2].forEach(cxOff => {
            const cone = new THREE.Mesh(coneGeo, coneMat);
            cone.position.set(wx + cxOff, 0.38, wz + (ws.laneOffset > 0 ? -0.9 : 0.9));
            scene.add(cone);
        });

        colliders.push({ minX: wx - 3.1, maxX: wx + 3.1, minZ: wz - 1.2, maxZ: wz + 1.2 });
        roadWorks.push({ x: wx, z: wz });
    });

    for (let gx = -GRID_RADIUS; gx <= GRID_RADIUS; gx++) {
        for (let gz = -GRID_RADIUS; gz <= GRID_RADIUS; gz++) {
            const cx = gx * BLOCK_SIZE, cz = gz * BLOCK_SIZE;
            const areaName = getDistrictName(gx, gz);

            if (gx < GRID_RADIUS && gz < GRID_RADIUS) {
                const rx = cx + BLOCK_SIZE / 2, rz = cz + BLOCK_SIZE / 2;
                roadNodes.push({
                    x: rx, z: rz,
                    curbX: cx + 22.0, curbZ: rz - 6.8,
                    pedX: cx + 21.5, pedZ: rz - 10.5,
                    area: areaName, gx, gz
                });

                const needLight = (Math.abs(gx) <= 5 && Math.abs(gz) <= 5 && (gx + gz) % 2 === 0) || (gz === HIGHWAY_GZ && gx % 2 === 0) || (gx >= 9 && gx <= 14 && Math.abs(gz) <= 4 && (gx + gz) % 2 === 0);
                if (needLight && Math.abs(rx - RIVER_X) > 18) {
                    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.2, 6), portalSteelMat);
                    pole.position.set(rx - 9.2, 2.6, rz - 9.2);
                    const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.34), salonDarkMat);
                    boxBody.position.set(rx - 9.2, 4.45, rz - 9.05);

                    const redMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
                    const yelMat = new THREE.MeshBasicMaterial({ color: 0x422006 });
                    const grnMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });

                    const bRed = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), redMat); bRed.position.set(rx - 9.2, 4.80, rz - 8.86);
                    const bYel = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), yelMat); bYel.position.set(rx - 9.2, 4.45, rz - 8.86);
                    const bGrn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), grnMat); bGrn.position.set(rx - 9.2, 4.10, rz - 8.86);

                    scene.add(pole, boxBody, bRed, bYel, bGrn);
                    trafficLights.push({ redMat, yelMat, grnMat, x: rx, z: rz, state: 'green' });
                }
            }

            if (gx === RIVER_GX) continue;

            const isPrivateSector = (areaName === 'Oakwood Villas' || areaName === 'Pine Creek');
            if (isPrivateSector) lawnList.push({ x: cx, z: cz });
            else sidewalkList.push({ x: cx, z: cz });

            curbHList.push({ x: cx, z: cz - 24.75 }, { x: cx, z: cz + 24.75 });
            curbVList.push({ x: cx - 24.75, z: cz }, { x: cx + 24.75, z: cz });

            [-24.0, 24.0].forEach(sx => {
                [-16, 16].forEach(sz => {
                    lampPoleList.push({ x: cx + sx, z: cz + sz });
                    lampGlowList.push({ x: cx + sx + (sx > 0 ? 0.65 : -0.65), z: cz + sz });
                });
            });

            signPoleList.push({ x: cx + 24.2, z: cz + 23.5 });
            if ((gx + gz) % 2 === 0) sign60List.push({ x: cx + 24.2, z: cz + 23.5 });
            else signPedList.push({ x: cx + 24.2, z: cz + 23.5 });

            if (gx === TAXI_BASE_GX && gz === TAXI_BASE_GZ) {
                colliders.push({ minX: cx - 14, maxX: cx + 14, minZ: cz - 19, maxZ: cz - 5 });
                buildingFootprints.push({ x: cx, z: cz, w: 44, d: 44, isPark: false });
                continue;
            }
            if (gx === CS_GX && gz === CS_GZ) {
                colliders.push({ minX: cx - 14, maxX: cx + 14, minZ: cz - 18, maxZ: cz - 2 });
                buildingFootprints.push({ x: cx, z: cz, w: 44, d: 44, isPark: false });
                continue;
            }
            if (gx === SALON_GX && gz === SALON_GZ) {
                colliders.push({ minX: cx - 19, maxX: cx + 19, minZ: cz - 20, maxZ: cz + 12 });
                buildingFootprints.push({ x: cx, z: cz - 4, w: 38, d: 32, isPark: false });
                continue;
            }
            if (gx === ESTATE_HUB_GX && gz === ESTATE_HUB_GZ) {
                colliders.push({ minX: cx - 18, maxX: cx + 18, minZ: cz - 20, maxZ: cz + 12 });
                buildingFootprints.push({ x: cx, z: cz - 4, w: 36, d: 32, isPark: false });
                continue;
            }
            if (gasStations.some(g => Math.hypot(g.x - cx, g.z - cz) < 14)) continue;
            if (tuningStations.some(t => Math.hypot(t.x - cx, t.z - cz) < 14)) continue;

            const hash = Math.abs(gx * 17 + gz * 23);
            const hasEstateHere = ESTATE_DB.some(e => e.gx === gx && e.gz === gz);

            if (hash % 4 === 1 && !isPrivateSector) {
                busStopList.push({ x: cx, z: cz + 23.2 });
                benchList.push({ x: cx, z: cz + 23.4 });
                binList.push({ x: cx + 3.2, z: cz + 23.4 });
            }

            if (!hasEstateHere && (isPrivateSector || hash % 3 === 0)) {
                fenceHList.push({ x: cx, z: cz - 23.5, w: 46 });
                fenceHList.push({ x: cx - 14, z: cz + 23.5, w: 18 });
                fenceHList.push({ x: cx + 14, z: cz + 23.5, w: 18 });
                fenceVList.push({ x: cx - 23.5, z: cz, d: 46 });
                fenceVList.push({ x: cx + 23.5, z: cz, d: 46 });
            }

            if (isPrivateSector) {
                buildingFootprints.push({ x: cx, z: cz, w: 46, d: 46, isPark: true });
                queueBuilding(cx - 8, cz - 6, 13, 12, 7.5 + (hash % 3), 4, true);
                queueBuilding(cx + 9, cz + 7, 12, 11, 7.0 + (hash % 3), 4, true);
                pineTrunkList.push({ x: cx + 11, z: cz - 11 }, { x: cx - 12, z: cz + 11 });
                pineTier1List.push({ x: cx + 11, z: cz - 11 }, { x: cx - 12, z: cz + 11 });
                pineTier2List.push({ x: cx + 11, z: cz - 11 }, { x: cx - 12, z: cz + 11 });
                benchList.push({ x: cx - 2, z: cz + 12 });
            } else if (areaName === 'Kiklaud City' || areaName === 'Novograd Center' || areaName === 'Skyline Ridge') {
                if (!hasEstateHere && hash % 6 === 0) {
                    buildingFootprints.push({ x: cx, z: cz, w: 46, d: 46, isPark: true });
                    pineTrunkList.push({ x: cx - 10, z: cz - 10 }, { x: cx + 10, z: cz + 10 });
                    pineTier1List.push({ x: cx - 10, z: cz - 10 }, { x: cx + 10, z: cz + 10 });
                    pineTier2List.push({ x: cx - 10, z: cz - 10 }, { x: cx + 10, z: cz + 10 });
                } else if (hash % 5 === 2 && !hasEstateHere) {
                    queueBuilding(cx, cz - 2, 22, 22, 54 + (hash % 24), 5, false);
                } else if (hash % 3 === 0) {
                    queueBuilding(cx, cz - 2, 24, 24, 76 + (hash % 46), 0, false);
                    queueBuilding(cx + 13, cz + 11, 14, 14, 34 + (hash % 18), 0, false);
                } else {
                    queueBuilding(cx - 10, cz, 19, 24, 54 + (hash % 32), 0, false);
                    queueBuilding(cx + 11, cz - 2, 18, 22, 42 + (hash % 22), 3, false);
                }
            } else {
                if (!hasEstateHere && hash % 5 === 0) {
                    buildingFootprints.push({ x: cx, z: cz, w: 46, d: 46, isPark: true });
                    for (let tx = -1; tx <= 1; tx += 2) for (let tz = -1; tz <= 1; tz += 2) {
                        if ((tx + tz) === 0) {
                            pineTrunkList.push({ x: cx + tx * 11, z: cz + tz * 11 });
                            pineTier1List.push({ x: cx + tx * 11, z: cz + tz * 11 });
                            pineTier2List.push({ x: cx + tx * 11, z: cz + tz * 11 });
                        } else {
                            treeTrunkList.push({ x: cx + tx * 11, z: cz + tz * 11 });
                            treeCrownList.push({ x: cx + tx * 11, z: cz + tz * 11 });
                        }
                    }
                    benchList.push({ x: cx, z: cz });
                    binList.push({ x: cx + 2.2, z: cz });
                } else if (hash % 7 === 3 && !hasEstateHere) {
                    queueBuilding(cx - 4, cz - 4, 22, 18, 28 + (hash % 14), 5, false);
                } else {
                    const isStalinka = (areaName === 'Old Brickyard' || areaName === 'Sunset Heights' || hash % 2 === 0);
                    const h1 = isStalinka ? (15 + (hash % 4)) : (27 + (hash % 6));
                    const h2 = isStalinka ? (15 + ((hash + 1) % 4)) : (26 + ((hash + 1) % 6));
                    const st1 = isStalinka ? 1 : 2;
                    const st2 = isStalinka ? 3 : 2;
                    queueBuilding(cx - 10, cz - 8, 21, 14, h1, st1, isStalinka);
                    queueBuilding(cx + 10, cz + 7, 20, 14, h2, st2, isStalinka);

                    benchList.push({ x: cx - 10, z: cz + 1.2 }, { x: cx + 10, z: cz - 1.5 });
                    binList.push({ x: cx - 7.8, z: cz + 1.2 }, { x: cx + 12.2, z: cz - 1.5 });
                    dumpsterList.push({ x: cx + 17.5, z: cz - 17.5 }, { x: cx + 19.2, z: cz - 17.5 });
                }
            }
        }
    }

    const dummy = new THREE.Object3D();

    const swMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(49.2, 0.22, 49.2), sidewalkPavingMat, sidewalkList.length);
    swMesh.receiveShadow = true;
    sidewalkList.forEach((p, idx) => { dummy.position.set(p.x, 0.11, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); swMesh.setMatrixAt(idx, dummy.matrix); });
    scene.add(swMesh);

    if (lawnList.length > 0) {
        const lawnMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(49.2, 0.22, 49.2), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }), lawnList.length);
        lawnMesh.receiveShadow = true;
        lawnList.forEach((p, idx) => { dummy.position.set(p.x, 0.11, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); lawnMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(lawnMesh);
    }

    const chMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(50.0, 0.28, 0.45), graniteCurbMat, curbHList.length);
    curbHList.forEach((p, idx) => { dummy.position.set(p.x, 0.14, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); chMesh.setMatrixAt(idx, dummy.matrix); });
    const cvMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.28, 50.0), graniteCurbMat, curbVList.length);
    curbVList.forEach((p, idx) => { dummy.position.set(p.x, 0.14, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); cvMesh.setMatrixAt(idx, dummy.matrix); });
    scene.add(chMesh, cvMesh);

    const fenceMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
    if (fenceHList.length > 0) {
        const fhMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1.15, 0.18), fenceMat, fenceHList.length);
        fenceHList.forEach((f, idx) => { dummy.position.set(f.x, 0.78, f.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(f.w, 1, 1); dummy.updateMatrix(); fhMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(fhMesh);
    }
    if (fenceVList.length > 0) {
        const fvMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 1.15, 1), fenceMat, fenceVList.length);
        fenceVList.forEach((f, idx) => { dummy.position.set(f.x, 0.78, f.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, f.d); dummy.updateMatrix(); fvMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(fvMesh);
    }

    const boxUnit = new THREE.BoxGeometry(1, 1, 1);
    instBuckets.forEach((list, sIdx) => {
        if (list.length === 0) return;
        const im = new THREE.InstancedMesh(boxUnit, styles[sIdx], list.length);
        im.castShadow = true; im.receiveShadow = true;
        list.forEach((b, idx) => { dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, b.h, b.d); dummy.updateMatrix(); im.setMatrixAt(idx, dummy.matrix); });
        scene.add(im);
    });

    if (craneList.length > 0) {
        const craneMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.6, roughness: 0.35 });
        const mastMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1, 1.4), craneMat, craneList.length);
        const jibMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(24, 1.2, 1.2), craneMat, craneList.length);
        craneList.forEach((cr, idx) => {
            dummy.position.set(cr.x, cr.h / 2, cr.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, cr.h, 1); dummy.updateMatrix(); mastMesh.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(cr.x - 6, cr.h - 1.5, cr.z); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); jibMesh.setMatrixAt(idx, dummy.matrix);
        });
        scene.add(mastMesh, jibMesh);
    }

    if (corniceList.length > 0) {
        const cm = new THREE.InstancedMesh(boxUnit, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }), corniceList.length);
        corniceList.forEach((b, idx) => { dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.45, b.d); dummy.updateMatrix(); cm.setMatrixAt(idx, dummy.matrix); });
        scene.add(cm);
    }

    if (roofList.length > 0) {
        const roofCone = new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4);
        const rm = new THREE.InstancedMesh(roofCone, new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }), roofList.length);
        roofList.forEach((r, idx) => { dummy.position.set(r.x, r.y, r.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(r.w, 3.2, r.d); dummy.updateMatrix(); rm.setMatrixAt(idx, dummy.matrix); });
        scene.add(rm);
    }

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723 });
    if (treeTrunkList.length > 0) {
        const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.38, 3.0, 6), trunkMat, treeTrunkList.length);
        const cm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5, 1), new THREE.MeshStandardMaterial({ color: 0x1b4332 }), treeCrownList.length);
        treeTrunkList.forEach((t, idx) => {
            dummy.position.set(t.x, 1.5, t.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); tm.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(t.x, 3.9, t.z); dummy.updateMatrix(); cm.setMatrixAt(idx, dummy.matrix);
        });
        scene.add(tm, cm);
    }
    if (pineTrunkList.length > 0) {
        const pineMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.8 });
        const ptm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.35, 2.6, 6), trunkMat, pineTrunkList.length);
        const pt1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 3.8, 8), pineMat, pineTier1List.length);
        const pt2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 3.0, 8), pineMat, pineTier2List.length);
        pineTrunkList.forEach((t, idx) => {
            dummy.position.set(t.x, 1.3, t.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); ptm.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(t.x, 3.6, t.z); dummy.updateMatrix(); pt1.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(t.x, 5.5, t.z); dummy.updateMatrix(); pt2.setMatrixAt(idx, dummy.matrix);
            });
        scene.add(ptm, pt1, pt2);
    }

    if (benchList.length > 0) {
        const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, 0.52, 0.65), new THREE.MeshStandardMaterial({ color: 0x92400e }), benchList.length);
        benchList.forEach((b, idx) => { dummy.position.set(b.x, 0.48, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); bm.setMatrixAt(idx, dummy.matrix); });
        scene.add(bm);
    }
    if (binList.length > 0) {
        const um = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.18, 0.68, 8), new THREE.MeshStandardMaterial({ color: 0x16a34a }), binList.length);
        binList.forEach((b, idx) => { dummy.position.set(b.x, 0.56, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); um.setMatrixAt(idx, dummy.matrix); });
        scene.add(um);
    }
    if (dumpsterList.length > 0) {
        const dm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, 1.25, 1.0), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.6 }), dumpsterList.length);
        dumpsterList.forEach((d, idx) => { dummy.position.set(d.x, 0.84, d.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); dm.setMatrixAt(idx, dummy.matrix); });
        scene.add(dm);
    }
    if (busStopList.length > 0) {
        const bsRoof = new THREE.InstancedMesh(new THREE.BoxGeometry(5.2, 0.18, 2.2), new THREE.MeshStandardMaterial({ color: 0x0284c7 }), busStopList.length);
        const bsGlass = new THREE.InstancedMesh(new THREE.BoxGeometry(5.0, 2.6, 0.12), salonGlassMat, busStopList.length);
        busStopList.forEach((bs, idx) => {
            dummy.position.set(bs.x, 2.9, bs.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); bsRoof.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(bs.x, 1.5, bs.z - 0.9); dummy.updateMatrix(); bsGlass.setMatrixAt(idx, dummy.matrix);
        });
        scene.add(bsRoof, bsGlass);
    }

    if (lampPoleList.length > 0) {
        const lpMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 5.8, 6), portalSteelMat, lampPoleList.length);
        const lgMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 0.14, 0.24), new THREE.MeshBasicMaterial({ color: 0xfef08a }), lampGlowList.length);
        lampPoleList.forEach((p, idx) => { dummy.position.set(p.x, 2.9, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); lpMesh.setMatrixAt(idx, dummy.matrix); });
        lampGlowList.forEach((p, idx) => { dummy.position.set(p.x, 5.75, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); lgMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(lpMesh, lgMesh);
    }

    if (signPoleList.length > 0) {
        const spMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.05, 3.1, 6), portalSteelMat, signPoleList.length);
        signPoleList.forEach((p, idx) => { dummy.position.set(p.x, 1.75, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); spMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(spMesh);
    }
    if (sign60List.length > 0) {
        const s60 = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({ map: makeRoadSignTex('60'), transparent: true, side: THREE.DoubleSide }), sign60List.length);
        sign60List.forEach((p, idx) => { dummy.position.set(p.x, 2.95, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); s60.setMatrixAt(idx, dummy.matrix); });
        scene.add(s60);
    }
    if (signPedList.length > 0) {
        const sped = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({ map: makeRoadSignTex('ped'), transparent: true, side: THREE.DoubleSide }), signPedList.length);
        signPedList.forEach((p, idx) => { dummy.position.set(p.x, 2.95, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); sped.setMatrixAt(idx, dummy.matrix); });
        scene.add(sped);
    }

    return { BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_GX, RIVER_X, RIVER_WIDTH, BRIDGE_GZ_LIST, HIGHWAY_Z, taxiBaseCenter, carsharingCenter, salonCenter, estateCenter, gasStations, tuningStations, estateMarkers, roadWorks, colliders, roadNodes, trafficLights, buildingFootprints };
}

    
