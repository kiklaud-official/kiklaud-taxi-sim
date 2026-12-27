let isPlaying = false;
let money = 3500;
let bankDebt = 0;
let fuel = 100.0;
let driverName = 'Водитель #01';
let driverRating = 5.0;
let completedTrips = 0;
let driverReviews = new Array(
    { author: 'Анна', stars: 5, text: 'Очень чистый салон и аккуратное вождение!', tag: 'Комфорт' },
    { author: 'Дмитрий', stars: 5, text: 'Приехал за 2 минуты, знал короткую дорогу по МКАД.', tag: 'Быстрая подача' },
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

const SAVE_KEY = 'kiklaud_taxi_evo_profile_v5';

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
    const MKAD_RADIUS = 196;

    // 1. АСФАЛЬТ, РАЗМЕТКА И ПЕШЕХОДНЫЕ ПЕРЕХОДЫ
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#1b2028';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 28000; i++) {
        const v = 22 + Math.floor(Math.random() * 22);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
        ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
    }

    const roadHalf = 148;
    ctx.strokeStyle = 'rgba(234, 179, 8, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(roadHalf + 46, 3); ctx.lineTo(1024 - roadHalf - 46, 3);
    ctx.moveTo(roadHalf + 46, 1021); ctx.lineTo(1024 - roadHalf - 46, 1021);
    ctx.moveTo(3, roadHalf + 46); ctx.lineTo(3, 1024 - roadHalf - 46);
    ctx.moveTo(1021, roadHalf + 46); ctx.lineTo(1021, 1024 - roadHalf - 46);
    ctx.stroke();

    ctx.fillStyle = 'rgba(248, 250, 252, 0.78)';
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
        new THREE.MeshStandardMaterial({ map: groundTex, bumpMap: groundTex, bumpScale: 0.04, roughness: 0.85, metalness: 0.08 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // 2. КОЛЬЦЕВАЯ МАГИСТРАЛЬ (МКАД) + 4 РАЗВЯЗКИ-СЪЕЗДА
    const mkadAsphalt = new THREE.Mesh(
        new THREE.RingGeometry(MKAD_RADIUS - 12, MKAD_RADIUS + 12, 112).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.82, metalness: 0.1 })
    );
    mkadAsphalt.position.y = 0.03;
    mkadAsphalt.receiveShadow = true;
    scene.add(mkadAsphalt);

    const mkadDivider = new THREE.Mesh(
        new THREE.RingGeometry(MKAD_RADIUS - 0.35, MKAD_RADIUS + 0.35, 112).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    mkadDivider.position.y = 0.045;
    scene.add(mkadDivider);

    new Array(MKAD_RADIUS - 11.4, MKAD_RADIUS + 11.4).forEach(edgeR => {
        const edgeLine = new THREE.Mesh(
            new THREE.RingGeometry(edgeR - 0.22, edgeR + 0.22, 112).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0xf8fafc })
        );
        edgeLine.position.y = 0.045;
        scene.add(edgeLine);
    });

    // 4 плавных съезда-развязки на МКАД (Север, Юг, Запад, Восток)
    const mkadExits = new Array(
        { x: BLOCK_SIZE / 2, z: -MKAD_RADIUS, rot: 0 },
        { x: BLOCK_SIZE / 2, z: MKAD_RADIUS, rot: Math.PI },
        { x: -MKAD_RADIUS, z: BLOCK_SIZE / 2, rot: Math.PI / 2 },
        { x: MKAD_RADIUS, z: BLOCK_SIZE / 2, rot: -Math.PI / 2 }
    );
    const rampMat = new THREE.MeshStandardMaterial({ color: 0x1e2530, roughness: 0.84 });
    mkadExits.forEach(ex => {
        const rampDeck = new THREE.Mesh(new THREE.BoxGeometry(24, 0.08, 34), rampMat);
        rampDeck.position.set(ex.x, 0.04, ex.z);
        rampDeck.rotation.y = ex.rot;
        scene.add(rampDeck);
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
                const lit = ((r * 7 + col * 13) % 7 === 0);
                fctx.fillStyle = lit ? '#fef08a' : glassTint;
                fctx.fillRect(wx, wy, wW, wH);
                fctx.fillStyle = 'rgba(255,255,255,0.14)';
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
        new THREE.MeshStandardMaterial({ map: makeShopfrontTexture('ЭЛЕКТРОНИКА · САЛОН СВЯЗИ', '#7c3aed'), emissive: 0xfef3c7, emissiveIntensity: 0.35 })
    );

    const matTowerGlass = new THREE.MeshStandardMaterial({ map: makeFacade('#0b1320', '#1d3557', '#334155'), metalness: 0.85, roughness: 0.14 });
    const matModernConcrete = new THREE.MeshStandardMaterial({ map: makeFacade('#2a323d', '#111827', '#475569'), metalness: 0.35, roughness: 0.52 });
    const matWarmBrick = new THREE.MeshStandardMaterial({ map: makeFacade('#523a32', '#18202c', '#291d1a'), metalness: 0.18, roughness: 0.72 });
    const matBeigeHouse = new THREE.MeshStandardMaterial({ map: makeFacade('#5c5346', '#1e293b', '#332e27'), metalness: 0.15, roughness: 0.75 });

    // 3. РЕКА И ВСЕГО 3 КАПИТАЛЬНЫХ МОСТА (БЕЗ «ПАЛОК» И БЕЗ ЛИШНИХ МОСТОВ)
    const RIVER_X = 3 * BLOCK_SIZE;
    const RIVER_WIDTH = 36;
    const BRIDGE_GZ_LIST = new Array(-4, 0, 4); // Всего 3 моста: Северный, Центральный, Южный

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

    // Гранитные набережные вдоль реки (разрываются в местах 3 мостов, чтобы не торчали перед въездом)
    new Array(-1, 1).forEach(side => {
        const qx = RIVER_X + side * (RIVER_WIDTH / 2 + 1);
        for (let gz = -GRID_RADIUS; gz <= GRID_RADIUS; gz++) {
            const zCenter = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
            const isBridgeHere = BRIDGE_GZ_LIST.includes(gz);
            if (!isBridgeHere) {
                const quaySeg = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.95, BLOCK_SIZE), quayMat);
                quaySeg.position.set(qx, 0.45, zCenter);
                scene.add(quaySeg);
            }
        }
    });

    // Строим только 3 чистых современных моста без вертикальных тросов-палок
    const archGeo = new THREE.TorusGeometry(19, 0.45, 8, 32, Math.PI);
    BRIDGE_GZ_LIST.forEach(gz => {
        const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
        const bridgeSpan = RIVER_WIDTH + 6;

        const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.44, 14.0), bridgeDeckMat);
        deck.position.set(RIVER_X, 0.22, bz);
        scene.add(deck);

        const centerLine = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.04, 0.24), new THREE.MeshBasicMaterial({ color: 0xeab308 }));
        centerLine.position.set(RIVER_X, 0.45, bz);
        scene.add(centerLine);

        new Array(-7.6, 7.6).forEach(zOff => {
            const walk = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.58, 1.6), bridgeWalkMat);
            walk.position.set(RIVER_X, 0.29, bz + zOff);
            scene.add(walk);

            const outerZ = bz + zOff + (zOff > 0 ? 0.7 : -0.7);
            const rail = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.85, 0.22), archSteelMat);
            rail.position.set(RIVER_X, 0.82, outerZ);
            scene.add(rail);

            const arch = new THREE.Mesh(archGeo, archSteelMat);
            arch.position.set(RIVER_X, 0.44, outerZ);
            scene.add(arch);
        });
    });

    // 4. АЗС (ЗАПРАВКИ)
    const gasStations = new Array(
        { x: -BLOCK_SIZE, z: BLOCK_SIZE, name: 'АЗС Центр' },
        { x: -4 * BLOCK_SIZE, z: -4 * BLOCK_SIZE, name: 'АЗС Север-Запад' },
        { x: 5 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'АЗС Восток' },
        { x: -2 * BLOCK_SIZE, z: 5 * BLOCK_SIZE, name: 'АЗС Юг' }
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

    // 5. ЗАСТРОЙКА: НЕБОСКРЁБЫ ВНУТРИ МКАД, ЖИЛЫЕ ДОМА И МАГАЗИНЫ ЗА МКАД
    const colliders = new Array();
    const roadNodes = new Array();
    const trafficLights = new Array();
    const buildingFootprints = new Array();

    const insideNames = new Array("Москва-Сити", "Тверская", "Новый Арбат", "Кремлёвская набережная", "Садовое кольцо", "Цветной бульвар");
    const outsideNames = new Array("Спальный район", "Южное Бутово", "Митино", "Ясенево", "Пригородное шоссе", "Лесной квартал");

    const sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 });
    const roofTrimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.92 });
    const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.85 });
    const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x2d6a4f, roughness: 0.82 });

    function addBuildingBox(x, z, w, d, h, mat, hasShopFirstFloor, shopIdx) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        mesh.position.set(x, h / 2 + 0.22, z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;

        const roofRim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.7, d + 0.5), roofTrimMat);
        roofRim.position.set(x, h + 0.5, z);
        scene.add(mesh, roofRim);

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
            const insideMkad = distFromCenter < MKAD_RADIUS - 16;
            const onMkadRing = Math.abs(distFromCenter - MKAD_RADIUS) <= 18;
            const areaName = insideMkad
                ? insideNames[Math.abs(gx * 3 + gz * 5) % insideNames.length]
                : outsideNames[Math.abs(gx * 5 + gz * 3) % outsideNames.length];

            if (gx < GRID_RADIUS && gz < GRID_RADIUS) {
                const rx = cx + BLOCK_SIZE / 2;
                const rz = cz + BLOCK_SIZE / 2;
                roadNodes.push({ x: rx, z: rz, area: areaName });

                if ((gx + gz) % 2 === 0 && Math.abs(rx - RIVER_X) > 14 && insideMkad) {
                    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.4, 8), archSteelMat);
                    pole.position.set(rx - 8.4, 2.2, rz - 8.4);
                    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat);
                    bulb.position.set(rx - 8.4, 4.2, rz - 8.4);
                    scene.add(pole, bulb);
                    trafficLights.push({ mat: bulbMat, x: rx, z: rz, isRed: false });
                }
            }

            if (gx === 3 || onMkadRing) continue;

            const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(39.4, 0.22, 39.4), sidewalkMat);
            sidewalk.position.set(cx, 0.11, cz);
            sidewalk.receiveShadow = true;
            const curbFrame = new THREE.Mesh(new THREE.BoxGeometry(39.8, 0.16, 39.8), curbMat);
            curbFrame.position.set(cx, 0.08, cz);
            scene.add(curbFrame, sidewalk);

            if (gasStations.some(g => Math.hypot(g.x - cx, g.z - cz) < 12)) continue;

            const hash = Math.abs(gx * 13 + gz * 19);

            if (insideMkad) {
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
                    const hMain = 52 + (hash % 44);
                    addBuildingBox(cx - 4, cz - 3, 21, 22, hMain, matTowerGlass, true, hash);
                    addBuildingBox(cx + 11, cz + 8, 12, 14, 18 + (hash % 12), matModernConcrete, true, hash + 1);
                } else {
                    addBuildingBox(cx - 8, cz + 5, 16, 20, 44 + (hash % 32), matTowerGlass, true, hash + 2);
                    addBuildingBox(cx + 9, cz - 7, 15, 17, 34 + (hash % 24), matModernConcrete, false, 0);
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
                    addBuildingBox(cx - 8, cz - 9, 17, 11, 11 + (hash % 7), matWarmBrick, true, hash);
                    addBuildingBox(cx + 8, cz + 7, 16, 12, 9 + (hash % 6), matBeigeHouse, true, hash + 1);
                    if (hash % 3 !== 0) {
                        addBuildingBox(cx - 9, cz + 8, 11, 12, 8 + (hash % 5), matModernConcrete, true, hash + 2);
                    }
                }
            }
        }
    }

    return { BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_X, RIVER_WIDTH, BRIDGE_GZ_LIST, MKAD_RADIUS, gasStations, colliders, roadNodes, trafficLights, buildingFootprints };
}
