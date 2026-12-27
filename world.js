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
    { author: 'Дмитрий', stars: 5, text: 'Приехал за 2 минуты, отлично знает Киклауд-Сити.', tag: 'Быстрая подача' },
    { author: 'Елена', stars: 5, text: 'Приятная поездка и вежливый водитель, спасибо!', tag: 'Вежливость' }
);

let ownedEstateIds = new Array();
let pendingPassiveIncome = 0;
let yandexMusicUrl = 'https://yandex.ru';
let spotifyMusicUrl = 'https://spotify.com';

let gameMode = 'career';
let activeOrder = null;
let savedWaypoint = null;
let missionStage = 'none';
let availableOrders = new Array();
let tripFines = 0;
let lastFineTime = 0;
let trafficCount = 115;
let showFps = false;
let currentGfxPreset = 'high';
let currentSteerType = 'buttons';

const CARS_DB = new Array(
    { id: 'logan',   name: 'Renault Logan',      tariff: 'Эконом',   price: 0,     maxSpd: 34, accel: 20, color: 0xfacc15, grill: 'renault',  owned: true },
    { id: 'rio',     name: 'Kia Rio',            tariff: 'Эконом',   price: 2200,  maxSpd: 36, accel: 22, color: 0xf8fafc, grill: 'kia',      owned: false },
    { id: 'solaris', name: 'Hyundai Solaris',    tariff: 'Эконом',   price: 3200,  maxSpd: 37, accel: 23, color: 0xfacc15, grill: 'hyundai',  owned: false },
    { id: 'octavia', name: 'Skoda Octavia',      tariff: 'Комфорт',  price: 5800,  maxSpd: 42, accel: 27, color: 0xf8fafc, grill: 'skoda',    owned: false },
    { id: 'camry',   name: 'Toyota Camry 3.5',   tariff: 'Комфорт+', price: 9500,  maxSpd: 46, accel: 30, color: 0x1e293b, grill: 'toyota',   owned: false },
    { id: 'sonata',  name: 'Hyundai Sonata',     tariff: 'Комфорт+', price: 11000, maxSpd: 45, accel: 29, color: 0xf8fafc, grill: 'hyundai',  owned: false },
    { id: 'bmw5',    name: 'BMW 530i G30',       tariff: 'Бизнес',   price: 17500, maxSpd: 52, accel: 34, color: 0x0f172a, grill: 'bmw',      owned: false },
    { id: 'audia6',  name: 'Audi A6 Quattro',    tariff: 'Бизнес',   price: 19500, maxSpd: 53, accel: 35, color: 0x334155, grill: 'audi',     owned: false },
    { id: 'eclass',  name: 'Mercedes-Benz E300', tariff: 'Бизнес',   price: 22000, maxSpd: 54, accel: 36, color: 0x090d16, grill: 'mercedes', owned: false },
    { id: 'sclass',  name: 'Mercedes-Benz S500', tariff: 'Премиум',  price: 34000, maxSpd: 60, accel: 41, color: 0x05070c, grill: 'mercedes', owned: false }
);
let activeCarId = 'logan';

const ESTATE_DB = new Array(
    { id: 'house_south',  type: 'Дом',    name: 'Квартира в Южном Квартале',   price: 4500,  income: 180,  desc: 'Уютная квартира + личное парковочное место' },
    { id: 'biz_coffee',   type: 'Бизнес', name: 'Кофейня на Старом Бульваре',  price: 7500,  income: 420,  desc: 'Пассивный доход каждые 60 сек в игре' },
    { id: 'house_park',   type: 'Дом',    name: 'Коттедж в Северном Парке',    price: 12000, income: 600,  desc: 'Загородный дом с гаражом на 2 авто' },
    { id: 'biz_wash',     type: 'Бизнес', name: 'Автомойка и Детейлинг',       price: 16500, income: 950,  desc: 'Стабильный поток клиентов 24/7' },
    { id: 'biz_gas',      type: 'Бизнес', name: 'Сеть АЗС Киклауд Ойл',       price: 25000, income: 1600, desc: 'Высокая прибыль с каждого литра топлива' },
    { id: 'house_city',   type: 'Дом',    name: 'Пентхаус в Киклауд-Сити',     price: 38000, income: 2200, desc: 'Элитные апартаменты в небоскрёбе' },
    { id: 'biz_taxipark', type: 'Бизнес', name: 'Собственный Таксопарк Evo',   price: 55000, income: 3800, desc: 'Доход от работы наёмных водителей на линии' }
);

const BATTLEPASS_DB = new Array(
    { lvl: 1,  freeType: 'money', freeVal: 800,   freeLabel: '800 ₽',         premType: 'coins', premVal: 60,        premLabel: '60 KC' },
    { lvl: 2,  freeType: 'coins', freeVal: 40,    freeLabel: '40 KC',         premType: 'money', premVal: 2500,      premLabel: '2 500 ₽' },
    { lvl: 3,  freeType: 'money', freeVal: 1500,  freeLabel: '1 500 ₽',       premType: 'tune',  premVal: 'tint',    premLabel: 'Тонировка 95%' },
    { lvl: 4,  freeType: 'coins', freeVal: 60,    freeLabel: '60 KC',         premType: 'money', premVal: 4000,      premLabel: '4 000 ₽' },
    { lvl: 5,  freeType: 'money', freeVal: 2500,  freeLabel: '2 500 ₽',       premType: 'tune',  premVal: 'neon',    premLabel: 'Неон днища' },
    { lvl: 6,  freeType: 'coins', freeVal: 80,    freeLabel: '80 KC',         premType: 'money', premVal: 5500,      premLabel: '5 500 ₽' },
    { lvl: 7,  freeType: 'money', freeVal: 3500,  freeLabel: '3 500 ₽',       premType: 'tune',  premVal: 'spoiler', premLabel: 'Карбон-спойлер' },
    { lvl: 8,  freeType: 'coins', freeVal: 100,   freeLabel: '100 KC',        premType: 'money', premVal: 7500,      premLabel: '7 500 ₽' },
    { lvl: 9,  freeType: 'money', freeVal: 5000,  freeLabel: '5 000 ₽',       premType: 'coins', premVal: 180,       premLabel: '180 KC' },
    { lvl: 10, freeType: 'car',   freeVal: 'rio', freeLabel: 'Kia Rio',       premType: 'car',   premVal: 'camry',   premLabel: 'Toyota Camry 3.5' },
    { lvl: 11, freeType: 'coins', freeVal: 120,   freeLabel: '120 KC',        premType: 'money', premVal: 10000,     premLabel: '10 000 ₽' },
    { lvl: 12, freeType: 'money', freeVal: 7000,  freeLabel: '7 000 ₽',       premType: 'coins', premVal: 250,       premLabel: '250 KC' },
    { lvl: 13, freeType: 'coins', freeVal: 150,   freeLabel: '150 KC',        premType: 'money', premVal: 14000,     premLabel: '14 000 ₽' },
    { lvl: 14, freeType: 'money', freeVal: 10000, freeLabel: '10 000 ₽',      premType: 'coins', premVal: 350,       premLabel: '350 KC' },
    { lvl: 15, freeType: 'car',   freeVal: 'octavia', freeLabel: 'Skoda Octavia', premType: 'car', premVal: 'bmw5',  premLabel: 'BMW 530i G30' }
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

const SAVE_KEY = 'kiklaud_taxi_evo_rp_v8';

function saveGameProgress() {
    try {
        const ownedIds = CARS_DB.filter(c => c.owned).map(c => c.id);
        const carColors = {};
        CARS_DB.forEach(c => { carColors[c.id] = c.color; });
        const data = {
            driverName, money, coins, playerXP, bpPremium, bpClaimedFree, bpClaimedPrem,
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
        if (Array.isArray(data.bpClaimedFree)) bpClaimedFree = data.bpClaimedFree;
        if (Array.isArray(data.bpClaimedPrem)) bpClaimedPrem = data.bpClaimedPrem;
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
            CARS_DB.forEach(c => { c.owned = data.ownedIds.includes(c.id) || c.id === 'logan'; });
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
    el._timer = setTimeout(() => { el.style.display = 'none'; }, 2600);
}
// --- КОНЕЦ ЧАСТИ 1/2 WORLD.JS ---
function buildCityEnvironment(scene, renderer) {
    const BLOCK_SIZE = 56;
    const GRID_RADIUS = 12; // 25 x 25 кварталов (1400 x 1400 метров)
    const CELLS = GRID_RADIUS * 2 + 1;
    const CITY_SPAN = BLOCK_SIZE * CELLS;
    const HALF_CITY = CITY_SPAN / 2;
    const RING_RADIUS = 280;

    // 1. ВЫСОКОДЕТАЛИЗИРОВАННЫЙ АСФАЛЬТ, РАЗМЕТКА И ПЕШЕХОДНЫЕ ПЕРЕХОДЫ
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#161b23';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 38000; i++) {
        const v = 18 + Math.floor(Math.random() * 26);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }

    const roadHalf = 148;
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.92)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(roadHalf + 46, 3); ctx.lineTo(1024 - roadHalf - 46, 3);
    ctx.moveTo(roadHalf + 46, 1021); ctx.lineTo(1024 - roadHalf - 46, 1021);
    ctx.moveTo(3, roadHalf + 46); ctx.lineTo(3, 1024 - roadHalf - 46);
    ctx.moveTo(1021, roadHalf + 46); ctx.lineTo(1021, 1024 - roadHalf - 46);
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 250, 252, 0.8)';
    for (let s = roadHalf + 54; s < 1024 - roadHalf - 54; s += 44) {
        ctx.fillRect(s, roadHalf / 2 - 2, 18, 3);
        ctx.fillRect(s, 1024 - roadHalf / 2 - 2, 18, 3);
        ctx.fillRect(roadHalf / 2 - 2, s, 3, 18);
        ctx.fillRect(1024 - roadHalf / 2 - 2, s, 3, 18);
    }

    ctx.fillStyle = 'rgba(248, 250, 252, 0.92)';
    for (let z = 14; z < roadHalf - 12; z += 22) {
        ctx.fillRect(roadHalf + 8, z, 32, 11);
        ctx.fillRect(1024 - roadHalf - 40, z, 32, 11);
        ctx.fillRect(roadHalf + 8, 1024 - roadHalf + z, 32, 11);
        ctx.fillRect(1024 - roadHalf - 40, 1024 - roadHalf + z, 32, 11);

        ctx.fillRect(z, roadHalf + 8, 11, 32);
        ctx.fillRect(z, 1024 - roadHalf - 40, 11, 32);
        ctx.fillRect(1024 - roadHalf + z, roadHalf + 8, 11, 32);
        ctx.fillRect(1024 - roadHalf + z, 1024 - roadHalf - 40, 11, 32);
    }

    ctx.fillStyle = '#334155';
    ctx.fillRect(roadHalf, roadHalf, 1024 - roadHalf * 2, 1024 - roadHalf * 2);

    const groundTex = new THREE.CanvasTexture(c);
    groundTex.wrapS = THREE.RepeatWrapping;
    groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(CELLS, CELLS);
    groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN, CITY_SPAN),
        new THREE.MeshStandardMaterial({ map: groundTex, bumpMap: groundTex, bumpScale: 0.05, roughness: 0.78, metalness: 0.14 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 2. КОЛЬЦЕВАЯ МАГИСТРАЛЬ + 4 РАЗВЯЗКИ-СЪЕЗДЫ С ПОРТАЛАМИ УКАЗАТЕЛЕЙ
    const ringAsphalt = new THREE.Mesh(
        new THREE.RingGeometry(RING_RADIUS - 13, RING_RADIUS + 13, 128).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x141922, roughness: 0.76, metalness: 0.16 })
    );
    ringAsphalt.position.y = 0.03;
    ringAsphalt.receiveShadow = true;
    scene.add(ringAsphalt);

    const ringDivider = new THREE.Mesh(
        new THREE.RingGeometry(RING_RADIUS - 0.35, RING_RADIUS + 0.35, 128).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    ringDivider.position.y = 0.045;
    scene.add(ringDivider);

    new Array(RING_RADIUS - 12.2, RING_RADIUS + 12.2).forEach(edgeR => {
        const edgeLine = new THREE.Mesh(
            new THREE.RingGeometry(edgeR - 0.24, edgeR + 0.24, 128).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0xf8fafc })
        );
        edgeLine.position.y = 0.045;
        scene.add(edgeLine);
    });

    function makeSignBoardTex(titleText) {
        const sc = document.createElement('canvas');
        sc.width = 512; sc.height = 128;
        const sctx = sc.getContext('2d');
        sctx.fillStyle = '#15803d'; sctx.fillRect(0, 0, 512, 128);
        sctx.strokeStyle = '#ffffff'; sctx.lineWidth = 8; sctx.strokeRect(6, 6, 500, 116);
        sctx.fillStyle = '#ffffff'; sctx.font = '900 28px Arial'; sctx.textAlign = 'center';
        sctx.fillText(titleText, 256, 54);
        sctx.fillStyle = '#facc15'; sctx.font = '900 22px Arial';
        sctx.fillText('↙ СЪЕЗД · РАЗВЯЗКА ↘', 256, 98);
        return new THREE.CanvasTexture(sc);
    }

    const rampAsphaltMat = new THREE.MeshStandardMaterial({ color: 0x1e2633, roughness: 0.78 });
    const portalSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 });

    const ringInterchanges = new Array(
        { x: BLOCK_SIZE / 2, z: -RING_RADIUS, rot: 0, label: 'СЕВЕРНЫЙ ПАРК · ЦЕНТР' },
        { x: BLOCK_SIZE / 2, z: RING_RADIUS, rot: Math.PI, label: 'ЮЖНЫЙ КВАРТАЛ · ЦЕНТР' },
        { x: -RING_RADIUS, z: BLOCK_SIZE / 2, rot: Math.PI / 2, label: 'СТАРЫЙ БУЛЬВАР · ЗАПАД' },
        { x: RING_RADIUS, z: BLOCK_SIZE / 2, rot: -Math.PI / 2, label: 'РЕЧНОЙ ПОРТ · ВОСТОК' }
    );

    ringInterchanges.forEach(ic => {
        const icGroup = new THREE.Group();
        icGroup.position.set(ic.x, 0, ic.z);
        icGroup.rotation.y = ic.rot;

        const mainPad = new THREE.Mesh(new THREE.BoxGeometry(34, 0.08, 56), rampAsphaltMat);
        mainPad.position.y = 0.04;
        icGroup.add(mainPad);

        new Array(-18, 18).forEach(sideX => {
            const slipRamp = new THREE.Mesh(new THREE.BoxGeometry(10, 0.08, 42), rampAsphaltMat);
            slipRamp.position.set(sideX, 0.04, 0);
            slipRamp.rotation.y = sideX > 0 ? -0.35 : 0.35;
            icGroup.add(slipRamp);
        });

        new Array(-16, 16).forEach(px => {
            const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 7.2, 10), portalSteelMat);
            pillar.position.set(px, 3.6, 0);
            icGroup.add(pillar);
        });
        const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(33, 0.45, 0.45), portalSteelMat);
        crossBeam.position.set(0, 7.0, 0);
        const signBoard = new THREE.Mesh(
            new THREE.BoxGeometry(11, 2.6, 0.25),
            new THREE.MeshBasicMaterial({ map: makeSignBoardTex(ic.label) })
        );
        signBoard.position.set(0, 6.8, 0);
        icGroup.add(crossBeam, signBoard);
        scene.add(icGroup);
    });

    function makeFacade(baseColor, glassTint, frameColor) {
        const fc = document.createElement('canvas');
        fc.width = 512; fc.height = 1024;
        const fctx = fc.getContext('2d');
        fctx.fillStyle = baseColor; fctx.fillRect(0, 0, 512, 1024);
        fctx.fillStyle = frameColor;
        for (let y = 0; y < 1024; y += 64) fctx.fillRect(0, y, 512, 6);

        const cols = 6, rows = 16, padX = 18, padY = 14;
        const wW = (512 - padX * (cols + 1)) / cols;
        const wH = (1024 - padY * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
                const wx = padX + col * (wW + padX);
                const wy = padY + r * (wH + padY);
                fctx.fillStyle = frameColor;
                fctx.fillRect(wx - 3, wy - 3, wW + 6, wH + 6);
                const lit = ((r * 7 + col * 13) % 6 === 0);
                fctx.fillStyle = lit ? '#fef08a' : glassTint;
                fctx.fillRect(wx, wy, wW, wH);
                fctx.fillStyle = 'rgba(255,255,255,0.18)';
                fctx.fillRect(wx + 4, wy + 4, wW * 0.35, wH - 8);
            }
        }
        const tex = new THREE.CanvasTexture(fc);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        return tex;
    }

    function makeShopfrontTexture(signName, signBg) {
        const sc = document.createElement('canvas');
        sc.width = 512; sc.height = 128;
        const sctx = sc.getContext('2d');
        sctx.fillStyle = '#1e293b'; sctx.fillRect(0, 0, 512, 128);
        sctx.fillStyle = signBg; sctx.fillRect(16, 10, 480, 32);
        sctx.fillStyle = '#ffffff'; sctx.font = '900 20px Arial'; sctx.textAlign = 'center';
        sctx.fillText(signName, 256, 33);
        for (let wx = 22; wx <= 390; wx += 118) {
            sctx.fillStyle = '#fef3c7'; sctx.fillRect(wx, 50, 98, 66);
            sctx.fillStyle = '#f59e0b'; sctx.fillRect(wx + 10, 88, 30, 26);
            sctx.fillStyle = '#38bdf8'; sctx.fillRect(wx + 48, 82, 38, 32);
            sctx.fillStyle = 'rgba(255,255,255,0.45)'; sctx.fillRect(wx + 6, 54, 24, 56);
        }
        return new THREE.CanvasTexture(sc);
    }

    const shopMaterials = new Array(
        new THREE.MeshStandardMaterial({ map: makeShopfrontTexture('ПРОДУКТЫ 24/7 · СУПЕРМАРКЕТ', '#16a34a'), emissive: 0xfef3c7, emissiveIntensity: 0.35 }),
        new THREE.MeshStandardMaterial({ map: makeShopfrontTexture('КОФЕЙНЯ · ПЕКАРНЯ', '#d97706'), emissive: 0xfef3c7, emissiveIntensity: 0.35 }),
        new THREE.MeshStandardMaterial({ map: makeShopfrontTexture('АПТЕКА · ОПТИКА', '#0284c7'), emissive: 0xfef3c7, emissiveIntensity: 0.35 }),
        new THREE.MeshStandardMaterial({ map: makeShopfrontTexture('АВТОЗАПЧАСТИ · ТЮНИНГ', '#7c3aed'), emissive: 0xfef3c7, emissiveIntensity: 0.35 })
    );

    const matCitySkyscraper = new THREE.MeshStandardMaterial({ map: makeFacade('#091326', '#1e40af', '#38bdf8'), metalness: 0.88, roughness: 0.12 });
    const matTowerGlass = new THREE.MeshStandardMaterial({ map: makeFacade('#0b1320', '#1d3557', '#334155'), metalness: 0.85, roughness: 0.14 });
    const matModernConcrete = new THREE.MeshStandardMaterial({ map: makeFacade('#2a323d', '#111827', '#475569'), metalness: 0.35, roughness: 0.52 });
    const matWarmBrick = new THREE.MeshStandardMaterial({ map: makeFacade('#523a32', '#18202c', '#291d1a'), metalness: 0.18, roughness: 0.72 });
    const matBeigeHouse = new THREE.MeshStandardMaterial({ map: makeFacade('#5c5346', '#1e293b', '#332e27'), metalness: 0.15, roughness: 0.75 });

    // 3. ВОСТОЧНАЯ РЕКА И 5 МОСТОВ
    const RIVER_GX = 9;
    const RIVER_X = RIVER_GX * BLOCK_SIZE;
    const RIVER_WIDTH = 36;
    const BRIDGE_GZ_LIST = new Array(-8, -4, 0, 4, 8);

    const riverMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(RIVER_WIDTH, CITY_SPAN),
        new THREE.MeshStandardMaterial({ color: 0x052c44, metalness: 0.94, roughness: 0.08 })
    );
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.position.set(RIVER_X, 0.04, 0);
    scene.add(riverMesh);

    const quayMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72 });
    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.8 });
    const bridgeWalkMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.7 });
    const archSteelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });

    new Array(-1, 1).forEach(side => {
        const qx = RIVER_X + side * (RIVER_WIDTH / 2 + 1);
        for (let gz = -GRID_RADIUS; gz <= GRID_RADIUS; gz++) {
            const zCenter = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
            if (!BRIDGE_GZ_LIST.includes(gz)) {
                const quaySeg = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, BLOCK_SIZE), quayMat);
                quaySeg.position.set(qx, 0.45, zCenter);
                scene.add(quaySeg);
            }
        }
    });

    const archGeo = new THREE.TorusGeometry(19, 0.45, 8, 32, Math.PI);
    BRIDGE_GZ_LIST.forEach(gz => {
        const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
        const bridgeSpan = RIVER_WIDTH + 6;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.44, 14.0), bridgeDeckMat);
        deck.position.set(RIVER_X, 0.22, bz);
        const centerLine = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.04, 0.24), new THREE.MeshBasicMaterial({ color: 0xeab308 }));
        centerLine.position.set(RIVER_X, 0.45, bz);
        scene.add(deck, centerLine);

        new Array(-7.6, 7.6).forEach(zOff => {
            const walk = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.58, 1.6), bridgeWalkMat);
            walk.position.set(RIVER_X, 0.29, bz + zOff);
            const outerZ = bz + zOff + (zOff > 0 ? 0.7 : -0.7);
            const rail = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.85, 0.22), archSteelMat);
            rail.position.set(RIVER_X, 0.82, outerZ);
            const arch = new THREE.Mesh(archGeo, archSteelMat);
            arch.position.set(RIVER_X, 0.44, outerZ);
            scene.add(walk, rail, arch);
        });
    });

    // 4. 6 АЗС СО СТЕЛАМИ ЦЕН + 4 ТОЧКИ СТО ТЮНИНГА
    const gasStations = new Array(
        { x: -BLOCK_SIZE, z: BLOCK_SIZE, name: 'АЗС Киклауд-Сити' },
        { x: -6 * BLOCK_SIZE, z: -6 * BLOCK_SIZE, name: 'АЗС Северный Парк' },
        { x: 4 * BLOCK_SIZE, z: -3 * BLOCK_SIZE, name: 'АЗС Старый Бульвар' },
        { x: -3 * BLOCK_SIZE, z: 7 * BLOCK_SIZE, name: 'АЗС Южный Квартал' },
        { x: 11 * BLOCK_SIZE, z: 2 * BLOCK_SIZE, name: 'АЗС Речной Порт' },
        { x: -9 * BLOCK_SIZE, z: 2 * BLOCK_SIZE, name: 'АЗС Западный Проспект' }
    );

    const tuningStations = new Array(
        { x: 2 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'СТО Киклауд-Сити' },
        { x: -7 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'СТО Старый Бульвар' },
        { x: 6 * BLOCK_SIZE, z: 6 * BLOCK_SIZE, name: 'СТО Южный Квартал' },
        { x: -4 * BLOCK_SIZE, z: -9 * BLOCK_SIZE, name: 'СТО Северный Парк' }
    );

    const roofOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const roofBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 });
    const pumpMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });

    function makePriceTotemTex() {
        const pc = document.createElement('canvas');
        pc.width = 128; pc.height = 256;
        const pctx = pc.getContext('2d');
        pctx.fillStyle = '#0f172a'; pctx.fillRect(0, 0, 128, 256);
        pctx.strokeStyle = '#f97316'; pctx.lineWidth = 8; pctx.strokeRect(4, 4, 120, 248);
        pctx.fillStyle = '#f97316'; pctx.font = '900 22px Arial'; pctx.textAlign = 'center';
        pctx.fillText('KIKLAUD', 64, 38);
        pctx.fillStyle = '#4ade80'; pctx.font = '900 20px monospace';
        pctx.fillText('95: 58.40', 64, 95);
        pctx.fillText('92: 53.90', 64, 140);
        pctx.fillText('ДТ: 64.20', 64, 185);
        return new THREE.CanvasTexture(pc);
    }
    const totemMat = new THREE.MeshBasicMaterial({ map: makePriceTotemTex() });

    gasStations.forEach(gs => {
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 12), roofOrangeMat);
        canopy.position.set(gs.x, 5.2, gs.z);
        scene.add(canopy);
        new Array(-6, 6).forEach(px => new Array(-4, 4).forEach(pz => {
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 5.2, 8), archSteelMat);
            col.position.set(gs.x + px, 2.6, gs.z + pz);
            scene.add(col);
        }));
        const pump = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.8), pumpMat);
        pump.position.set(gs.x, 0.9, gs.z);
        const totem = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.6, 0.5), totemMat);
        totem.position.set(gs.x + 8.5, 2.8, gs.z + 5.5);
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(3.2, 4.2, 24).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })
        );
        ring.position.set(gs.x, 0.25, gs.z + 4.2);
        scene.add(pump, totem, ring);
    });

    tuningStations.forEach(ts => {
        const box = new THREE.Mesh(new THREE.BoxGeometry(16, 5.5, 11), matModernConcrete);
        box.position.set(ts.x, 2.75, ts.z - 2);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(17, 0.8, 13), roofBlueMat);
        roof.position.set(ts.x, 5.8, ts.z - 1.5);
        const zoneRing = new THREE.Mesh(
            new THREE.RingGeometry(3.4, 4.5, 28).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })
        );
        zoneRing.position.set(ts.x, 0.25, ts.z + 6.5);
        scene.add(box, roof, zoneRing);
    });

    // 5. ЗАСТРОЙКА ГОРОДА + РЕАЛИСТИЧНАЯ ДЕТАЛИЗАЦИЯ (ОСТАНОВКИ, ЗНАКИ, ВЕРАНДЫ, ФОНАРИ)
    const colliders = new Array();
    const roadNodes = new Array();
    const trafficLights = new Array();
    const buildingFootprints = new Array();

    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 });
    const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
    const spireMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const lampBulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.92 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.85 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.82 });
    const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const shelterGlassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, metalness: 0.9, roughness: 0.1 });

    function makeRoadSignTex(type) {
        const sc = document.createElement('canvas');
        sc.width = 128; sc.height = 128;
        const sctx = sc.getContext('2d');
        sctx.clearRect(0, 0, 128, 128);
        if (type === '60') {
            sctx.fillStyle = '#ffffff'; sctx.beginPath(); sctx.arc(64, 64, 56, 0, Math.PI * 2); sctx.fill();
            sctx.strokeStyle = '#dc2626'; sctx.lineWidth = 14; sctx.stroke();
            sctx.fillStyle = '#0f172a'; sctx.font = '900 48px Arial'; sctx.textAlign = 'center';
            sctx.fillText('60', 64, 81);
        } else {
            sctx.fillStyle = '#2563eb'; sctx.fillRect(10, 10, 108, 108);
            sctx.strokeStyle = '#ffffff'; sctx.lineWidth = 6; sctx.strokeRect(14, 14, 100, 100);
            sctx.fillStyle = '#ffffff'; sctx.beginPath(); sctx.moveTo(64, 24); sctx.lineTo(104, 100); sctx.lineTo(24, 100); sctx.closePath(); sctx.fill();
            sctx.fillStyle = '#0f172a'; sctx.fillRect(58, 52, 12, 34);
        }
        return new THREE.CanvasTexture(sc);
    }
    const sign60Mat = new THREE.MeshBasicMaterial({ map: makeRoadSignTex('60'), transparent: true, side: THREE.DoubleSide });
    const signPedMat = new THREE.MeshBasicMaterial({ map: makeRoadSignTex('ped'), transparent: true, side: THREE.DoubleSide });

    function getDistrictName(gx, gz, distFromCenter) {
        if (distFromCenter < RING_RADIUS - 18) return 'Киклауд-Сити';
        if (gx >= 8) return 'Речной Порт';
        if (gz <= -6) return 'Северный Парк';
        if (gz >= 6) return 'Южный Квартал';
        return 'Старый Бульвар';
    }

    function addBuildingBox(x, z, w, d, h, mat, hasShopFirstFloor, shopIdx, hasSpire) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        mesh.position.set(x, h / 2 + 0.22, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const roofRim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5), roofTrimMat);
        roofRim.position.set(x, h + 0.5, z);
        scene.add(mesh, roofRim);

        if (hasSpire) {
            const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.5, 18, 8), spireMat);
            spire.position.set(x, h + 9.5, z);
            scene.add(spire);
        }

        if (hasShopFirstFloor) {
            const shopBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 3.6, d + 0.22), shopMaterials[shopIdx % shopMaterials.length]);
            shopBase.position.set(x, 2.02, z);
            scene.add(shopBase);
        }

        colliders.push({ minX: x - w / 2 - 0.5, maxX: x + w / 2 + 0.5, minZ: z - d / 2 - 0.5, maxZ: z + d / 2 + 0.5 });
        buildingFootprints.push({ x, z, w, d, isPark: false });
    }

    for (let gx = -GRID_RADIUS; gx <= GRID_RADIUS; gx++) {
        for (let gz = -GRID_RADIUS; gz <= GRID_RADIUS; gz++) {
            const cx = gx * BLOCK_SIZE;
            const cz = gz * BLOCK_SIZE;
            const distFromCenter = Math.hypot(cx, cz);
            const insideCityCenter = distFromCenter < RING_RADIUS - 18;
            const onRingRoad = Math.abs(distFromCenter - RING_RADIUS) <= 18;
            const areaName = getDistrictName(gx, gz, distFromCenter);

            if (gx < GRID_RADIUS && gz < GRID_RADIUS) {
                const rx = cx + BLOCK_SIZE / 2;
                const rz = cz + BLOCK_SIZE / 2;
                roadNodes.push({ x: rx, z: rz, area: areaName, gx, gz });

                if ((gx + gz) % 2 === 0 && Math.abs(rx - RIVER_X) > 14 && insideCityCenter) {
                    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.4, 8), archSteelMat);
                    pole.position.set(rx - 8.4, 2.2, rz - 8.4);
                    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat);
                    bulb.position.set(rx - 8.4, 4.2, rz - 8.4);
                    scene.add(pole, bulb);
                    trafficLights.push({ mat: bulbMat, x: rx, z: rz, isRed: false });
                } else if ((gx + gz) % 3 === 0 && Math.abs(rx - RIVER_X) > 14) {
                    const lPole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 6.2, 8), archSteelMat);
                    lPole.position.set(rx - 8.8, 3.1, rz - 8.8);
                    const lHead = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.16, 0.28), lampBulbMat);
                    lHead.position.set(rx - 8.4, 6.2, rz - 8.8);
                    scene.add(lPole, lHead);
                }
            }

            if (gx === RIVER_GX || onRingRoad) continue;

            const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(39.4, 0.22, 39.4), sidewalkMat);
            sidewalk.position.set(cx, 0.11, cz);
            sidewalk.receiveShadow = true;
            const curbFrame = new THREE.Mesh(new THREE.BoxGeometry(39.8, 0.16, 39.8), curbMat);
            curbFrame.position.set(cx, 0.08, cz);
            scene.add(curbFrame, sidewalk);

            if (gasStations.some(g => Math.hypot(g.x - cx, g.z - cz) < 12)) continue;
            if (tuningStations.some(t => Math.hypot(t.x - cx, t.z - cz) < 12)) continue;

            const hash = Math.abs(gx * 13 + gz * 19);

            // Автобусные остановки и дорожные знаки
            if (hash % 4 === 1) {
                const stopGroup = new THREE.Group();
                stopGroup.position.set(cx + 18.2, 0.22, cz);
                const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.12, 4.6), archSteelMat);
                roof.position.y = 2.6;
                const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 4.4), shelterGlassMat);
                backWall.position.set(0.7, 1.3, 0);
                const bench = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 3.6), benchWoodMat);
                bench.position.set(0.35, 0.55, 0);
                stopGroup.add(roof, backWall, bench);
                scene.add(stopGroup);

                const sPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.1, 6), archSteelMat);
                sPole.position.set(cx + 18.8, 1.75, cz + 18.8);
                const sPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), (gx + gz) % 2 === 0 ? sign60Mat : signPedMat);
                sPlate.position.set(cx + 18.8, 2.95, cz + 18.8);
                scene.add(sPole, sPlate);
            }

            if (insideCityCenter) {
                if (hash % 5 === 0) {
                    buildingFootprints.push({ x: cx, z: cz, w: 36, d: 36, isPark: true });
                    for (let tx = -1; tx <= 1; tx += 2) {
                        for (let tz = -1; tz <= 1; tz += 2) {
                            const px = cx + tx * 9, pz = cz + tz * 9;
                            const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 2.8, 7), trunkMat);
                            tr.position.set(px, 1.5, pz);
                            const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), leafMat1);
                            cr.position.set(px, 3.7, pz);
                            scene.add(tr, cr);
                        }
                    }
                } else if (hash % 2 === 0) {
                    const hMain = 68 + (hash % 52);
                    addBuildingBox(cx - 4, cz - 3, 21, 22, hMain, matCitySkyscraper, true, hash, true);
                    addBuildingBox(cx + 11, cz + 8, 12, 14, 24 + (hash % 14), matModernConcrete, true, hash + 1, false);
                } else {
                    addBuildingBox(cx - 8, cz + 5, 16, 20, 56 + (hash % 36), matTowerGlass, true, hash + 2, hash % 3 === 0);
                    addBuildingBox(cx + 9, cz - 7, 15, 17, 40 + (hash % 26), matModernConcrete, false, 0, false);
                }
            } else {
                if (hash % 4 === 0) {
                    buildingFootprints.push({ x: cx, z: cz, w: 36, d: 36, isPark: true });
                    for (let tx = -1; tx <= 1; tx += 2) {
                        for (let tz = -1; tz <= 1; tz += 2) {
                            const px = cx + tx * 8, pz = cz + tz * 8;
                            const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 2.6, 7), trunkMat);
                            tr.position.set(px, 1.4, pz);
                            const cr = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1), leafMat2);
                            cr.position.set(px, 3.5, pz);
                            scene.add(tr, cr);
                        }
                    }
                } else {
                    addBuildingBox(cx - 8, cz - 9, 17, 11, 11 + (hash % 7), matWarmBrick, true, hash, false);
                    addBuildingBox(cx + 8, cz + 7, 16, 12, 9 + (hash % 6), matBeigeHouse, true, hash + 1, false);
                    if (hash % 3 !== 0) {
                        addBuildingBox(cx - 9, cz + 8, 11, 12, 8 + (hash % 5), matModernConcrete, true, hash + 2, false);
                    }
                    if (hash % 3 === 0) {
                        const table = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12), benchWoodMat);
                        table.position.set(cx - 17.5, 0.95, cz - 14);
                        const umbrella = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.55, 12), roofOrangeMat);
                        umbrella.position.set(cx - 17.5, 2.45, cz - 14);
                        const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.3, 6), archSteelMat);
                        uPole.position.set(cx - 17.5, 1.35, cz - 14);
                        scene.add(table, umbrella, uPole);
                    }
                }
            }
        }
    }

    return { BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_GX, RIVER_X, RIVER_WIDTH, BRIDGE_GZ_LIST, RING_RADIUS, gasStations, tuningStations, colliders, roadNodes, trafficLights, buildingFootprints };
}

