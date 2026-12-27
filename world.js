let isPlaying = false;
let money = 3500;
let bankDebt = 0;
let fuel = 100.0;
let driverName = 'Водитель #01';
let driverRating = 5.0;
let completedTrips = 0;
let driverReviews = new Array(
    { author: 'Анна', stars: 5, text: 'Очень чистый салон и аккуратное вождение!', tag: 'Комфорт' },
    { author: 'Дмитрий', stars: 5, text: 'Приехал за 2 минуты, знал короткую дорогу через мост.', tag: 'Быстрая подача' },
    { author: 'Елена', stars: 5, text: 'Приятная музыка и вежливый водитель, спасибо!', tag: 'Вежливость' }
);
let gameMode = 'career';
let activeOrder = null;
let missionStage = 'none';
let availableOrders = new Array();
let tripFines = 0;
let lastFineTime = 0;
let trafficCount = 115;
let showFps = false;
let currentGfxPreset = 'high';
let currentSteerType = 'buttons';

const CARS_DB = new Array(
    { id: 'logan',   name: 'Renault Logan',      tariff: 'Эконом',   price: 0,     maxSpd: 34, accel: 21, color: 0xfacc15, grill: 'renault',  owned: true },
    { id: 'rio',     name: 'Kia Rio',            tariff: 'Эконом',   price: 1800,  maxSpd: 36, accel: 23, color: 0xf8fafc, grill: 'kia',      owned: false },
    { id: 'solaris', name: 'Hyundai Solaris',    tariff: 'Эконом',   price: 2600,  maxSpd: 37, accel: 24, color: 0xfacc15, grill: 'hyundai',  owned: false },
    { id: 'octavia', name: 'Skoda Octavia',      tariff: 'Комфорт',  price: 4500,  maxSpd: 42, accel: 28, color: 0xf8fafc, grill: 'skoda',    owned: false },
    { id: 'camry',   name: 'Toyota Camry 3.5',   tariff: 'Комфорт+', price: 7200,  maxSpd: 46, accel: 31, color: 0x1e293b, grill: 'toyota',   owned: false },
    { id: 'sonata',  name: 'Hyundai Sonata',     tariff: 'Комфорт+', price: 8500,  maxSpd: 45, accel: 30, color: 0xf8fafc, grill: 'hyundai',  owned: false },
    { id: 'bmw5',    name: 'BMW 530i G30',       tariff: 'Бизнес',   price: 13000, maxSpd: 52, accel: 35, color: 0x0f172a, grill: 'bmw',      owned: false },
    { id: 'audia6',  name: 'Audi A6 Quattro',    tariff: 'Бизнес',   price: 14500, maxSpd: 53, accel: 36, color: 0x334155, grill: 'audi',     owned: false },
    { id: 'eclass',  name: 'Mercedes-Benz E300', tariff: 'Бизнес',   price: 16500, maxSpd: 54, accel: 37, color: 0x090d16, grill: 'mercedes', owned: false },
    { id: 'sclass',  name: 'Mercedes-Benz S500', tariff: 'Премиум',  price: 25000, maxSpd: 60, accel: 42, color: 0x05070c, grill: 'mercedes', owned: false }
);
let activeCarId = 'logan';

const SAVE_KEY = 'kiklaud_taxi_evo_profile_v3';

function saveGameProgress() {
    try {
        const ownedIds = CARS_DB.filter(c => c.owned).map(c => c.id);
        const carColors = {};
        CARS_DB.forEach(c => { carColors[c.id] = c.color; });
        const data = {
            driverName, money, bankDebt, fuel: Math.round(fuel * 10) / 10,
            driverRating, completedTrips, driverReviews: driverReviews.slice(0, 15),
            activeCarId, ownedIds, carColors,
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
        if (typeof data.bankDebt === 'number') bankDebt = Math.max(0, data.bankDebt);
        if (typeof data.fuel === 'number') fuel = Math.max(5, Math.min(100, data.fuel));
        if (typeof data.driverRating === 'number') driverRating = data.driverRating;
        if (typeof data.completedTrips === 'number') completedTrips = data.completedTrips;
        if (Array.isArray(data.driverReviews) && data.driverReviews.length > 0) driverReviews = data.driverReviews;
        if (Array.isArray(data.ownedIds)) {
            CARS_DB.forEach(c => { c.owned = data.ownedIds.includes(c.id) || c.id === 'logan'; });
        }
        if (data.carColors) {
            CARS_DB.forEach(c => { if (typeof data.carColors[c.id] === 'number') c.color = data.carColors[c.id]; });
        }
        if (typeof data.activeCarId === 'string' && CARS_DB.some(c => c.id === data.activeCarId && c.owned)) {
            activeCarId = data.activeCarId;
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
    document.getElementById('fps-stat-box').style.display = showFps ? 'flex' : 'none';
    document.getElementById('fps-toggle-select').value = showFps ? '1' : '0';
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
    if (window.setGameMode) window.setGameMode(mode);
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
    el._timer = setTimeout(() => { el.style.display = 'none'; }, 2500);
}

function buildCityEnvironment(scene, renderer) {
    const BLOCK_SIZE = 56;
    const GRID_RADIUS = 7;
    const CELLS = GRID_RADIUS * 2 + 1;
    const CITY_SPAN = BLOCK_SIZE * CELLS;
    const HALF_CITY = CITY_SPAN / 2;

    // 1. РЕАЛИСТИЧНЫЙ АСФАЛЬТ + ПРАВИЛЬНЫЕ ПЕШЕХОДНЫЕ ПЕРЕХОДЫ ПЕРЕД ПЕРЕКРЁСТКАМИ
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#1b2028';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 24000; i++) {
        const v = 22 + Math.floor(Math.random() * 20);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
        ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }

    const roadHalf = 148;

    // Двойная жёлтая осевая только по прямым участкам улиц (не заходит на перекрёсток)
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(roadHalf + 46, 3); ctx.lineTo(1024 - roadHalf - 46, 3);
    ctx.moveTo(roadHalf + 46, 1021); ctx.lineTo(1024 - roadHalf - 46, 1021);
    ctx.moveTo(3, roadHalf + 46); ctx.lineTo(3, 1024 - roadHalf - 46);
    ctx.moveTo(1021, roadHalf + 46); ctx.lineTo(1021, 1024 - roadHalf - 46);
    ctx.stroke();

    // Пунктир разделения попутных полос на прямых участках
    ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
    for (let s = roadHalf + 54; s < 1024 - roadHalf - 54; s += 44) {
        ctx.fillRect(s, roadHalf / 2 - 2, 18, 3);
        ctx.fillRect(s, 1024 - roadHalf / 2 - 2, 18, 3);
        ctx.fillRect(roadHalf / 2 - 2, s, 3, 18);
        ctx.fillRect(1024 - roadHalf / 2 - 2, s, 3, 18);
    }

    // ПРАВИЛЬНЫЕ ПЕШЕХОДНЫЕ ПЕРЕХОДЫ («ЗЕБРА») СТРОГО ПЕРЕД ПЕРЕКРЁСТКАМИ + СТОП-ЛИНИИ
    ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
    for (let z = 14; z < roadHalf - 12; z += 22) {
        // Верхняя и нижняя дороги перед перекрёстком
        ctx.fillRect(roadHalf + 8, z, 32, 11);
        ctx.fillRect(1024 - roadHalf - 40, z, 32, 11);
        ctx.fillRect(roadHalf + 8, 1024 - roadHalf + z, 32, 11);
        ctx.fillRect(1024 - roadHalf - 40, 1024 - roadHalf + z, 32, 11);

        // Левая и правая дороги перед перекрёстком
        ctx.fillRect(z, roadHalf + 8, 11, 32);
        ctx.fillRect(z, 1024 - roadHalf - 40, 11, 32);
        ctx.fillRect(1024 - roadHalf + z, roadHalf + 8, 11, 32);
        ctx.fillRect(1024 - roadHalf + z, 1024 - roadHalf - 40, 11, 32);
    }
    // Стоп-линии перед зебрами
    ctx.fillRect(roadHalf + 48, 8, 5, roadHalf - 16);
    ctx.fillRect(1024 - roadHalf - 53, 8, 5, roadHalf - 16);
    ctx.fillRect(roadHalf + 48, 1024 - roadHalf + 8, 5, roadHalf - 16);
    ctx.fillRect(1024 - roadHalf - 53, 1024 - roadHalf + 8, 5, roadHalf - 16);

    // Основание квартала под 3D-тротуар
    ctx.fillStyle = '#334155';
    ctx.fillRect(roadHalf, roadHalf, 1024 - roadHalf * 2, 1024 - roadHalf * 2);

    const groundTex = new THREE.CanvasTexture(c);
    groundTex.wrapS = THREE.RepeatWrapping;
    groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(CELLS, CELLS);
    groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN, CITY_SPAN),
        new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.88, metalness: 0.06 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    function makeFacade(baseColor, glassTint, frameColor) {
        const fc = document.createElement('canvas');
        fc.width = 512; fc.height = 1024;
        const fctx = fc.getContext('2d');
        fctx.fillStyle = baseColor; fctx.fillRect(0, 0, 512, 1024);
        // Межэтажные перекрытия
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
                const lit = ((r * 7 + col * 13) % 7 === 0);
                fctx.fillStyle = lit ? '#fef08a' : glassTint;
                fctx.fillRect(wx, wy, wW, wH);
                // Блик на стекле
                fctx.fillStyle = 'rgba(255,255,255,0.12)';
                fctx.fillRect(wx + 4, wy + 4, wW * 0.35, wH - 8);
            }
        }
        const tex = new THREE.CanvasTexture(fc);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        return tex;
    }

    const matTowerGlass = new THREE.MeshStandardMaterial({ map: makeFacade('#0b1320', '#1d3557', '#334155'), metalness: 0.85, roughness: 0.14 });
    const matModernConcrete = new THREE.MeshStandardMaterial({ map: makeFacade('#2a323d', '#111827', '#475569'), metalness: 0.35, roughness: 0.52 });
    const matWarmBrick = new THREE.MeshStandardMaterial({ map: makeFacade('#4a3731', '#18202c', '#291d1a'), metalness: 0.18, roughness: 0.72 });

    const RIVER_X = 3 * BLOCK_SIZE;
    const RIVER_WIDTH = 36;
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
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

    new Array(-1, 1).forEach(side => {
        const quay = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.1, CITY_SPAN), quayMat);
        quay.position.set(RIVER_X + side * (RIVER_WIDTH / 2 + 1), 0.5, 0);
        scene.add(quay);
    });

    const archGeo = new THREE.TorusGeometry(19, 0.45, 8, 28, Math.PI);
    const cableGeo = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);

    for (let gz = -GRID_RADIUS; gz < GRID_RADIUS; gz++) {
        const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
        const bridgeSpan = RIVER_WIDTH + 6;

        const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.5, 13.0), bridgeDeckMat);
        deck.position.set(RIVER_X, 0.25, bz);
        scene.add(deck);

        const centerLine = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.04, 0.22), new THREE.MeshBasicMaterial({ color: 0xeab308 }));
        centerLine.position.set(RIVER_X, 0.51, bz);
        scene.add(centerLine);

        new Array(-7.2, 7.2).forEach(zOff => {
            const walk = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.65, 1.8), bridgeWalkMat);
            walk.position.set(RIVER_X, 0.32, bz + zOff);
            scene.add(walk);

            const outerZ = bz + zOff + (zOff > 0 ? 0.8 : -0.8);
            const rail = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 1.0, 0.25), archSteelMat);
            rail.position.set(RIVER_X, 0.9, outerZ);
            scene.add(rail);

            const arch = new THREE.Mesh(archGeo, archSteelMat);
            arch.position.set(RIVER_X, 0.5, outerZ);
            scene.add(arch);

            new Array(-14, -10, -6, -2, 2, 6, 10, 14).forEach(vx => {
                const hCable = Math.sqrt(Math.max(0.5, 19 * 19 - vx * vx));
                const cable = new THREE.Mesh(cableGeo, archSteelMat);
                cable.scale.set(1, hCable, 1);
                cable.position.set(RIVER_X + vx, 0.5 + hCable / 2, outerZ);
                scene.add(cable);
            });

            new Array(-12, 0, 12).forEach(lx => {
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 4.2, 8), archSteelMat);
                post.position.set(RIVER_X + lx, 2.5, outerZ);
                const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.2), archSteelMat);
                arm.position.set(RIVER_X + lx, 4.5, outerZ + (zOff > 0 ? -0.5 : 0.5));
                const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.35), lampGlowMat);
                bulb.position.set(RIVER_X + lx, 4.44, outerZ + (zOff > 0 ? -0.9 : 0.9));
                scene.add(post, arm, bulb);
            });
        });
    }

    const gasStations = new Array(
        { x: -BLOCK_SIZE, z: BLOCK_SIZE },
        { x: -3 * BLOCK_SIZE, z: -3 * BLOCK_SIZE },
        { x: 5 * BLOCK_SIZE, z: -2 * BLOCK_SIZE }
    );
    const roofOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const pumpMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });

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
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(3.2, 4.2, 24).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })
        );
        ring.position.set(gs.x, 0.25, gs.z + 4.2);
        scene.add(pump, ring);
    });

    // ЁЛКА НА ПЕРЕКРЁСТКЕ УБРАНА — ЧИСТАЯ РАЗВЯЗКА
    const colliders = new Array();
    const roadNodes = new Array();
    const trafficLights = new Array();
    const parkBlocks = new Array();
    const districtNames = new Array("Тверской проспект", "Арбатская площадь", "Деловой Сити", "Кремлёвская набережная", "Парк Горького", "Ленинградский вокзал", "Садовое кольцо", "Загородное шоссе", "Южный порт");

    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 });
    const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.92 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.85 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.82 });

    for (let gx = -GRID_RADIUS; gx <= GRID_RADIUS; gx++) {
        for (let gz = -GRID_RADIUS; gz <= GRID_RADIUS; gz++) {
            const cx = gx * BLOCK_SIZE;
            const cz = gz * BLOCK_SIZE;
            const isSuburb = Math.abs(gx) >= 5 || Math.abs(gz) >= 5;
            const areaName = isSuburb ? "Пригородное шоссе" : districtNames[Math.abs(gx * 3 + gz * 5) % districtNames.length];

            if (gx < GRID_RADIUS && gz < GRID_RADIUS) {
                const rx = cx + BLOCK_SIZE / 2;
                const rz = cz + BLOCK_SIZE / 2;
                roadNodes.push({ x: rx, z: rz, area: areaName });

                if ((gx + gz) % 2 === 0 && Math.abs(rx - RIVER_X) > 14 && !isSuburb) {
                    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.4, 8), archSteelMat);
                    pole.position.set(rx - 8.4, 2.2, rz - 8.4);
                    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat);
                    bulb.position.set(rx - 8.4, 4.2, rz - 8.4);
                    scene.add(pole, bulb);
                    trafficLights.push({ mat: bulbMat, x: rx, z: rz, isRed: false });
                }
            }

            if (gx === 3) continue;

            // Реалистичный тротуар с бетонным 3D-бордюром по краям
            const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(39.4, 0.22, 39.4), sidewalkMat);
            sidewalk.position.set(cx, 0.11, cz);
            sidewalk.receiveShadow = true;
            const curbFrame = new THREE.Mesh(new THREE.BoxGeometry(39.8, 0.16, 39.8), curbMat);
            curbFrame.position.set(cx, 0.08, cz);
            scene.add(curbFrame, sidewalk);

            if (!isSuburb && (gx + gz) % 2 === 0) {
                new Array(-18.2, 18.2).forEach(lx => {
                    const stPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.5, 6), archSteelMat);
                    stPost.position.set(cx + lx, 2.4, cz + 18.2);
                    const stLamp = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.12, 0.25), lampGlowMat);
                    stLamp.position.set(cx + lx, 4.6, cz + 18.5);
                    scene.add(stPost, stLamp);
                });
            }

            if (gasStations.some(g => Math.hypot(g.x - cx, g.z - cz) < 10)) continue;

            const hash = Math.abs(gx * 11 + gz * 17);
            const archType = isSuburb ? (hash % 2 === 0 ? 3 : 2) : (hash % 4);

            if (archType === 3) {
                parkBlocks.push({ x: cx, z: cz });
                for (let tx = -1; tx <= 1; tx += 2) {
                    for (let tz = -1; tz <= 1; tz += 2) {
                        const px = cx + tx * 9, pz = cz + tz * 9;
                        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.35, 2.8, 7), trunkMat);
                        tr.position.set(px, 1.5, pz);
                        const cr1 = new THREE.Mesh(new THREE.IcosahedronGeometry(2.1, 1), leafMat1);
                        cr1.position.set(px, 3.6, pz);
                        const cr2 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), leafMat2);
                        cr2.position.set(px + 0.6, 4.6, pz - 0.4);
                        scene.add(tr, cr1, cr2);
                    }
                }
                continue;
            }

            if (archType === 0) {
                const rad = 14.5, h = 42 + (hash % 46);
                const tower = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad + 0.6, h, 32), matTowerGlass);
                tower.position.set(cx, h / 2 + 0.22, cz); tower.castShadow = true; tower.receiveShadow = true;
                const crown = new THREE.Mesh(new THREE.CylinderGeometry(rad + 0.35, rad + 0.35, 1.4, 32), roofTrimMat);
                crown.position.set(cx, h + 0.8, cz);
                const hvac = new THREE.Mesh(new THREE.BoxGeometry(8, 2.2, 8), archSteelMat);
                hvac.position.set(cx, h + 1.8, cz);
                scene.add(tower, crown, hvac);
                colliders.push({ minX: cx - rad - 0.8, maxX: cx + rad + 0.8, minZ: cz - rad - 0.8, maxZ: cz + rad + 0.8 });
            } else if (archType === 1) {
                const h1 = 28 + (hash % 18);
                const tier1 = new THREE.Mesh(new THREE.BoxGeometry(31, h1, 31), matModernConcrete);
                tier1.position.set(cx, h1 / 2 + 0.22, cz); tier1.castShadow = true;
                const parapet = new THREE.Mesh(new THREE.BoxGeometry(31.6, 1.1, 31.6), roofTrimMat);
                parapet.position.set(cx, h1 + 0.6, cz);
                const tier2 = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), matModernConcrete);
                tier2.position.set(cx, h1 + 10.22, cz);
                const spire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 14, 12), archSteelMat);
                spire.position.set(cx, h1 + 27, cz);
                scene.add(tier1, parapet, tier2, spire);
                colliders.push({ minX: cx - 16.2, maxX: cx + 16.2, minZ: cz - 16.2, maxZ: cz + 16.2 });
            } else {
                const h = isSuburb ? (10 + (hash % 8)) : (20 + (hash % 16));
                const house = new THREE.Mesh(new THREE.BoxGeometry(30, h, 26), matWarmBrick);
                house.position.set(cx, h / 2 + 0.22, cz); house.castShadow = true;
                const cornice = new THREE.Mesh(new THREE.BoxGeometry(30.8, 0.9, 26.8), roofTrimMat);
                cornice.position.set(cx, h + 0.45, cz);
                const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 20.5, 4.8, 4), archSteelMat);
                roof.rotation.y = Math.PI / 4; roof.position.set(cx, h + 2.8, cz);
                scene.add(house, cornice, roof);
                colliders.push({ minX: cx - 15.8, maxX: cx + 15.8, minZ: cz - 13.8, maxZ: cz + 13.8 });
            }
        }
    }

    return { BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_X, RIVER_WIDTH, gasStations, colliders, roadNodes, trafficLights, parkBlocks };
}
