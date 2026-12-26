// --- 0. ГЛОБАЛЬНЫЕ ОБРАБОТЧИКИ КНОПОК ---
let isPlaying = false;
let money = 3500;
let fuel = 100.0;
let gameMode = 'career';
let activeOrder = null;
let missionStage = 'none';
let availableOrders = [];
let tripFines = 0;
let lastFineTime = 0;
let trafficCount = 24;

window.enterGame = function(mode) {
    initAudio();
    isPlaying = true;
    document.getElementById('title-overlay').classList.add('hidden');
    document.getElementById('hud-layer').classList.add('active');
    if (window.setGameMode) window.setGameMode(mode);
};

window.returnToTitle = function() {
    isPlaying = false;
    if (window.closeGameModal) window.closeGameModal();
    document.getElementById('hud-layer').classList.remove('active');
    document.getElementById('title-overlay').classList.remove('hidden');
};

window.openSettingsFromTitle = function(tab) {
    if (window.openGameModal) window.openGameModal(tab);
};

// --- 1. АВТОПАРК ИЗ 10 РЕАЛЬНЫХ МАРОК ТАКСИ ---
const CARS_DB = [
    { id: 'logan',   name: 'Renault Logan',         tariff: 'Эконом',   price: 0,     maxSpd: 34, accel: 21, color: 0xeab308, owned: true },
    { id: 'rio',     name: 'Kia Rio',               tariff: 'Эконом',   price: 1800,  maxSpd: 36, accel: 23, color: 0xf8fafc, owned: false },
    { id: 'solaris', name: 'Hyundai Solaris',       tariff: 'Эконом',   price: 2600,  maxSpd: 37, accel: 24, color: 0xeab308, owned: false },
    { id: 'octavia', name: 'Skoda Octavia',         tariff: 'Комфорт',  price: 4500,  maxSpd: 42, accel: 28, color: 0xf8fafc, owned: false },
    { id: 'camry',   name: 'Toyota Camry 3.5',      tariff: 'Комфорт+', price: 7200,  maxSpd: 46, accel: 31, color: 0x1e293b, owned: false },
    { id: 'sonata',  name: 'Hyundai Sonata',        tariff: 'Комфорт+', price: 8500,  maxSpd: 45, accel: 30, color: 0xf8fafc, owned: false },
    { id: 'bmw5',    name: 'BMW 530i G30',          tariff: 'Бизнес',   price: 13000, maxSpd: 52, accel: 35, color: 0x0f172a, owned: false },
    { id: 'audia6',  name: 'Audi A6 Quattro',       tariff: 'Бизнес',   price: 14500, maxSpd: 53, accel: 36, color: 0x334155, owned: false },
    { id: 'eclass',  name: 'Mercedes-Benz E300',    tariff: 'Бизнес',   price: 16500, maxSpd: 54, accel: 37, color: 0x090d16, owned: false },
    { id: 'sclass',  name: 'Mercedes-Benz S500',    tariff: 'Премиум',  price: 25000, maxSpd: 60, accel: 42, color: 0x05070c, owned: false }
];
let activeCarId = 'logan';

// --- 2. ЗВУКОВОЙ ДВИЖОК ---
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
    el._timer = setTimeout(() => { el.style.display = 'none'; }, 2500);
}

// --- 3. АВТОЗАГРУЗЧИК THREE.JS И ЗАПУСК 3D-МИРА ---
function loadThreeScript(url) {
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = url;
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
    });
}

(async function startEngine() {
    if (typeof THREE === 'undefined') {
        const mirrors = [
            "https:" + "jsdelivr.net",
            "https:" + "unpkg.com",
            "https:" + "cloudflare.com"
        ];
        for (let i = 0; i < mirrors.length; i++) {
            try {
                await loadThreeScript(mirrors[i]);
                if (typeof THREE !== 'undefined') break;
            } catch (e) {}
        }
    }
    if (typeof THREE !== 'undefined') initWorld();
})();

function initWorld() {
    const canvas = document.getElementById('game-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new THREE.Scene();

    function createSkyTexture(topHex, midHex, botHex) {
        const c = document.createElement('canvas');
        c.width = 32; c.height = 256;
        const ctx = c.getContext('2d');
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, topHex); g.addColorStop(0.55, midHex); g.addColorStop(1, botHex);
        ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 256);
        return new THREE.CanvasTexture(c);
    }

    const skyPresets = [
        { top: '#0f1c38', mid: '#2c4975', bot: '#d97736', fog: 0x3b4863, sunCol: 0xffd6a5, sunInt: 1.55, hemiInt: 0.9 },
        { top: '#03060f', mid: '#091124', bot: '#162440', fog: 0x091124, sunCol: 0x7dd3fc, sunInt: 0.5, hemiInt: 0.45 },
        { top: '#1d4ed8', mid: '#60a5fa', bot: '#dbeafe', fog: 0x93c5fd, sunCol: 0xffffff, sunInt: 1.85, hemiInt: 1.15 }
    ];

    scene.background = new THREE.Color(skyPresets[0].fog);
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(1200, 24, 16),
        new THREE.MeshBasicMaterial({ map: createSkyTexture(skyPresets[0].top, skyPresets[0].mid, skyPresets[0].bot), side: THREE.BackSide, depthWrite: false, fog: false })
    );
    scene.add(skyDome);
    scene.fog = new THREE.FogExp2(skyPresets[0].fog, 0.0018);

    const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 1300);

    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, skyPresets[0].hemiInt);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(skyPresets[0].sunCol, skyPresets[0].sunInt);
    dirLight.position.set(130, 210, 100);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    const d = 145;
    dirLight.shadow.camera.left = -d; dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d; dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    const BLOCK_SIZE = 56;
    const GRID_RADIUS = 7;
    const CITY_SPAN = BLOCK_SIZE * (GRID_RADIUS * 2 + 1);
    const HALF_CITY = CITY_SPAN / 2;

    function createSharpAsphaltTexture() {
        const c = document.createElement('canvas');
        c.width = 1024; c.height = 1024;
        const ctx = c.getContext('2d');

        ctx.fillStyle = '#1b2028';
        ctx.fillRect(0, 0, 1024, 1024);
        for (let i = 0; i < 14000; i++) {
            const v = 22 + Math.floor(Math.random() * 18);
            ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
            ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 2, 2);
        }

        ctx.fillStyle = 'rgba(10, 12, 18, 0.3)';
        ctx.fillRect(0, 32, 1024, 46); ctx.fillRect(0, 946, 1024, 46);
        ctx.fillRect(32, 0, 46, 1024); ctx.fillRect(946, 0, 46, 1024);

        const margin = 144;
        ctx.fillStyle = '#64748b';
        ctx.beginPath(); ctx.roundRect(margin - 6, margin - 6, 1024 - (margin - 6) * 2, 1024 - (margin - 6) * 2, 48); ctx.fill();

        ctx.fillStyle = '#475569';
        ctx.beginPath(); ctx.roundRect(margin, margin, 1024 - margin * 2, 1024 - margin * 2, 42); ctx.fill();

        ctx.fillStyle = '#1a3629';
        ctx.beginPath(); ctx.roundRect(margin + 26, margin + 26, 1024 - (margin + 26) * 2, 1024 - (margin + 26) * 2, 30); ctx.fill();

        ctx.strokeStyle = 'rgba(234, 179, 8, 0.85)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(margin, 5); ctx.lineTo(1024 - margin, 5);
        ctx.moveTo(5, margin); ctx.lineTo(5, 1024 - margin);
        ctx.stroke();

        ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
        for (let s = 24; s < margin * 2 - 24; s += 28) {
            ctx.fillRect(s, margin + 12, 14, 42);
            ctx.fillRect(margin + 12, s, 42, 14);
        }

        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(GRID_RADIUS * 2 + 1, GRID_RADIUS * 2 + 1);
        tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
        return tex;
    }

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN + 500, CITY_SPAN + 500),
        new THREE.MeshStandardMaterial({ map: createSharpAsphaltTexture(), roughness: 0.84, metalness: 0.08 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    function createFacadeTexture(baseColor, glassTint) {
        const c = document.createElement('canvas');
        c.width = 256; c.height = 512;
        const ctx = c.getContext('2d');
        ctx.fillStyle = baseColor; ctx.fillRect(0, 0, 256, 512);
        const cols = 6, rows = 14, padX = 12, padY = 10;
        const wW = (256 - padX * (cols + 1)) / cols;
        const wH = (512 - padY * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
                const x = padX + col * (wW + padX);
                const y = padY + r * (wH + padY);
                ctx.fillStyle = ((r * 7 + col * 13) % 5 === 0) ? '#fde68a' : glassTint;
                ctx.fillRect(x, y, wW, wH);
            }
        }
        const tex = new THREE.CanvasTexture(c);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        return tex;
    }

    const matTowerGlass = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#16263e', '#254875'), metalness: 0.65, roughness: 0.22 });
    const matModernConcrete = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#2b3545', '#172030'), roughness: 0.6 });
    const matWarmBrick = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#473630', '#1a2232'), roughness: 0.72 });

    const RIVER_X = 3 * BLOCK_SIZE;
    const RIVER_WIDTH = 30;
    const riverMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(RIVER_WIDTH, CITY_SPAN + 500),
        new THREE.MeshStandardMaterial({ color: 0x073b5c, metalness: 0.9, roughness: 0.12 })
    );
    riverMesh.rotation.x = -Math.PI / 2;
    riverMesh.position.set(RIVER_X, 0.04, 0);
    scene.add(riverMesh);

    const quayMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x2d3646, roughness: 0.8 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.6, roughness: 0.35 });
    const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });

    [-1, 1].forEach(side => {
        const quay = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, CITY_SPAN + 300), quayMat);
        quay.position.set(RIVER_X + side * (RIVER_WIDTH / 2 + 1), 0.4, 0);
        scene.add(quay);
    });

    for (let gz = -GRID_RADIUS; gz < GRID_RADIUS; gz++) {
        const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(RIVER_WIDTH + 6, 0.5, 15.5), bridgeDeckMat);
        deck.position.set(RIVER_X, 0.25, bz);
        scene.add(deck);
        [-7.4, 7.4].forEach(zOff => {
            const rail = new THREE.Mesh(new THREE.BoxGeometry(RIVER_WIDTH + 6, 0.85, 0.35), railMat);
            rail.position.set(RIVER_X, 0.75, bz + zOff);
            scene.add(rail);
            [-8, 8].forEach(lx => {
                const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 3.6, 8), railMat);
                post.position.set(RIVER_X + lx, 2.2, bz + zOff);
                const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.25), lampGlowMat);
                bulb.position.set(RIVER_X + lx, 4.0, bz + zOff * 0.92);
                scene.add(post, bulb);
            });
        });
    }

    const gasStations = [
        { x: -BLOCK_SIZE, z: BLOCK_SIZE },
        { x: -3 * BLOCK_SIZE, z: -3 * BLOCK_SIZE },
        { x: 5 * BLOCK_SIZE, z: -2 * BLOCK_SIZE }
    ];
    const roofOrangeMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 });
    const pumpMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });

    gasStations.forEach(gs => {
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 12), roofOrangeMat);
        canopy.position.set(gs.x, 5.2, gs.z);
        scene.add(canopy);
        [-6, 6].forEach(px => [-4, 4].forEach(pz => {
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 5.2, 8), railMat);
            col.position.set(gs.x + px, 2.6, gs.z + pz);
            scene.add(col);
        }));
        const pump = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.8), pumpMat);
        pump.position.set(gs.x, 0.9, gs.z);
        const ring = new THREE.Mesh(
            new THREE.RingGeometry(3.2, 4.2, 24).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })
        );
        ring.position.set(gs.x, 0.07, gs.z + 3.2);
        scene.add(pump, ring);
    });

    const ROUND_X = -BLOCK_SIZE / 2;
    const ROUND_Z = -BLOCK_SIZE / 2;
    const roundaboutIsland = new THREE.Mesh(
        new THREE.CylinderGeometry(11.5, 12, 0.5, 32),
        new THREE.MeshStandardMaterial({ color: 0x1c3d2e, roughness: 0.85 })
    );
    roundaboutIsland.position.set(ROUND_X, 0.25, ROUND_Z);
    const monumentBase = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.8, 3.2, 16), quayMat);
    monumentBase.position.set(ROUND_X, 1.8, ROUND_Z);
    const monumentSpire = new THREE.Mesh(
        new THREE.ConeGeometry(1.3, 13, 16),
        new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.8, roughness: 0.25 })
    );
    monumentSpire.position.set(ROUND_X, 9.8, ROUND_Z);
    scene.add(roundaboutIsland, monumentBase, monumentSpire);

    const colliders = [{ minX: ROUND_X - 12, maxX: ROUND_X + 12, minZ: ROUND_Z - 12, maxZ: ROUND_Z + 12 }];
    const roadNodes = [];
    const trafficLights = [];
    const districtNames = ["Тверской проспект", "Арбатская площадь", "Деловой Сити", "Кремлёвская набережная", "Парк Горького", "Ленинградский вокзал", "Садовое кольцо", "Загородное шоссе", "Южный порт"];

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x453020, roughness: 0.9 });
    const crownMat = new THREE.MeshStandardMaterial({ color: 0x1a4d2e, roughness: 0.88 });

    for (let gx = -GRID_RADIUS; gx <= GRID_RADIUS; gx++) {
        for (let gz = -GRID_RADIUS; gz <= GRID_RADIUS; gz++) {
            const cx = gx * BLOCK_SIZE;
            const cz = gz * BLOCK_SIZE;
            const isSuburb = Math.abs(gx) >= 5 || Math.abs(gz) >= 5;
            const areaName = isSuburb ? "Пригородное шоссе" : districtNames[Math.abs(gx * 3 + gz * 5) % districtNames.length];

            if (gx < GRID_RADIUS && gz < GRID_RADIUS) {
                const rx = cx + BLOCK_SIZE / 2;
                const rz = cz + BLOCK_SIZE / 2;
                if (Math.hypot(rx - ROUND_X, rz - ROUND_Z) > 16) {
                    roadNodes.push({ x: rx, z: rz, area: areaName });
                }
                if ((gx + gz) % 2 === 0 && Math.abs(rx - RIVER_X) > 14 && !isSuburb) {
                    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.4, 8), railMat);
                    pole.position.set(rx - 8.2, 2.2, rz - 8.2);
                    const bulbMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
                    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), bulbMat);
                    bulb.position.set(rx - 8.2, 4.2, rz - 8.2);
                    scene.add(pole, bulb);
                    trafficLights.push({ mat: bulbMat, x: rx, z: rz, isRed: false });
                }
            }

            if (gx === 3) continue;
            if (gasStations.some(g => Math.hypot(g.x - cx, g.z - cz) < 10)) continue;

            const hash = Math.abs(gx * 11 + gz * 17);
            const archType = isSuburb ? (hash % 2 === 0 ? 3 : 2) : (hash % 4);

            if (archType === 3) {
                for (let tx = -1; tx <= 1; tx += 2) {
                    for (let tz = -1; tz <= 1; tz += 2) {
                        const px = cx + tx * 8, pz = cz + tz * 8;
                        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 2.6, 6), trunkMat);
                        tr.position.set(px, 1.3, pz);
                        const cr = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 1), crownMat);
                        cr.position.set(px, 3.6, pz);
                        scene.add(tr, cr);
                    }
                }
                continue;
            }

            if (archType === 0) {
                const rad = 14, h = 38 + (hash % 42);
                const tower = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad + 0.8, h, 24), matTowerGlass);
                tower.position.set(cx, h / 2, cz); tower.castShadow = true; tower.receiveShadow = true;
                scene.add(tower);
                colliders.push({ minX: cx - rad - 1, maxX: cx + rad + 1, minZ: cz - rad - 1, maxZ: cz + rad + 1 });
            } else if (archType === 1) {
                const h1 = 26 + (hash % 16);
                const tier1 = new THREE.Mesh(new THREE.BoxGeometry(30, h1, 30), matModernConcrete);
                tier1.position.set(cx, h1 / 2, cz); tier1.castShadow = true;
                const tier2 = new THREE.Mesh(new THREE.BoxGeometry(19, 18, 19), matModernConcrete);
                tier2.position.set(cx, h1 + 9, cz);
                const spire = new THREE.Mesh(new THREE.ConeGeometry(1.2, 12, 8), railMat);
                spire.position.set(cx, h1 + 24, cz);
                scene.add(tier1, tier2, spire);
                colliders.push({ minX: cx - 16, maxX: cx + 16, minZ: cz - 16, maxZ: cz + 16 });
            } else {
                const h = isSuburb ? (9 + (hash % 8)) : (18 + (hash % 16));
                const house = new THREE.Mesh(new THREE.BoxGeometry(28, h, 24), matWarmBrick);
                house.position.set(cx, h / 2, cz); house.castShadow = true;
                const roof = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 19.2, 4.5, 4), railMat);
                roof.rotation.y = Math.PI / 4; roof.position.set(cx, h + 2.25, cz);
                scene.add(house, roof);
                colliders.push({ minX: cx - 15, maxX: cx + 15, minZ: cz - 13, maxZ: cz + 13 });
            }
        }
    }
// --- КОНЕЦ ЧАСТИ 1 ---
    // --- 4. АВТОМОБИЛЬ И ПОЛНЫЙ 3D-САЛОН СОВРЕМЕННОГО АВТО ---
    const carGroup = new THREE.Group();
    carGroup.position.set(BLOCK_SIZE / 2 + 3.2, 0, BLOCK_SIZE / 2);
    scene.add(carGroup);

    const lowerShape = new THREE.Shape();
    lowerShape.moveTo(-2.28, 0.30); lowerShape.lineTo(-2.24, 0.94);
    lowerShape.lineTo(1.22, 0.96); lowerShape.lineTo(2.24, 0.80); lowerShape.lineTo(2.30, 0.30);
    lowerShape.closePath();

    const lowerGeo = new THREE.ExtrudeGeometry(lowerShape, { depth: 1.78, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.12, bevelThickness: 0.12 });
    lowerGeo.translate(0, 0, -0.89); lowerGeo.rotateY(-Math.PI / 2);

    const bodyMat = new THREE.MeshStandardMaterial({ color: CARS_DB[0].color, metalness: 0.55, roughness: 0.22 });
    const chassis = new THREE.Mesh(lowerGeo, bodyMat);
    chassis.castShadow = true;
    carGroup.add(chassis);

    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-1.72, 0.94); cabinShape.lineTo(-1.05, 1.46);
    cabinShape.lineTo(0.45, 1.48); cabinShape.lineTo(1.18, 0.95);
    cabinShape.closePath();

    const cabinGeo = new THREE.ExtrudeGeometry(cabinShape, { depth: 1.54, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.08, bevelThickness: 0.08 });
    cabinGeo.translate(0, 0, -0.77); cabinGeo.rotateY(-Math.PI / 2);

    const glassMat = new THREE.MeshStandardMaterial({ color: 0x070b14, metalness: 0.92, roughness: 0.08 });
    const cabinGlass = new THREE.Mesh(cabinGeo, glassMat);
    carGroup.add(cabinGlass);

    const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 1.46), bodyMat);
    roofPanel.position.set(0, 1.53, -0.30);
    carGroup.add(roofPanel);

    const trimMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.65 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.06, 0.24), trimMat);
    spoiler.position.set(0, 1.05, -2.18);
    carGroup.add(spoiler);

    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xf0f9ff });
    const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    const leftTurnMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
    const rightTurnMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });

    [-0.66, 0.66].forEach(lx => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.14, 0.1), headLightMat);
        hl.position.set(lx, 0.68, 2.38);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.08), brakeLightMat);
        tl.position.set(lx, 0.78, -2.36);
        carGroup.add(hl, tl);
    });

    const ltFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.1), leftTurnMat);
    ltFront.position.set(0.88, 0.68, 2.37);
    const ltRear = ltFront.clone(); ltRear.position.set(0.92, 0.78, -2.35);

    const rtFront = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.1), rightTurnMat);
    rtFront.position.set(-0.88, 0.68, 2.37);
    const rtRear = rtFront.clone(); rtRear.position.set(-0.92, 0.78, -2.35);
    carGroup.add(ltFront, ltRear, rtFront, rtRear);

    let blinkerState = 'none';
    window.toggleBlinker = function(mode) {
        blinkerState = (blinkerState === mode) ? 'none' : mode;
        document.getElementById('blink-l').classList.toggle('active', blinkerState === 'left' || blinkerState === 'hazard');
        document.getElementById('blink-r').classList.toggle('active', blinkerState === 'right' || blinkerState === 'hazard');
        document.getElementById('blink-h').classList.toggle('active', blinkerState === 'hazard');
    };

    const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.74, 0.18, 0.30),
        new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.85 })
    );
    taxiSign.position.set(0, 1.64, -0.25);
    carGroup.add(taxiSign);

    // --- ПОЛНЫЙ ДЕТАЛИЗИРОВАННЫЙ 3D-САЛОН (ВИД ОТ 1-ГО ЛИЦА) ---
    const cockpitGroup = new THREE.Group();
    cockpitGroup.visible = false;

    const dashBase = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.34, 0.56), trimMat);
    dashBase.position.set(0, 0.94, 0.78);
    cockpitGroup.add(dashBase);

    const clusterHood = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.22), leatherMat);
    clusterHood.position.set(0.40, 1.14, 0.68);
    const digitalCluster = new THREE.Mesh(
        new THREE.PlaneGeometry(0.40, 0.11),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9 })
    );
    digitalCluster.position.set(0.40, 1.13, 0.568);
    digitalCluster.rotation.y = Math.PI;
    cockpitGroup.add(clusterHood, digitalCluster);

    const screenFrame = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.20, 0.04), trimMat);
    screenFrame.position.set(-0.02, 1.16, 0.66);
    screenFrame.rotation.y = 0.18;
    const screenDisplay = new THREE.Mesh(
        new THREE.PlaneGeometry(0.33, 0.17),
        new THREE.MeshBasicMaterial({ color: 0x1e293b })
    );
    screenDisplay.position.set(-0.02, 1.16, 0.638);
    screenDisplay.rotation.y = Math.PI + 0.18;
    cockpitGroup.add(screenFrame, screenDisplay);

    const centerTunnel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.1), leatherMat);
    centerTunnel.position.set(0, 0.74, 0.25);
    const gearKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.14, 10), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8 }));
    gearKnob.position.set(0, 0.91, 0.38);
    cockpitGroup.add(centerTunnel, gearKnob);

    [-0.76, 0.76].forEach(px => {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.08), leatherMat);
        pillar.position.set(px, 1.24, 0.68);
        pillar.rotation.x = -0.58;
        cockpitGroup.add(pillar);
    });
    const rearViewMirror = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.04), trimMat);
    rearViewMirror.position.set(0, 1.42, 0.56);
    cockpitGroup.add(rearViewMirror);

    const steeringGroup = new THREE.Group();
    steeringGroup.position.set(0.40, 1.08, 0.46);
    steeringGroup.rotation.x = -0.36;

    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.024, 10, 24), trimMat);
    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.04, 14).rotateX(Math.PI / 2), leatherMat);
    const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.032, 0.02), trimMat);
    const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.17, 0.02), trimMat);
    spokeV.position.y = -0.09;
    steeringGroup.add(wheelRim, wheelHub, spokeH, spokeV);
    cockpitGroup.add(steeringGroup);

    carGroup.add(cockpitGroup);

    const wheels = [];
    const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.32, 22).rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82 });
    const rimGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.34, 16).rotateZ(Math.PI / 2);
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.18 });

    [[-1.0, 0.42, 1.4], [1.0, 0.42, 1.4], [-1.0, 0.42, -1.4], [1.0, 0.42, -1.4]].forEach(pos => {
        const wGroup = new THREE.Group();
        wGroup.add(new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
        wGroup.position.set(...pos);
        carGroup.add(wGroup); wheels.push(wGroup);
    });
    window.paintCar = function(hex) { bodyMat.color.setHex(hex); };

    // --- 5. ПАССАЖИР И УМНЫЙ ТРАФИК С НАСТРОЙКОЙ ПЛОТНОСТИ ---
    const passengerGroup = new THREE.Group();
    const pTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.85, 10), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    pTorso.position.y = 0.95;
    const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.20, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfed7aa }));
    pHead.position.y = 1.58;
    const pLegs = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.55, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    pLegs.position.y = 0.28;
    passengerGroup.add(pTorso, pHead, pLegs);
    passengerGroup.visible = false;
    scene.add(passengerGroup);
    let passengerAnim = null;

    const trafficCars = [];
    const pedestrians = [];
    const tColors = [0x64748b, 0x1d4ed8, 0xb91c1c, 0xe2e8f0, 0x0f766e, 0xd97706, 0x475569];

    for (let i = 0; i < 42; i++) {
        const tGroup = new THREE.Group();
        const tBrakeMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
        const tTail = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.08), tBrakeMat);
        tTail.position.set(0, 0.78, -2.35);
        tGroup.add(
            new THREE.Mesh(lowerGeo, new THREE.MeshStandardMaterial({ color: tColors[i % tColors.length], metalness: 0.5, roughness: 0.25 })),
            new THREE.Mesh(cabinGeo, glassMat),
            tTail
        );
        tGroup.scale.set(0.95, 0.95, 0.95);

        const axis = i % 2 === 0 ? 'x' : 'z';
        const dir = i % 4 < 2 ? 1 : -1;
        const laneOffset = dir * 3.2;
        const roadIndex = ((i % 13) - 6) * BLOCK_SIZE + BLOCK_SIZE / 2;

        if (axis === 'x') {
            tGroup.position.set(((i * 47) % 660) - 330, 0, roadIndex + laneOffset);
            tGroup.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
            tGroup.position.set(roadIndex - laneOffset, 0, ((i * 53) % 660) - 330);
            tGroup.rotation.y = dir > 0 ? 0 : Math.PI;
        }
        scene.add(tGroup);
        trafficCars.push({ mesh: tGroup, brakeMat: tBrakeMat, axis, dir, baseSpd: 12 + (i % 4), curSpd: 12 });
    }

    const pedShirtColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7];
    for (let p = 0; p < 32; p++) {
        const ped = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.8, 8), new THREE.MeshStandardMaterial({ color: pedShirtColors[p % pedShirtColors.length] }));
        body.position.y = 0.85;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfed7aa }));
        head.position.y = 1.42;
        const legs = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.45, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
        legs.position.y = 0.22;
        ped.add(body, head, legs);

        const gx = ((p % 11) - 5) * BLOCK_SIZE + 15.5;
        const gz = ((Math.floor(p / 3) % 11) - 5) * BLOCK_SIZE + 15.5;
        ped.position.set(gx, 0, gz);
        scene.add(ped);
        pedestrians.push({ mesh: ped, axis: p % 2 === 0 ? 'x' : 'z', dir: p % 4 < 2 ? 1 : -1, spd: 1.8 + (p % 3) * 0.4, phase: p });
    }

    window.setTrafficDensity = function(val) {
        trafficCount = parseInt(val, 10) || 0;
        trafficCars.forEach((t, idx) => { t.mesh.visible = idx < trafficCount; });
        pedestrians.forEach((p, idx) => { p.mesh.visible = trafficCount > 0 && idx < trafficCount; });
    };
    window.setTrafficDensity(trafficCount);

    // --- 6. ЗАКАЗЫ И НАВИГАТОР ---
    const markerGeo = new THREE.RingGeometry(2.3, 3.6, 32).rotateX(-Math.PI / 2);
    const markerMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide });
    const targetMarker = new THREE.Mesh(markerGeo, markerMat);
    targetMarker.position.y = 0.08;
    targetMarker.visible = false;
    scene.add(targetMarker);

    const gpsLineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]);
    const gpsLineMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, linewidth: 3 });
    const gpsLine = new THREE.Line(gpsLineGeo, gpsLineMat);
    gpsLine.visible = false;
    scene.add(gpsLine);

    const clients = ["Алексей", "Мария", "Дмитрий", "Елена", "Артём", "София", "Максим", "Виктория"];

    function generateOrders() {
        availableOrders = [];
        const curCar = CARS_DB.find(c => c.id === activeCarId);
        const rankMap = { 'Эконом': 1, 'Комфорт': 2, 'Комфорт+': 3, 'Бизнес': 4, 'Премиум': 5 };
        const curRank = rankMap[curCar.tariff] || 1;

        for (let i = 0; i < 4; i++) {
            const pNode = roadNodes[Math.floor(Math.random() * roadNodes.length)];
            let dNode;
            do { dNode = roadNodes[Math.floor(Math.random() * roadNodes.length)]; }
            while (Math.hypot(dNode.x - pNode.x, dNode.z - pNode.z) < 110);

            const dist = Math.round(Math.hypot(dNode.x - pNode.x, dNode.z - pNode.z) * 3);
            const tariffs = ['Эконом', 'Комфорт', 'Бизнес', 'Премиум'];
            const tariff = tariffs[i % tariffs.length];
            const mult = tariff === 'Премиум' ? 2.8 : (tariff === 'Бизнес' ? 2.1 : (tariff === 'Комфорт' ? 1.5 : 1.0));
            const reward = Math.round((320 + dist * 0.55) * mult);

            availableOrders.push({
                client: clients[(i + Math.floor(Math.random() * 6)) % clients.length],
                tariff, pickup: pNode, dropoff: dNode, dist, reward,
                locked: (rankMap[tariff] > curRank)
            });
        }
        document.getElementById('orders-badge').textContent = availableOrders.length;
        renderPhoneOrders();
    }

    function renderPhoneOrders() {
        const box = document.getElementById('phone-orders-list');
        if (activeOrder) {
            box.innerHTML = `
                <div class="job-item" style="border-color:#f59e0b;">
                    <div style="font-size:11px; color:#f59e0b; font-weight:800;">${activeOrder.tariff} · В ПУТИ</div>
                    <div style="font-weight:800; font-size:14px; margin:3px 0;">${activeOrder.client}</div>
                    <div style="font-size:11px; color:#94a3b8;">${activeOrder.pickup.area} → ${activeOrder.dropoff.area}</div>
                    <div style="font-weight:800; color:#4ade80; margin-top:4px;">${activeOrder.reward} ₽</div>
                    <button class="job-btn" style="background:#ef4444; color:#fff;" onclick="cancelOrder()">Отменить заказ</button>
                </div>`;
            return;
        }
        box.innerHTML = availableOrders.map((o, idx) => `
            <div class="job-item">
                <div style="display:flex; justify-content:space-between;">
                    <span style="font-size:11px; font-weight:800; color:#38bdf8;">${o.tariff}</span>
                    <strong style="color:#4ade80; font-size:13px;">${o.reward} ₽</strong>
                </div>
                <div style="font-weight:700; font-size:13px;">${o.client} · ${o.dist} м</div>
                <div style="font-size:11px; color:#94a3b8;">${o.pickup.area} → ${o.dropoff.area}</div>
                ${o.locked
                    ? `<button class="job-btn" style="background:#334155; color:#94a3b8;" disabled>Нужен класс ${o.tariff}</button>`
                    : `<button class="job-btn" onclick="acceptOrder(${idx})">Принять заказ</button>`}
            </div>
        `).join('');
    }

    window.togglePhone = function() { document.getElementById('driver-phone').classList.toggle('open'); };
    window.acceptOrder = function(idx) {
        initAudio();
        activeOrder = availableOrders[idx];
        tripFines = 0; missionStage = 'pickup';
        targetMarker.visible = true; gpsLine.visible = true;
        markerMat.color.setHex(0x22c55e); gpsLineMat.color.setHex(0x38bdf8);
        targetMarker.position.set(activeOrder.pickup.x, 0.08, activeOrder.pickup.z);
        passengerGroup.position.set(activeOrder.pickup.x + 2.8, 0, activeOrder.pickup.z + 2.8);
        passengerGroup.visible = true;
        document.getElementById('mission-text').textContent = `ПОСАДКА: ${activeOrder.client.toUpperCase()} (${activeOrder.pickup.area})`;
        document.getElementById('driver-phone').classList.remove('open');
        renderPhoneOrders();
    };

    window.cancelOrder = function() {
        activeOrder = null; missionStage = 'none';
        targetMarker.visible = false; gpsLine.visible = false; passengerGroup.visible = false;
        document.getElementById('mission-text').textContent = 'ОТКРОЙТЕ ЗАКАЗЫ СПРАВА СВЕРХУ';
        generateOrders();
    };
    generateOrders();

    // --- 7. МОДАЛЬНЫЕ ОКНА, ГАРАЖ И НАСТРОЙКИ ---
    window.openGameModal = function(tab) { document.getElementById('main-modal').classList.add('open'); switchModalTab(tab || 'modes'); };
    window.closeGameModal = function() { document.getElementById('main-modal').classList.remove('open'); };
    window.switchModalTab = function(tab) {
        document.querySelectorAll('.m-sec').forEach(el => el.style.display = 'none');
        document.getElementById('msec-' + tab).style.display = 'block';
        document.querySelectorAll('.t-btn').forEach(b => b.classList.remove('active'));
        document.getElementById('mtab-' + tab).classList.add('active');
        if (tab === 'garage') renderGarage();
    };

    window.setGameMode = function(mode) {
        gameMode = mode;
        document.querySelectorAll('#msec-modes .opt-card').forEach(el => el.classList.remove('selected'));
        document.getElementById('mode-' + mode).classList.add('selected');
        activeOrder = null; passengerGroup.visible = false;
        if (mode === 'freeroam') {
            missionStage = 'none'; targetMarker.visible = false; gpsLine.visible = false;
            document.getElementById('mission-text').textContent = 'СВОБОДНАЯ ЕЗДА ПО ГОРОДУ И ШОССЕ';
        } else if (mode === 'timeattack') {
            spawnNextCheckpoint();
        } else {
            missionStage = 'none'; targetMarker.visible = false; gpsLine.visible = false;
            document.getElementById('mission-text').textContent = 'ОТКРОЙТЕ ЗАКАЗЫ СПРАВА СВЕРХУ';
        }
        closeGameModal();
    };

    function spawnNextCheckpoint() {
        missionStage = 'checkpoint';
        const cp = roadNodes[Math.floor(Math.random() * roadNodes.length)];
        targetMarker.visible = true; gpsLine.visible = true;
        markerMat.color.setHex(0x38bdf8);
        targetMarker.position.set(cp.x, 0.08, cp.z);
        document.getElementById('mission-text').textContent = 'ЧЕКПОИНТ: СЛЕДУЙТЕ ПО ЛИНИИ GPS (+300 ₽)';
    }

    function renderGarage() {
        document.getElementById('cars-list').innerHTML = CARS_DB.map(c => `
            <div class="opt-card ${c.id === activeCarId ? 'selected' : ''}" onclick="selectOrBuyCar('${c.id}')">
                <div>
                    <strong>${c.name}</strong> <span style="font-size:11px; color:#38bdf8;">[${c.tariff}]</span>
                    <div style="font-size:11px; color:#94a3b8;">Макс. скорость: ${Math.round(c.maxSpd * 3.4)} км/ч</div>
                </div>
                <div style="font-weight:800; color:${c.owned ? '#4ade80' : '#f59e0b'};">
                    ${c.id === activeCarId ? 'В ГАРАЖЕ' : (c.owned ? 'ВЫБРАТЬ' : c.price + ' ₽')}
                </div>
            </div>
        `).join('');
    }

    window.selectOrBuyCar = function(id) {
        const car = CARS_DB.find(c => c.id === id);
        if (!car) return;
        if (!car.owned) {
            if (money < car.price) { showToast('НЕДОСТАТОЧНО СРЕДСТВ'); return; }
            money -= car.price; car.owned = true;
            document.getElementById('hud-money').textContent = money.toLocaleString('ru-RU') + ' ₽';
        }
        activeCarId = id;
        bodyMat.color.setHex(car.color);
        renderGarage(); generateOrders();
    };

    window.applyGraphicsPreset = function(preset) {
        document.querySelectorAll('#msec-settings .opt-card').forEach(b => b.classList.toggle('selected', b.dataset.preset === preset));
        const dpr = window.devicePixelRatio || 1;
        if (preset === 'ultra') {
            renderer.setPixelRatio(Math.min(dpr, 2)); renderer.shadowMap.enabled = true; camera.far = 1300; scene.fog.density = 0.0016;
        } else if (preset === 'high') {
            renderer.setPixelRatio(Math.min(dpr, 1.5)); renderer.shadowMap.enabled = true; camera.far = 1100; scene.fog.density = 0.0020;
        } else if (preset === 'medium') {
            renderer.setPixelRatio(1.0); renderer.shadowMap.enabled = false; camera.far = 900; scene.fog.density = 0.0028;
        } else {
            renderer.setPixelRatio(0.75); renderer.shadowMap.enabled = false; camera.far = 750; scene.fog.density = 0.0038;
        }
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    };
    applyGraphicsPreset('high');

    let steerInputVal = 0;
    window.changeSteerType = function(t) {
        document.getElementById('buttons-steer').style.display = t === 'buttons' ? 'flex' : 'none';
        document.getElementById('wheel-ctrl').style.display = t === 'wheel' ? 'block' : 'none';
    };
    const wheelEl = document.getElementById('wheel-ctrl');
    wheelEl.addEventListener('pointermove', e => {
        if (e.buttons !== 1 && e.pointerType === 'mouse') return;
        const r = wheelEl.getBoundingClientRect();
        const norm = Math.max(-1, Math.min(1, -(e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
        steerInputVal = norm; wheelEl.style.transform = `rotate(${-norm * 90}deg)`;
    });
    wheelEl.addEventListener('pointerup', () => { steerInputVal = 0; wheelEl.style.transform = 'rotate(0deg)'; });

    const input = { gas: false, brake: false, left: false, right: false };
    function bindBtn(id, k) {
        const el = document.getElementById(id);
        const set = v => { initAudio(); input[k] = v; el.classList.toggle('pressed', v); };
        el.addEventListener('pointerdown', e => { e.preventDefault(); set(true); });
        el.addEventListener('pointerup', () => set(false));
        el.addEventListener('pointerleave', () => set(false));
        el.addEventListener('pointercancel', () => set(false));
    }
    bindBtn('btn-gas', 'gas'); bindBtn('btn-brake', 'brake');
    bindBtn('btn-left', 'left'); bindBtn('btn-right', 'right');

    window.addEventListener('keydown', e => {
        initAudio();
        if (e.code === 'KeyW' || e.code === 'ArrowUp') input.gas = true;
        if (e.code === 'KeyS' || e.code === 'ArrowDown') input.brake = true;
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
        if (e.code === 'KeyH') playHorn();
    });
    window.addEventListener('keyup', e => {
        if (e.code === 'KeyW' || e.code === 'ArrowUp') input.gas = false;
        if (e.code === 'KeyS' || e.code === 'ArrowDown') input.brake = false;
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
    });

    let timeMode = 0;
    window.cycleTimeOfDay = function() {
        timeMode = (timeMode + 1) % 3;
        const sp = skyPresets[timeMode];
        skyDome.material.map = createSkyTexture(sp.top, sp.mid, sp.bot);
        skyDome.material.needsUpdate = true;
        scene.background.setHex(sp.fog); scene.fog.color.setHex(sp.fog);
        dirLight.color.setHex(sp.sunCol); dirLight.intensity = sp.sunInt; hemiLight.intensity = sp.hemiInt;
    };

    let camMode = 0;
    window.cycleCamera = function() {
        camMode = (camMode + 1) % 3;
        cockpitGroup.visible = (camMode === 1);
        cabinGlass.visible = (camMode !== 1);
        roofPanel.visible = (camMode !== 1);
    };

    // --- 8. ГЛАВНЫЙ ИГРОВОЙ ЦИКЛ ---
    let speed = 0, heading = 0, steerAngle = 0;
    const mapCanvas = document.getElementById('minimap');
    const mctx = mapCanvas.getContext('2d');
    let lastTime = performance.now(), frames = 0, fpsAcc = 0;

    function issueFine(reason, now) {
        if (now - lastFineTime < 4500) return;
        lastFineTime = now; tripFines++;
        money = Math.max(0, money - 250);
        document.getElementById('hud-money').textContent = money.toLocaleString('ru-RU') + ' ₽';
        showToast(`ШТРАФ ПДД (${reason.toUpperCase()}): -250 ₽`);
    }

    function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        frames++; fpsAcc += dt;
        if (fpsAcc >= 0.5) {
            document.getElementById('hud-fps').textContent = Math.round(frames / fpsAcc);
            frames = 0; fpsAcc = 0;
        }

        const blinkOn = Math.floor(now / 380) % 2 === 0;
        leftTurnMat.color.setHex((blinkOn && (blinkerState === 'left' || blinkerState === 'hazard')) ? 0xf59e0b : 0x451a03);
        rightTurnMat.color.setHex((blinkOn && (blinkerState === 'right' || blinkerState === 'hazard')) ? 0xf59e0b : 0x451a03);

        const phase = Math.floor(now / 6500) % 2;
        trafficLights.forEach((tl, idx) => {
            const red = (idx + phase) % 2 !== 0;
            tl.isRed = red;
            tl.mat.color.setHex(red ? 0xef4444 : 0x22c55e);
        });

        if (trafficCount > 0) {
            for (let i = 0; i < trafficCount; i++) {
                const tc = trafficCars[i];
                let targetSpd = tc.baseSpd;

                const dxPlayer = carGroup.position.x - tc.mesh.position.x;
                const dzPlayer = carGroup.position.z - tc.mesh.position.z;
                if (tc.axis === 'x' && Math.abs(dzPlayer) < 3.2 && dxPlayer * tc.dir > 0 && dxPlayer * tc.dir < 16) targetSpd = 0;
                if (tc.axis === 'z' && Math.abs(dxPlayer) < 3.2 && dzPlayer * tc.dir > 0 && dzPlayer * tc.dir < 16) targetSpd = 0;

                if (targetSpd > 0) {
                    for (let j = 0; j < trafficCount; j++) {
                        if (i === j) continue;
                        const other = trafficCars[j];
                        const dx = other.mesh.position.x - tc.mesh.position.x;
                        const dz = other.mesh.position.z - tc.mesh.position.z;
                        if (tc.axis === 'x' && Math.abs(dz) < 3.0 && dx * tc.dir > 0 && dx * tc.dir < 14) { targetSpd = 0; break; }
                        if (tc.axis === 'z' && Math.abs(dx) < 3.0 && dz * tc.dir > 0 && dz * tc.dir < 14) { targetSpd = 0; break; }
                    }
                }

                if (targetSpd > 0) {
                    for (let k = 0; k < trafficLights.length; k++) {
                        const tl = trafficLights[k];
                        if (!tl.isRed) continue;
                        const dxl = tl.x - tc.mesh.position.x;
                        const dzl = tl.z - tc.mesh.position.z;
                        if (tc.axis === 'x' && Math.abs(dzl) < 8 && dxl * tc.dir > 4 && dxl * tc.dir < 14) { targetSpd = 0; break; }
                        if (tc.axis === 'z' && Math.abs(dxl) < 8 && dzl * tc.dir > 4 && dzl * tc.dir < 14) { targetSpd = 0; break; }
                    }
                }

                tc.curSpd += (targetSpd - tc.curSpd) * Math.min(1, dt * 5);
                tc.brakeMat.color.setHex(tc.curSpd < tc.baseSpd * 0.5 ? 0xef4444 : 0x7f1d1d);
                tc.mesh.position[tc.axis] += tc.dir * tc.curSpd * dt;

                if (Math.abs(tc.mesh.position[tc.axis]) > HALF_CITY - 20) {
                    tc.dir *= -1;
                    tc.mesh.rotation.y += Math.PI;
                }
            }

            for (let pIdx = 0; pIdx < Math.min(trafficCount, pedestrians.length); pIdx++) {
                const p = pedestrians[pIdx];
                p.mesh.position[p.axis] += p.dir * p.spd * dt;
                p.mesh.position.y = Math.abs(Math.sin(now * 0.008 + p.phase)) * 0.08;
                if (Math.abs(p.mesh.position[p.axis]) > HALF_CITY - 30) p.dir *= -1;
            }
        }

        if (!isPlaying) {
            const orbitAng = now * 0.00045;
            camera.position.set(carGroup.position.x + Math.sin(orbitAng) * 7.8, 3.1, carGroup.position.z + Math.cos(orbitAng) * 7.8);
            camera.lookAt(carGroup.position.x, 1.1, carGroup.position.z);
            renderer.render(scene, camera);
            return;
        }

        if (passengerAnim) {
            passengerAnim.progress += dt * 1.4;
            const t = Math.min(1, passengerAnim.progress);
            passengerGroup.position.x = passengerAnim.startX + (passengerAnim.endX - passengerAnim.startX) * t;
            passengerGroup.position.z = passengerAnim.startZ + (passengerAnim.endZ - passengerAnim.startZ) * t;
            passengerGroup.position.y = Math.abs(Math.sin(t * Math.PI * 6)) * 0.14;
            if (t >= 1) {
                const cb = passengerAnim.onDone;
                passengerAnim = null;
                cb();
            }
        }

        const carSpec = CARS_DB.find(c => c.id === activeCarId);
        const hasFuel = fuel > 0.1;

        if (input.gas && hasFuel && !passengerAnim) {
            speed += carSpec.accel * dt;
            fuel = Math.max(0, fuel - dt * 0.4);
        } else if (input.brake && !passengerAnim) {
            speed -= 34 * dt;
        } else {
            speed *= Math.pow(0.24, dt);
        }

        brakeLightMat.color.setHex(input.brake ? 0xef4444 : 0x991b1b);
        document.getElementById('hud-fuel').textContent = Math.ceil(fuel) + '%';

        const rpmRatio = Math.min(1, Math.abs(speed) / carSpec.maxSpd);
        document.getElementById('rpm-fill').style.width = (12 + rpmRatio * 88) + '%';

        if (engineOsc && engineGain && soundEnabled) {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            engineOsc.frequency.setTargetAtTime(46 + rpmRatio * 95 + (input.gas ? 14 : 0), audioCtx.currentTime, 0.06);
            engineGain.gain.setTargetAtTime(0.035 + rpmRatio * 0.045, audioCtx.currentTime, 0.06);
        }

        speed = Math.max(-13, Math.min(carSpec.maxSpd, speed));
        if (Math.abs(speed) < 0.05 && !input.gas && !input.brake) speed = 0;

        const btnSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
        const rawSteer = btnSteer !== 0 ? btnSteer : steerInputVal;
        steerAngle += (rawSteer * 0.55 - steerAngle) * Math.min(1, dt * 10);

        if (Math.abs(speed) > 0.2) {
            heading += steerAngle * 2.35 * dt * (speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(speed) / 8);
        }

        const nextX = carGroup.position.x + Math.sin(heading) * speed * dt;
        const nextZ = carGroup.position.z + Math.cos(heading) * speed * dt;

        let inRiver = false;
        if (Math.abs(nextX - RIVER_X) < RIVER_WIDTH / 2 - 1.2) {
            let onBridge = false;
            for (let gz = -GRID_RADIUS; gz < GRID_RADIUS; gz++) {
                const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
                if (Math.abs(nextZ - bz) < 7.2) { onBridge = true; break; }
            }
            if (!onBridge) inRiver = true;
        }

        let hit = inRiver || Math.abs(nextX) > HALF_CITY - 6 || Math.abs(nextZ) > HALF_CITY - 6;
        if (!hit) {
            for (let i = 0; i < colliders.length; i++) {
                const c = colliders[i];
                if (nextX > c.minX && nextX < c.maxX && nextZ > c.minZ && nextZ < c.maxZ) { hit = true; break; }
            }
        }
        if (!hit) { carGroup.position.x = nextX; carGroup.position.z = nextZ; }
        else {
            if (Math.abs(speed) > 8) issueFine('ДТП', now);
            speed = -speed * 0.35;
        }

        carGroup.rotation.y = heading;
        chassis.rotation.z = -steerAngle * (speed / carSpec.maxSpd) * 0.1;
        steeringGroup.rotation.z = -steerAngle * 2.6;
        wheels.forEach((w, idx) => { w.rotation.x += speed * dt * 2.2; if (idx < 2) w.rotation.y = steerAngle * 0.5; });

        const kmh = Math.round(Math.abs(speed) * 3.4);
        document.getElementById('speed-val').textContent = kmh;
        document.getElementById('gear-val').textContent = speed < -0.2 ? 'R' : (kmh === 0 ? 'P' : 'D');

        gasStations.forEach(gs => {
            if (Math.hypot(carGroup.position.x - gs.x, carGroup.position.z - (gs.z + 3.2)) < 4.5 && kmh < 8 && fuel < 99) {
                const cost = Math.round((100 - fuel) * 3);
                if (money >= cost) {
                    money -= cost; fuel = 100;
                    document.getElementById('hud-money').textContent = money.toLocaleString('ru-RU') + ' ₽';
                    showToast(`БАК ЗАПРАВЛЕН ДО 100% (-${cost} ₽)`, true);
                }
            }
        });

        if (trafficCount > 0 && kmh > 10) {
            for (let i = 0; i < trafficCount; i++) {
                const tc = trafficCars[i];
                if (Math.hypot(carGroup.position.x - tc.mesh.position.x, carGroup.position.z - tc.mesh.position.z) < 3.4) {
                    issueFine('Столкновение', now);
                    speed = -speed * 0.4;
                    break;
                }
            }
        }
        if (kmh > 38) {
            trafficLights.forEach(tl => {
                if (tl.isRed && Math.hypot(carGroup.position.x - tl.x, carGroup.position.z - tl.z) < 5.5) {
                    issueFine('Красный свет', now);
                }
            });
        }

        if (targetMarker.visible && !passengerAnim) {
            targetMarker.scale.setScalar(1 + Math.sin(now * 0.006) * 0.12);
            const pStart = new THREE.Vector3(carGroup.position.x, 0.18, carGroup.position.z);
            const pMid = new THREE.Vector3(targetMarker.position.x, 0.18, carGroup.position.z);
            const pEnd = new THREE.Vector3(targetMarker.position.x, 0.18, targetMarker.position.z);
            gpsLine.geometry.setFromPoints([pStart, pMid, pEnd]);

            const distToM = Math.hypot(targetMarker.position.x - carGroup.position.x, targetMarker.position.z - carGroup.position.z);

            if (missionStage === 'pickup' && distToM < 5.2 && kmh < 10) {
                missionStage = 'anim_in'; speed = 0;
                document.getElementById('mission-text').textContent = `ПОСАДКА ПАССАЖИРА...`;
                passengerAnim = {
                    mode: 'enter', progress: 0,
                    startX: passengerGroup.position.x, startZ: passengerGroup.position.z,
                    endX: carGroup.position.x, endZ: carGroup.position.z,
                    onDone: () => {
                        passengerGroup.visible = false;
                        missionStage = 'dropoff';
                        markerMat.color.setHex(0xfacc15);
                        gpsLineMat.color.setHex(0xfacc15);
                        targetMarker.position.set(activeOrder.dropoff.x, 0.08, activeOrder.dropoff.z);
                        document.getElementById('mission-text').textContent = `В ПУТИ: ${activeOrder.dropoff.area.toUpperCase()}`;
                    }
                };
            } else if (missionStage === 'dropoff' && distToM < 5.2 && kmh < 10) {
                missionStage = 'anim_out'; speed = 0;
                const completedOrder = activeOrder;
                const cleanTips = tripFines === 0 ? Math.round(completedOrder.reward * 0.15) : 0;
                const totalPay = completedOrder.reward + cleanTips;

                activeOrder = null; targetMarker.visible = false; gpsLine.visible = false;
                passengerGroup.position.set(carGroup.position.x, 0, carGroup.position.z);
                passengerGroup.visible = true;
                document.getElementById('mission-text').textContent = `ВЫСАДКА ПАССАЖИРА...`;

                passengerAnim = {
                    mode: 'exit', progress: 0,
                    startX: carGroup.position.x, startZ: carGroup.position.z,
                    endX: carGroup.position.x + Math.cos(heading) * 3.5,
                    endZ: carGroup.position.z - Math.sin(heading) * 3.5,
                    onDone: () => {
                        passengerGroup.visible = false;
                        missionStage = 'none';
                        money += totalPay;
                        document.getElementById('hud-money').textContent = money.toLocaleString('ru-RU') + ' ₽';
                        playCashSound();
                        showToast(`ЗАКАЗ ЗАВЕРШЁН: +${totalPay} ₽`, true);
                        document.getElementById('mission-text').textContent = 'ОТКРОЙТЕ ЗАКАЗЫ СПРАВА СВЕРХУ';
                        generateOrders();
                    }
                };
            } else if (missionStage === 'checkpoint' && distToM < 5.8) {
                money += 300;
                document.getElementById('hud-money').textContent = money.toLocaleString('ru-RU') + ' ₽';
                playCashSound(); spawnNextCheckpoint();
            }
        }

        if (camMode === 0) {
            const idealX = carGroup.position.x - Math.sin(heading) * 8.4;
            const idealZ = carGroup.position.z - Math.cos(heading) * 8.4;
            camera.position.lerp(new THREE.Vector3(idealX, 3.8, idealZ), Math.min(1, dt * 8));
            camera.lookAt(carGroup.position.x + Math.sin(heading) * 6, 1.3, carGroup.position.z + Math.cos(heading) * 6);
        } else if (camMode === 1) {
            const driverOffsetX = Math.cos(heading) * 0.40 + Math.sin(heading) * 0.08;
            const driverOffsetZ = -Math.sin(heading) * 0.40 + Math.cos(heading) * 0.08;
            camera.position.set(carGroup.position.x + driverOffsetX, 1.32, carGroup.position.z + driverOffsetZ);
            camera.lookAt(carGroup.position.x + driverOffsetX + Math.sin(heading) * 20, 1.15, carGroup.position.z + driverOffsetZ + Math.cos(heading) * 20);
        } else {
            const idealX = carGroup.position.x - Math.sin(heading) * 14.5;
            const idealZ = carGroup.position.z - Math.cos(heading) * 14.5;
            camera.position.lerp(new THREE.Vector3(idealX, 7.6, idealZ), Math.min(1, dt * 7));
            camera.lookAt(carGroup.position.x, 1.0, carGroup.position.z);
        }

        mctx.clearRect(0, 0, 102, 102);
        mctx.save();
        mctx.translate(51, 51);
        mctx.rotate(heading - Math.PI);

        const scale = 0.28;
        mctx.fillStyle = '#0369a1';
        mctx.fillRect((RIVER_X - RIVER_WIDTH / 2 - carGroup.position.x) * scale, -280, RIVER_WIDTH * scale, 560);

        mctx.fillStyle = '#1e293b';
        for (let gx = -GRID_RADIUS; gx <= GRID_RADIUS; gx++) {
            if (gx === 3) continue;
            for (let gz = -GRID_RADIUS; gz <= GRID_RADIUS; gz++) {
                const bx = (gx * BLOCK_SIZE - carGroup.position.x) * scale;
                const bz = (gz * BLOCK_SIZE - carGroup.position.z) * scale;
                const bw = (BLOCK_SIZE - 16) * scale;
                mctx.fillRect(bx - bw / 2, bz - bw / 2, bw, bw);
            }
        }

        mctx.fillStyle = '#f97316';
        gasStations.forEach(gs => {
            mctx.beginPath();
            mctx.arc((gs.x - carGroup.position.x) * scale, (gs.z - carGroup.position.z) * scale, 3.2, 0, Math.PI * 2);
            mctx.fill();
        });

        mctx.fillStyle = '#1c3d2e';
        mctx.beginPath();
        mctx.arc((ROUND_X - carGroup.position.x) * scale, (ROUND_Z - carGroup.position.z) * scale, 11.5 * scale, 0, Math.PI * 2);
        mctx.fill();

        if (targetMarker.visible) {
            const tx = (targetMarker.position.x - carGroup.position.x) * scale;
            const tz = (targetMarker.position.z - carGroup.position.z) * scale;
            mctx.strokeStyle = missionStage === 'pickup' ? '#22c55e' : '#facc15';
            mctx.lineWidth = 2.5;
            mctx.beginPath();
            mctx.moveTo(0, 0); mctx.lineTo(tx, 0); mctx.lineTo(tx, tz);
            mctx.stroke();

            const clamped = Math.min(Math.hypot(tx, tz), 42);
            const ang = Math.atan2(tz, tx);
            mctx.fillStyle = missionStage === 'pickup' ? '#22c55e' : (missionStage === 'dropoff' ? '#facc15' : '#38bdf8');
            mctx.beginPath(); mctx.arc(Math.cos(ang) * clamped, Math.sin(ang) * clamped, 4.5, 0, Math.PI * 2); mctx.fill();
        }
        mctx.restore();

        mctx.fillStyle = '#f59e0b';
        mctx.beginPath(); mctx.moveTo(51, 44); mctx.lineTo(56, 56); mctx.lineTo(51, 53); mctx.lineTo(46, 56); mctx.closePath(); mctx.fill();

        renderer.render(scene, camera);
    }

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });

    requestAnimationFrame(animate);
}

    
    
