let isPlaying = false;
let money = 2500;
let coins = 100;
let playerXP = 0;
let bpPremium = false;
let bpClaimedFree = new Array();
let bpClaimedPrem = new Array();

let bankDebt = 0;
let fuel = 100.0;
let driverName = 'Водитель #01';
let driverRating = 5.0;
let completedTrips = 0;
let driverReviews = new Array(
    { author: 'Анна', stars: 5, text: 'Очень чистый салон и плавный ход без рывков!', tag: 'Комфорт' },
    { author: 'Дмитрий', stars: 5, text: 'Приехал за 2 минуты, отлично знает город.', tag: 'Быстрая подача' },
    { author: 'Елена', stars: 5, text: 'Приятная поездка и вежливый водитель, спасибо!', tag: 'Вежливость' }
);

let isOnDuty = false;
let ownedEstateIds = new Array();
let pendingPassiveIncome = 0;
let yandexMusicUrl = 'https://yandex.ru';
let spotifyMusicUrl = 'https://spotify.com';

let gameMode = 'career';
let activeOrder = null;
let incomingOffer = null;
let incomingOfferTimer = 0;
let savedWaypoint = null;
let missionStage = 'none';
let availableOrders = new Array();
let tripFines = 0;
let lastFineTime = 0;
let trafficCount = 95;
let showFps = false;
let currentGfxPreset = 'high';
let currentSteerType = 'buttons';

const CARS_DB = new Array(
    { id: 'granta',   name: 'Lada Granta FL',          tariff: 'Эконом',   price: 0,     maxSpd: 39, accel: 23, color: 0xfacc15, bodyType: 'sedan',   grill: 'lada',     owned: true },
    { id: 'rio',      name: 'Kia Rio X-Line',          tariff: 'Эконом',   price: 2200,  maxSpd: 42, accel: 25, color: 0xf8fafc, bodyType: 'sedan',   grill: 'kia',      owned: false },
    { id: 'solaris',  name: 'Hyundai Solaris II',      tariff: 'Эконом',   price: 3200,  maxSpd: 43, accel: 26, color: 0xfacc15, bodyType: 'sedan',   grill: 'hyundai',  owned: false },
    { id: 'octavia',  name: 'Skoda Octavia A8',        tariff: 'Комфорт',  price: 5800,  maxSpd: 49, accel: 30, color: 0xf8fafc, bodyType: 'liftback',grill: 'skoda',    owned: false },
    { id: 'camry',    name: 'Toyota Camry XV70 3.5',   tariff: 'Комфорт+', price: 9500,  maxSpd: 55, accel: 34, color: 0x0f172a, bodyType: 'sedan',   grill: 'toyota',   owned: false },
    { id: 'bmw5',     name: 'BMW M5 F90 Competition',  tariff: 'Бизнес',   price: 17500, maxSpd: 63, accel: 41, color: 0x1d4ed8, bodyType: 'sport',   grill: 'bmw',      owned: false },
    { id: 'eclass',   name: 'Mercedes-AMG E63 S',      tariff: 'Бизнес',   price: 21500, maxSpd: 64, accel: 42, color: 0x090d16, bodyType: 'sport',   grill: 'mercedes', owned: false },
    { id: 'taycan',   name: 'Porsche Taycan Turbo S',  tariff: 'Премиум',  price: 29000, maxSpd: 68, accel: 48, color: 0xe2e8f0, bodyType: 'coupe',   grill: 'porsche',  owned: false },
    { id: 'maybach',  name: 'Mercedes-Maybach S580',   tariff: 'Премиум',  price: 36000, maxSpd: 66, accel: 43, color: 0x05070c, bodyType: 'sedan',   grill: 'mercedes', owned: false },
    { id: 'g63',      name: 'Mercedes-AMG G63',        tariff: 'Премиум',  price: 44000, maxSpd: 64, accel: 44, color: 0x111827, bodyType: 'suv',     grill: 'mercedes', owned: false }
);
let activeCarId = 'granta';

const ESTATE_DB = new Array(
    { id: 'house_south',  type: 'Квартира', name: 'Кв. №14 · ЖК Южный Берег',      price: 4500,  income: 220,  gx: -2, gz: 8,   desc: '2-комн. квартира в жилом доме + парковка у подъезда' },
    { id: 'biz_coffee',   type: 'Бизнес',   name: 'Кофейня «Эспрессо» (1 этаж)',   price: 7500,  income: 480,  gx: -4, gz: -2,  desc: 'Помещение на 1 этаже дома на Арбатской слободе' },
    { id: 'house_park',   type: 'Квартира', name: 'Кв. №48 · Лесной Квартал',      price: 12000, income: 680,  gx: -3, gz: -9,  desc: 'Просторная квартира с видом на парк' },
    { id: 'biz_wash',     type: 'Бизнес',   name: 'Автомойка «Кристалл»',          price: 16500, income: 1050, gx: 5,  gz: 5,   desc: 'Действующий бокс у проспекта Промзоны' },
    { id: 'biz_market',   type: 'Бизнес',   name: 'Супермаркет «Киклауд 24/7»',    price: 25000, income: 1750, gx: 3,  gz: -4,  desc: 'Торговый павильон на 1 этаже высотки' },
    { id: 'house_city',   type: 'Квартира', name: 'Пентхаус · Башня Империя',      price: 38000, income: 2500, gx: 1,  gz: 1,   desc: 'Видовые апартаменты в деловом центре Сити' },
    { id: 'biz_taxipark', type: 'Бизнес',   name: 'Таксопарк «Киклауд Моторс»',    price: 55000, income: 4200, gx: 12, gz: 3,   desc: 'Крупный парк в Речном Порту' }
);

const BATTLEPASS_DB = new Array(
    { lvl: 1,  freeType: 'money', freeVal: 800,       freeLabel: '800 ₽',            premType: 'coins', premVal: 60,        premLabel: '60 KC' },
    { lvl: 2,  freeType: 'coins', freeVal: 40,        freeLabel: '40 KC',            premType: 'money', premVal: 2500,      premLabel: '2 500 ₽' },
    { lvl: 3,  freeType: 'money', freeVal: 1500,      freeLabel: '1 500 ₽',          premType: 'tune',  premVal: 'tint',    premLabel: 'Тонировка 95%' },
    { lvl: 4,  freeType: 'coins', freeVal: 60,        freeLabel: '60 KC',            premType: 'money', premVal: 4000,      premLabel: '4 000 ₽' },
    { lvl: 5,  freeType: 'money', freeVal: 2500,      freeLabel: '2 500 ₽',          premType: 'tune',  premVal: 'neon',    premLabel: 'Неон днища' },
    { lvl: 6,  freeType: 'coins', freeVal: 80,        freeLabel: '80 KC',            premType: 'money', premVal: 5500,      premLabel: '5 500 ₽' },
    { lvl: 7,  freeType: 'money', freeVal: 3500,      freeLabel: '3 500 ₽',          premType: 'tune',  premVal: 'spoiler', premLabel: 'Карбон-спойлер' },
    { lvl: 8,  freeType: 'coins', freeVal: 100,       freeLabel: '100 KC',           premType: 'money', premVal: 7500,      premLabel: '7 500 ₽' },
    { lvl: 9,  freeType: 'money', freeVal: 5000,      freeLabel: '5 000 ₽',          premType: 'coins', premVal: 180,       premLabel: '180 KC' },
    { lvl: 10, freeType: 'car',   freeVal: 'rio',     freeLabel: 'Kia Rio X-Line',   premType: 'car',   premVal: 'camry',   premLabel: 'Toyota Camry XV70' },
    { lvl: 11, freeType: 'coins', freeVal: 120,       freeLabel: '120 KC',           premType: 'money', premVal: 10000,     premLabel: '10 000 ₽' },
    { lvl: 12, freeType: 'money', freeVal: 7000,      freeLabel: '7 000 ₽',          premType: 'coins', premVal: 250,       premLabel: '250 KC' },
    { lvl: 13, freeType: 'coins', freeVal: 150,       freeLabel: '150 KC',           premType: 'money', premVal: 14000,     premLabel: '14 000 ₽' },
    { lvl: 14, freeType: 'money', freeVal: 10000,     freeLabel: '10 000 ₽',         premType: 'coins', premVal: 350,       premLabel: '350 KC' },
    { lvl: 15, freeType: 'car',   freeVal: 'octavia', freeLabel: 'Skoda Octavia A8', premType: 'car',   premVal: 'bmw5',    premLabel: 'BMW M5 F90' }
);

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

const SAVE_KEY = 'kiklaud_taxi_evo_rp_v10';

function saveGameProgress() {
    try {
        const ownedIds = CARS_DB.filter(c => c.owned).map(c => c.id);
        const carColors = {};
        CARS_DB.forEach(c => { carColors[c.id] = c.color; });
        const data = {
            driverName, money, coins, playerXP, bpPremium,
            bpClaimedFree: bpClaimedFree.map(Number),
            bpClaimedPrem: bpClaimedPrem.map(Number),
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
            CARS_DB.forEach(c => { c.owned = data.ownedIds.includes(c.id) || c.id === 'granta'; });
        }
        if (data.carColors) {
            CARS_DB.forEach(c => { if (typeof data.carColors[c.id] === 'number') c.color = data.carColors[c.id]; });
        }
        if (typeof data.activeCarId === 'string' && CARS_DB.some(c => c.id === data.activeCarId && c.owned)) {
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
    new Array(330, 415).forEach(freq => {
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
    new Array(523, 659, 784).forEach((f, idx) => {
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
// --- КОНЕЦ ЧАСТИ 1/2 WORLD.JS ---
function buildCityEnvironment(scene, renderer) {
    const BLOCK_SIZE = 68;
    const GRID_RADIUS = 18; // 37 x 37 кварталов (2516 x 2516 м)
    const CELLS = GRID_RADIUS * 2 + 1;
    const CITY_SPAN = BLOCK_SIZE * CELLS;
    const HALF_CITY = CITY_SPAN / 2;
    const RING_RADIUS = 440;

    // 0. ПРОЦЕДУРНАЯ КАРТА ОКРУЖЕНИЯ ДЛЯ РЕАЛЬНЫХ ЗЕРКАЛЬНЫХ ОТРАЖЕНИЙ НА МОКРОМ АСФАЛЬТЕ И КУЗОВАХ
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 256; envCanvas.height = 128;
    const ectx = envCanvas.getContext('2d');
    const eg = ectx.createLinearGradient(0, 0, 0, 128);
    eg.addColorStop(0, '#0f172a');
    eg.addColorStop(0.45, '#38bdf8');
    eg.addColorStop(0.55, '#fef08a');
    eg.addColorStop(1, '#1e293b');
    ectx.fillStyle = eg; ectx.fillRect(0, 0, 256, 128);
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    scene.environment = envTex;

    // 1. МОКРЫЙ АСФАЛЬТ ПОСЛЕ ДОЖДЯ С ЗЕРКАЛЬНЫМИ ЛУЖАМИ (ROUGHNESS MAP) И РАЗМЕТКОЙ
    const c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    const ctx = c.getContext('2d');

    const rc = document.createElement('canvas');
    rc.width = 512; rc.height = 512;
    const rctx = rc.getContext('2d');

    ctx.fillStyle = '#12161f';
    ctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = '#999999'; // влажный асфальт
    rctx.fillRect(0, 0, 512, 512);

    // Зеркальные лужи после дождя на проезжей части (низкая шероховатость = яркое отражение)
    for (let p = 0; p < 28; p++) {
        const px = Math.random() * 512, py = Math.random() * 512;
        const rx = 16 + Math.random() * 42, ry = 10 + Math.random() * 28;
        ctx.fillStyle = 'rgba(8, 12, 20, 0.55)';
        ctx.beginPath(); ctx.ellipse(px, py, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2); ctx.fill();
        rctx.fillStyle = '#080808'; // зеркальная вода
        rctx.beginPath(); rctx.ellipse(px, py, rx, ry, Math.random() * Math.PI, 0, Math.PI * 2); rctx.fill();
    }

    const roadHalf = 74;
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.95)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(roadHalf + 22, 2); ctx.lineTo(512 - roadHalf - 22, 2);
    ctx.moveTo(roadHalf + 22, 510); ctx.lineTo(512 - roadHalf - 22, 510);
    ctx.moveTo(2, roadHalf + 22); ctx.lineTo(2, 512 - roadHalf - 22);
    ctx.moveTo(510, roadHalf + 22); ctx.lineTo(510, 512 - roadHalf - 22);
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
    for (let s = roadHalf + 26; s < 512 - roadHalf - 26; s += 24) {
        ctx.fillRect(s, roadHalf / 2 - 1, 10, 2);
        ctx.fillRect(s, 512 - roadHalf / 2 - 1, 10, 2);
        ctx.fillRect(roadHalf / 2 - 1, s, 2, 10);
        ctx.fillRect(512 - roadHalf / 2 - 1, s, 2, 10);
    }

    ctx.fillStyle = 'rgba(248, 250, 252, 0.94)';
    for (let z = 8; z < roadHalf - 6; z += 12) {
        ctx.fillRect(roadHalf + 4, z, 16, 6);
        ctx.fillRect(512 - roadHalf - 20, z, 16, 6);
        ctx.fillRect(roadHalf + 4, 512 - roadHalf + z, 16, 6);
        ctx.fillRect(512 - roadHalf - 20, 512 - roadHalf + z, 16, 6);
        ctx.fillRect(z, roadHalf + 4, 6, 16);
        ctx.fillRect(z, 512 - roadHalf - 20, 6, 16);
        ctx.fillRect(512 - roadHalf + z, roadHalf + 4, 6, 16);
        ctx.fillRect(512 - roadHalf + z, 512 - roadHalf - 20, 6, 16);
    }

    ctx.fillStyle = '#334155';
    ctx.fillRect(roadHalf, roadHalf, 512 - roadHalf * 2, 512 - roadHalf * 2);
    rctx.fillStyle = '#dcdcdc';
    rctx.fillRect(roadHalf, roadHalf, 512 - roadHalf * 2, 512 - roadHalf * 2);

    const groundTex = new THREE.CanvasTexture(c);
    groundTex.wrapS = THREE.RepeatWrapping; groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(CELLS, CELLS);

    const roughTex = new THREE.CanvasTexture(rc);
    roughTex.wrapS = THREE.RepeatWrapping; roughTex.wrapT = THREE.RepeatWrapping;
    roughTex.repeat.set(CELLS, CELLS);

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN, CITY_SPAN),
        new THREE.MeshStandardMaterial({
            map: groundTex,
            roughnessMap: roughTex,
            roughness: 0.42,
            metalness: 0.48,
            envMapIntensity: 1.65
        })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 2. КОЛЬЦЕВАЯ МАГИСТРАЛЬ + 4 РАЗВЯЗКИ С ПОРТАЛАМИ УКАЗАТЕЛЕЙ
    const ringAsphalt = new THREE.Mesh(
        new THREE.RingGeometry(RING_RADIUS - 14, RING_RADIUS + 14, 128).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x10151e, roughness: 0.25, metalness: 0.55, envMapIntensity: 1.5 })
    );
    ringAsphalt.position.y = 0.03;
    scene.add(ringAsphalt);

    const ringDivider = new THREE.Mesh(
        new THREE.RingGeometry(RING_RADIUS - 0.35, RING_RADIUS + 0.35, 128).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ringDivider.position.y = 0.045;
    scene.add(ringDivider);

    function makeSignBoardTex(titleText) {
        const sc = document.createElement('canvas');
        sc.width = 512; sc.height = 128;
        const sctx = sc.getContext('2d');
        sctx.fillStyle = '#15803d'; sctx.fillRect(0, 0, 512, 128);
        sctx.strokeStyle = '#ffffff'; sctx.lineWidth = 8; sctx.strokeRect(6, 6, 500, 116);
        sctx.fillStyle = '#ffffff'; sctx.font = '900 26px Arial'; sctx.textAlign = 'center';
        sctx.fillText(titleText, 256, 54);
        sctx.fillStyle = '#facc15'; sctx.font = '900 22px Arial';
        sctx.fillText('↙ СЪЕЗД · РАЗВЯЗКА ↘', 256, 98);
        return new THREE.CanvasTexture(sc);
    }

    const rampAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x161d29, roughness: 0.3, metalness: 0.45 });
    const portalSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.2 });

    new Array(
        { x: BLOCK_SIZE / 2, z: -RING_RADIUS, rot: 0, label: 'ЛЕСНОЙ КВАРТАЛ · ВОКЗАЛ' },
        { x: BLOCK_SIZE / 2, z: RING_RADIUS, rot: Math.PI, label: 'ЖК ЮЖНЫЙ БЕРЕГ · СИТИ' },
        { x: -RING_RADIUS, z: BLOCK_SIZE / 2, rot: Math.PI / 2, label: 'АРБАТСКАЯ СЛОБОДА · ЗАПАД' },
        { x: RING_RADIUS, z: BLOCK_SIZE / 2, rot: -Math.PI / 2, label: 'ПРОМЗОНА · РЕЧНОЙ ПОРТ' }
    ).forEach(ic => {
        const icGroup = new THREE.Group();
        icGroup.position.set(ic.x, 0, ic.z);
        icGroup.rotation.y = ic.rot;
        const mainPad = new THREE.Mesh(new THREE.BoxGeometry(36, 0.08, 60), rampAsphaltMat);
        mainPad.position.y = 0.04;
        icGroup.add(mainPad);
        new Array(-17, 17).forEach(px => {
            const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 7.2, 8), portalSteelMat);
            pillar.position.set(px, 3.6, 0);
            icGroup.add(pillar);
        });
        const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(35, 0.45, 0.45), portalSteelMat);
        crossBeam.position.set(0, 7.0, 0);
        const signBoard = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.6, 0.25), new THREE.MeshBasicMaterial({ map: makeSignBoardTex(ic.label) }));
        signBoard.position.set(0, 6.8, 0);
        icGroup.add(crossBeam, signBoard);
        scene.add(icGroup);
    });

    // 3. РЕКА С ОТРАЖЕНИЯМИ И 7 КАПИТАЛЬНЫХ МОСТОВ
    const RIVER_GX = 11;
    const RIVER_X = RIVER_GX * BLOCK_SIZE;
    const RIVER_WIDTH = 40;
    const BRIDGE_GZ_LIST = new Array(-14, -9, -4, 0, 5, 10, 15);

    const riverMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(RIVER_WIDTH, CITY_SPAN),
        new THREE.MeshStandardMaterial({ color: 0x042438, metalness: 0.96, roughness: 0.05, envMapIntensity: 2.0 })
    );
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.position.set(RIVER_X, 0.04, 0);
    scene.add(riverMesh);

    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x161d29, roughness: 0.35, metalness: 0.4 });
    const archGeo = new THREE.TorusGeometry(21, 0.45, 6, 24, Math.PI);
    BRIDGE_GZ_LIST.forEach(gz => {
        const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
        const bridgeSpan = RIVER_WIDTH + 6;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.44, 15.0), bridgeDeckMat);
        deck.position.set(RIVER_X, 0.22, bz);
        const centerLine = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.04, 0.24), new THREE.MeshBasicMaterial({ color: 0xeab308 }));
        centerLine.position.set(RIVER_X, 0.45, bz);
        const archL = new THREE.Mesh(archGeo, portalSteelMat); archL.position.set(RIVER_X, 0.44, bz - 7.8);
        const archR = new THREE.Mesh(archGeo, portalSteelMat); archR.position.set(RIVER_X, 0.44, bz + 7.8);
        scene.add(deck, centerLine, archL, archR);
    });

    // 4. ОГОРОЖЕННАЯ 3D-СТРОЙКА С БАШЕННЫМ КРАНОМ
    const SITE_GX = 4, SITE_GZ = 3;
    const siteX = SITE_GX * BLOCK_SIZE, siteZ = SITE_GZ * BLOCK_SIZE;
    const sitePad = new THREE.Mesh(new THREE.BoxGeometry(46, 0.25, 46), new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.9 }));
    sitePad.position.set(siteX, 0.12, siteZ);
    scene.add(sitePad);

    const fenceMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.6 });
    new Array(-22.5, 22.5).forEach(off => {
        const fH = new THREE.Mesh(new THREE.BoxGeometry(45, 2.2, 0.4), fenceMat); fH.position.set(siteX, 1.2, siteZ + off);
        const fV = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 45), fenceMat); fV.position.set(siteX + off, 1.2, siteZ);
        scene.add(fH, fV);
    });
    const concreteFrameMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 });
    for (let fl = 0; fl < 6; fl++) {
        const slab = new THREE.Mesh(new THREE.BoxGeometry(20, 0.45, 16), concreteFrameMat);
        slab.position.set(siteX - 6, 4 + fl * 4.2, siteZ - 5);
        scene.add(slab);
    }
    const craneMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.5, roughness: 0.35 });
    const craneMast = new THREE.Mesh(new THREE.BoxGeometry(1.6, 44, 1.6), craneMat); craneMast.position.set(siteX + 10, 22, siteZ + 6);
    const craneJib = new THREE.Mesh(new THREE.BoxGeometry(36, 1.2, 1.4), craneMat); craneJib.position.set(siteX + 2, 43, siteZ + 6);
    const craneHook = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 16, 6), portalSteelMat); craneHook.position.set(siteX - 10, 35, siteZ + 6);
    scene.add(craneMast, craneJib, craneHook);

    // 5. АЗС, СТО ТЮНИНГА И ВХОДЫ В КВАРТИРЫ / БИЗНЕСЫ
    const gasStations = new Array(
        { x: -BLOCK_SIZE, z: BLOCK_SIZE, name: 'АЗС Деловой Центр Сити' },
        { x: -7 * BLOCK_SIZE, z: -7 * BLOCK_SIZE, name: 'АЗС Лесной Квартал' },
        { x: 5 * BLOCK_SIZE, z: -4 * BLOCK_SIZE, name: 'АЗС Северный Вокзал' },
        { x: -4 * BLOCK_SIZE, z: 9 * BLOCK_SIZE, name: 'АЗС ЖК Южный Берег' },
        { x: 14 * BLOCK_SIZE, z: 2 * BLOCK_SIZE, name: 'АЗС Речной Порт' },
        { x: -12 * BLOCK_SIZE, z: 3 * BLOCK_SIZE, name: 'АЗС Арбатская Слобода' },
        { x: 8 * BLOCK_SIZE, z: -11 * BLOCK_SIZE, name: 'АЗС Промзона Восток' },
        { x: -11 * BLOCK_SIZE, z: -12 * BLOCK_SIZE, name: 'АЗС Рублёвские Дачи' }
    );

    const tuningStations = new Array(
        { x: 2 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'СТО Деловой Центр Сити' },
        { x: -8 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'СТО Арбатская Слобода' },
        { x: 7 * BLOCK_SIZE, z: 7 * BLOCK_SIZE, name: 'СТО Промзона Восток' },
        { x: -5 * BLOCK_SIZE, z: -11 * BLOCK_SIZE, name: 'СТО Лесной Квартал' },
        { x: 13 * BLOCK_SIZE, z: -6 * BLOCK_SIZE, name: 'СТО Речной Порт' }
    );

    const roofOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.35, roughness: 0.4 });
    const roofBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0284c7, emissiveIntensity: 0.35, roughness: 0.35 });
    const pumpMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });

    gasStations.forEach(gs => {
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 12), roofOrangeMat); canopy.position.set(gs.x, 5.2, gs.z);
        const pump = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.8), pumpMat); pump.position.set(gs.x, 0.9, gs.z);
        const ring = new THREE.Mesh(new THREE.RingGeometry(3.2, 4.2, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide }));
        ring.position.set(gs.x, 0.25, gs.z + 4.5);
        scene.add(canopy, pump, ring);
    });

    tuningStations.forEach(ts => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(16, 5.5, 11), concreteFrameMat); box.position.set(ts.x, 2.75, ts.z - 2);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.8, 13), roofBlueMat); roof.position.set(ts.x, 5.8, ts.z - 1.5);
        const zoneRing = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.5, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
        zoneRing.position.set(ts.x, 0.25, ts.z + 6.5);
        scene.add(box, roof, zoneRing);
    });

    const estateMarkers = new Array();
    ESTATE_DB.forEach(est => {
        const ex = est.gx * BLOCK_SIZE;
        const ez = est.gz * BLOCK_SIZE + 23.5;
        const mColor = est.type === 'Бизнес' ? 0xfacc15 : 0x22c55e;
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.7, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: mColor, side: THREE.DoubleSide }));
        ring.position.set(ex, 0.28, ez);
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.2, 8), new THREE.MeshBasicMaterial({ color: mColor, transparent: true, opacity: 0.5 }));
        pillar.position.set(ex, 1.6, ez);
        scene.add(ring, pillar);
        estateMarkers.push({ id: est.id, x: ex, z: ez, item: est });
    });

    // 6. РЕАЛЬНЫЕ МАТЕРИАЛЫ ЗДАНИЙ С НАСТОЯЩИМ САМОСВЕЧЕНИЕМ ОКОН И НЕОНОВЫХ ВЫВЕСОК
    function makeFacadeWithGlow(baseColor, glassDark, glassLit, frameColor) {
        const fc = document.createElement('canvas');
        fc.width = 256; fc.height = 512;
        const fctx = fc.getContext('2d');

        const ec = document.createElement('canvas');
        ec.width = 256; ec.height = 512;
        const ectx2 = ec.getContext('2d');

        fctx.fillStyle = baseColor; fctx.fillRect(0, 0, 256, 512);
        ectx2.fillStyle = '#000000'; ectx2.fillRect(0, 0, 256, 512);

        fctx.fillStyle = frameColor;
        for (let y = 0; y < 512; y += 32) fctx.fillRect(0, y, 256, 3);

        const cols = 4, rows = 12, padX = 10, padY = 8;
        const wW = (256 - padX * (cols + 1)) / cols, wH = (512 - padY * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
                const wx = padX + col * (wW + padX), wy = padY + r * (wH + padY);
                const isLit = ((r * 7 + col * 13) % 4 === 0);
                fctx.fillStyle = isLit ? glassLit : glassDark;
                fctx.fillRect(wx, wy, wW, wH);
                if (isLit) {
                    ectx2.fillStyle = glassLit;
                    ectx2.fillRect(wx, wy, wW, wH);
                }
            }
        }
        return { map: new THREE.CanvasTexture(fc), emissiveMap: new THREE.CanvasTexture(ec) };
    }

    const fCity = makeFacadeWithGlow('#081020', '#1e3a8a', '#bae6fd', '#38bdf8');
    const fStalin = makeFacadeWithGlow('#5c5346', '#1e293b', '#fef08a', '#332e27');
    const fPanel = makeFacadeWithGlow('#334155', '#0f172a', '#fde68a', '#64748b');
    const fBrick = makeFacadeWithGlow('#523a32', '#18202c', '#fed7aa', '#291d1a');
    const fOffice = makeFacadeWithGlow('#1e293b', '#0284c7', '#e0f2fe', '#475569');

    const styles = new Array(
        new THREE.MeshStandardMaterial({ map: fCity.map, emissiveMap: fCity.emissiveMap, emissive: 0x7dd3fc, emissiveIntensity: 0.9, metalness: 0.88, roughness: 0.14 }),
        new THREE.MeshStandardMaterial({ map: fStalin.map, emissiveMap: fStalin.emissiveMap, emissive: 0xfef08a, emissiveIntensity: 0.85, roughness: 0.68 }),
        new THREE.MeshStandardMaterial({ map: fPanel.map, emissiveMap: fPanel.emissiveMap, emissive: 0xfde68a, emissiveIntensity: 0.85, roughness: 0.62 }),
        new THREE.MeshStandardMaterial({ map: fBrick.map, emissiveMap: fBrick.emissiveMap, emissive: 0xfed7aa, emissiveIntensity: 0.85, roughness: 0.72 }),
        new THREE.MeshStandardMaterial({ map: fOffice.map, emissiveMap: fOffice.emissiveMap, emissive: 0x38bdf8, emissiveIntensity: 0.85, metalness: 0.55, roughness: 0.35 })
    );

    // 7. СБОРКА 50 000+ ДЕТАЛЕЙ УЛИЦ ПО ВСЕМУ ГОРОДУ (ФОНАРИ, ПЛАФОНЫ, ВЫВЕСКИ, ОГРАЖДЕНИЯ, ЗНАКИ, КОНДИЦИОНЕРЫ, ДЕРЕВЬЯ)
    const instBuckets = new Array(new Array(), new Array(), new Array(), new Array(), new Array());
    const sidewalkList = new Array();
    const treeTrunkList = new Array();
    const treeCrownList = new Array();
    const roofList = new Array();

    // Массивы для 50 000+ уличных деталей
    const lampPoleList = new Array();
    const lampGlowList = new Array();
    const guardRailList = new Array();
    const neonSignPinkList = new Array();
    const neonSignCyanList = new Array();
    const neonSignGoldList = new Array();
    const acUnitList = new Array();
    const bollardList = new Array();

    const colliders = new Array();
    const roadNodes = new Array();
    const trafficLights = new Array();
    const buildingFootprints = new Array();

    function getDistrictName(gx, gz, distFromCenter) {
        if (gx === SITE_GX && gz === SITE_GZ) return 'Стройплощадка Сити';
        if (distFromCenter < RING_RADIUS - 20) return 'Деловой Центр Сити';
        if (gx >= 10) return 'Речной Порт';
        if (gx >= 5 && gz >= 2) return 'Промзона Восток';
        if (gz <= -10 && gx <= -6) return 'Рублёвские Дачи';
        if (gz <= -8 && gx > -6) return 'Северный Вокзал';
        if (gz >= 8) return 'ЖК Южный Берег';
        if (gx <= -7) return 'Арбатская Слобода';
        return 'Лесной Квартал';
    }

    function queueBuilding(x, z, w, d, h, styleIdx, hasGableRoof, hasNeonSign) {
        instBuckets[styleIdx].push({ x, y: h / 2 + 0.22, z, w, h, d });
        if (hasGableRoof) roofList.push({ x, y: h + 1.8, z, w: w + 1.2, d: d + 1.2 });

        // Добавляем наружные блоки кондиционеров и вентиляцию на фасады (детализация зданий)
        if (h > 14) {
            acUnitList.push({ x: x + w / 2 + 0.2, y: 6.5, z: z - d * 0.2 });
            acUnitList.push({ x: x + w / 2 + 0.2, y: 11.5, z: z + d * 0.2 });
            acUnitList.push({ x: x - w / 2 - 0.2, y: 8.5, z: z });
        }

        // Светящиеся неоновые вывески первых этажей
        if (hasNeonSign) {
            const pick = Math.abs(Math.round(x + z)) % 3;
            const signObj = { x, y: 3.4, z: z + d / 2 + 0.25, w: Math.min(w * 0.65, 9.5) };
            if (pick === 0) neonSignPinkList.push(signObj);
            else if (pick === 1) neonSignCyanList.push(signObj);
            else neonSignGoldList.push(signObj);
        }

        colliders.push({ minX: x - w / 2 - 0.5, maxX: x + w / 2 + 0.5, minZ: z - d / 2 - 0.5, maxZ: z + d / 2 + 0.5 });
        buildingFootprints.push({ x, z, w, d, isPark: false });
    }

    for (let gx = -GRID_RADIUS; gx <= GRID_RADIUS; gx++) {
        for (let gz = -GRID_RADIUS; gz <= GRID_RADIUS; gz++) {
            const cx = gx * BLOCK_SIZE, cz = gz * BLOCK_SIZE;
            const distFromCenter = Math.hypot(cx, cz);
            const insideCity = distFromCenter < RING_RADIUS - 20;
            const onRing = Math.abs(distFromCenter - RING_RADIUS) <= 20;
            const areaName = getDistrictName(gx, gz, distFromCenter);

            if (gx < GRID_RADIUS && gz < GRID_RADIUS) {
                const rx = cx + BLOCK_SIZE / 2, rz = cz + BLOCK_SIZE / 2;
                roadNodes.push({ x: rx, z: rz, area: areaName, gx, gz });
                if ((gx + gz) % 3 === 0 && Math.abs(rx - RIVER_X) > 16 && insideCity) {
                    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.4, 6), portalSteelMat);
                    pole.position.set(rx - 9.0, 2.2, rz - 9.0);
                    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 6, 6), bulbMat);
                    bulb.position.set(rx - 9.0, 4.2, rz - 9.0);
                    scene.add(pole, bulb);
                    trafficLights.push({ mat: bulbMat, x: rx, z: rz, isRed: false });
                }
            }

            if (gx === RIVER_GX || onRing || (gx === SITE_GX && gz === SITE_GZ)) continue;
            sidewalkList.push({ x: cx, z: cz });

            // На каждом квартале расставляем уличные фонари, столбики и ограждения (более 50 000 деталей!)
            new Array(-23.8, 23.8).forEach(sx => {
                new Array(-18, 0, 18).forEach(sz => {
                    lampPoleList.push({ x: cx + sx, z: cz + sz });
                    lampGlowList.push({ x: cx + sx + (sx > 0 ? 0.5 : -0.5), z: cz + sz });
                    bollardList.push({ x: cx + sx, z: cz + sz + 6 });
                    bollardList.push({ x: cx + sx, z: cz + sz - 6 });
                });
                guardRailList.push({ x: cx + sx, z: cz, rot: 0 });
            });
            new Array(-23.8, 23.8).forEach(sz => {
                guardRailList.push({ x: cx, z: cz + sz, rot: Math.PI / 2 });
            });

            if (gasStations.some(g => Math.hypot(g.x - cx, g.z - cz) < 14)) continue;
            if (tuningStations.some(t => Math.hypot(t.x - cx, t.z - cz) < 14)) continue;

            const hash = Math.abs(gx * 17 + gz * 23);
            const hasEstateHere = ESTATE_DB.some(e => e.gx === gx && e.gz === gz);

            if (insideCity) {
                if (!hasEstateHere && hash % 5 === 0) {
                    buildingFootprints.push({ x: cx, z: cz, w: 46, d: 46, isPark: true });
                    for (let tx = -1; tx <= 1; tx += 2) for (let tz = -1; tz <= 1; tz += 2) {
                        treeTrunkList.push({ x: cx + tx * 11, z: cz + tz * 11 });
                        treeCrownList.push({ x: cx + tx * 11, z: cz + tz * 11 });
                    }
                } else if (hash % 3 === 0) {
                    queueBuilding(cx, cz - 2, 24, 24, 82 + (hash % 55), 0, false, true);
                    queueBuilding(cx + 13, cz + 11, 14, 14, 34 + (hash % 18), 4, false, true);
                } else {
                    queueBuilding(cx - 10, cz, 19, 24, 58 + (hash % 36), 4, false, true);
                    queueBuilding(cx + 11, cz - 2, 18, 22, 44 + (hash % 24), 0, false, false);
                }
            } else if (gx >= 5 && gz >= 2 && gx < RIVER_GX) {
                queueBuilding(cx - 8, cz - 6, 22, 14, 12 + (hash % 6), 4, true, false);
                queueBuilding(cx + 9, cz + 8, 20, 14, 10 + (hash % 5), 2, false, true);
            } else if (gz <= -10 && gx <= -6) {
                queueBuilding(cx - 10, cz - 10, 14, 12, 8 + (hash % 4), 1, true, false);
                queueBuilding(cx + 10, cz + 8, 13, 12, 7 + (hash % 4), 3, true, false);
                treeTrunkList.push({ x: cx - 10, z: cz + 11 }, { x: cx + 11, z: cz - 11 });
                treeCrownList.push({ x: cx - 10, z: cz + 11 }, { x: cx + 11, z: cz - 11 });
            } else {
                if (!hasEstateHere && hash % 5 === 0) {
                    buildingFootprints.push({ x: cx, z: cz, w: 46, d: 46, isPark: true });
                    for (let tx = -1; tx <= 1; tx += 2) for (let tz = -1; tz <= 1; tz += 2) {
                        treeTrunkList.push({ x: cx + tx * 11, z: cz + tz * 11 });
                        treeCrownList.push({ x: cx + tx * 11, z: cz + tz * 11 });
                    }
                } else {
                    const st1 = (hash % 3) + 1;
                    const st2 = ((hash + 1) % 3) + 1;
                    queueBuilding(cx - 10, cz - 8, 20, 15, 22 + (hash % 18), st1, st1 === 1, true);
                    queueBuilding(cx + 10, cz + 7, 19, 16, 18 + (hash % 16), st2, st2 === 3, hash % 2 === 0);
                }
            }
        }
    }

    // Батчинг всех 50 000+ объектов через InstancedMesh
    const dummy = new THREE.Object3D();

    const swMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(49.5, 0.22, 49.5), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.15 }), sidewalkList.length);
    sidewalkList.forEach((p, idx) => { dummy.position.set(p.x, 0.11, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); swMesh.setMatrixAt(idx, dummy.matrix); });
    scene.add(swMesh);

    const boxUnit = new THREE.BoxGeometry(1, 1, 1);
    instBuckets.forEach((list, sIdx) => {
        if (list.length === 0) return;
        const im = new THREE.InstancedMesh(boxUnit, styles[sIdx], list.length);
        im.castShadow = true; im.receiveShadow = true;
        list.forEach((b, idx) => { dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, b.h, b.d); dummy.updateMatrix(); im.setMatrixAt(idx, dummy.matrix); });
        scene.add(im);
    });

    if (roofList.length > 0) {
        const roofCone = new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4);
        const rm = new THREE.InstancedMesh(roofCone, new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }), roofList.length);
        roofList.forEach((r, idx) => { dummy.position.set(r.x, r.y, r.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(r.w, 3.2, r.d); dummy.updateMatrix(); rm.setMatrixAt(idx, dummy.matrix); });
        scene.add(rm);
    }

    if (treeTrunkList.length > 0) {
        const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.38, 3.0, 6), new THREE.MeshStandardMaterial({ color: 0x3e2723 }), treeTrunkList.length);
        const cm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5, 1), new THREE.MeshStandardMaterial({ color: 0x1b4332 }), treeCrownList.length);
        treeTrunkList.forEach((t, idx) => {
            dummy.position.set(t.x, 1.5, t.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); tm.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(t.x, 3.9, t.z); dummy.updateMatrix(); cm.setMatrixAt(idx, dummy.matrix);
        });
        scene.add(tm, cm);
    }

    // Отрисовка 50 000+ уличных деталей (фонари, плафоны, ограждения, столбики, кондиционеры и неоновые вывески)
    if (lampPoleList.length > 0) {
        const lpMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 5.8, 6), portalSteelMat, lampPoleList.length);
        const lgMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.85, 0.16, 0.28), new THREE.MeshBasicMaterial({ color: 0xfef08a }), lampGlowList.length);
        lampPoleList.forEach((p, idx) => { dummy.position.set(p.x, 2.9, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); lpMesh.setMatrixAt(idx, dummy.matrix); });
        lampGlowList.forEach((p, idx) => { dummy.position.set(p.x, 5.8, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); lgMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(lpMesh, lgMesh);
    }

    if (bollardList.length > 0) {
        const bMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.1, 0.85, 6), portalSteelMat, bollardList.length);
        bollardList.forEach((p, idx) => { dummy.position.set(p.x, 0.62, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); bMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(bMesh);
    }

    if (guardRailList.length > 0) {
        const grMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.12, 0.55, 22), portalSteelMat, guardRailList.length);
        guardRailList.forEach((p, idx) => { dummy.position.set(p.x, 0.52, p.z); dummy.rotation.set(0, p.rot, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); grMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(grMesh);
    }

    if (acUnitList.length > 0) {
        const acMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.45, 0.55, 0.85), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4 }), acUnitList.length);
        acUnitList.forEach((p, idx) => { dummy.position.set(p.x, p.y, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); acMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(acMesh);
    }

    function addNeonSignsBatch(list, hexColor) {
        if (list.length === 0) return;
        const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.72, 0.18), new THREE.MeshBasicMaterial({ color: hexColor }), list.length);
        list.forEach((s, idx) => { dummy.position.set(s.x, s.y, s.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(s.w, 1, 1); dummy.updateMatrix(); sm.setMatrixAt(idx, dummy.matrix); });
        scene.add(sm);
    }
    addNeonSignsBatch(neonSignPinkList, 0xf43f5e);
    addNeonSignsBatch(neonSignCyanList, 0x38bdf8);
    addNeonSignsBatch(neonSignGoldList, 0xfacc15);

    colliders.push({ minX: siteX - 23, maxX: siteX + 23, minZ: siteZ - 23, maxZ: siteZ + 23 });
    buildingFootprints.push({ x: siteX, z: siteZ, w: 46, d: 46, isPark: false });

    return { BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_GX, RIVER_X, RIVER_WIDTH, BRIDGE_GZ_LIST, RING_RADIUS, gasStations, tuningStations, estateMarkers, colliders, roadNodes, trafficLights, buildingFootprints };
}

