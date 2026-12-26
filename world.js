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

const CARS_DB = [
    { id: 'logan',   name: 'Renault Logan',      tariff: 'Эконом',   price: 0,     maxSpd: 34, accel: 21, color: 0xeab308, owned: true },
    { id: 'rio',     name: 'Kia Rio',            tariff: 'Эконом',   price: 1800,  maxSpd: 36, accel: 23, color: 0xf8fafc, owned: false },
    { id: 'solaris', name: 'Hyundai Solaris',    tariff: 'Эконом',   price: 2600,  maxSpd: 37, accel: 24, color: 0xeab308, owned: false },
    { id: 'octavia', name: 'Skoda Octavia',      tariff: 'Комфорт',  price: 4500,  maxSpd: 42, accel: 28, color: 0xf8fafc, owned: false },
    { id: 'camry',   name: 'Toyota Camry 3.5',   tariff: 'Комфорт+', price: 7200,  maxSpd: 46, accel: 31, color: 0x1e293b, owned: false },
    { id: 'sonata',  name: 'Hyundai Sonata',     tariff: 'Комфорт+', price: 8500,  maxSpd: 45, accel: 30, color: 0xf8fafc, owned: false },
    { id: 'bmw5',    name: 'BMW 530i G30',       tariff: 'Бизнес',   price: 13000, maxSpd: 52, accel: 35, color: 0x0f172a, owned: false },
    { id: 'audia6',  name: 'Audi A6 Quattro',    tariff: 'Бизнес',   price: 14500, maxSpd: 53, accel: 36, color: 0x334155, owned: false },
    { id: 'eclass',  name: 'Mercedes-Benz E300', tariff: 'Бизнес',   price: 16500, maxSpd: 54, accel: 37, color: 0x090d16, owned: false },
    { id: 'sclass',  name: 'Mercedes-Benz S500', tariff: 'Премиум',  price: 25000, maxSpd: 60, accel: 42, color: 0x05070c, owned: false }
];
let activeCarId = 'logan';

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

function buildCityEnvironment(scene, renderer) {
    const BLOCK_SIZE = 56;
    const GRID_RADIUS = 7;
    const CITY_SPAN = BLOCK_SIZE * (GRID_RADIUS * 2 + 1);
    const HALF_CITY = CITY_SPAN / 2;

    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 12000; i++) {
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

    const groundTex = new THREE.CanvasTexture(c);
    groundTex.wrapS = THREE.RepeatWrapping; groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(GRID_RADIUS * 2 + 1, GRID_RADIUS * 2 + 1);
    groundTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN + 500, CITY_SPAN + 500),
        new THREE.MeshStandardMaterial({ map: groundTex, roughness: 0.84, metalness: 0.08 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    function makeFacade(baseColor, glassTint) {
        const fc = document.createElement('canvas');
        fc.width = 256; fc.height = 512;
        const fctx = fc.getContext('2d');
        fctx.fillStyle = baseColor; fctx.fillRect(0, 0, 256, 512);
        const cols = 6, rows = 14, padX = 12, padY = 10;
        const wW = (256 - padX * (cols + 1)) / cols;
        const wH = (512 - padY * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
                fctx.fillStyle = ((r * 7 + col * 13) % 5 === 0) ? '#fde68a' : glassTint;
                fctx.fillRect(padX + col * (wW + padX), padY + r * (wH + padY), wW, wH);
            }
        }
        const tex = new THREE.CanvasTexture(fc);
        tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
        return tex;
    }

    const matTowerGlass = new THREE.MeshStandardMaterial({ map: makeFacade('#16263e', '#254875'), metalness: 0.65, roughness: 0.22 });
    const matModernConcrete = new THREE.MeshStandardMaterial({ map: makeFacade('#2b3545', '#172030'), roughness: 0.6 });
    const matWarmBrick = new THREE.MeshStandardMaterial({ map: makeFacade('#473630', '#1a2232'), roughness: 0.72 });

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

    return { BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_X, RIVER_WIDTH, ROUND_X, ROUND_Z, gasStations, colliders, roadNodes, trafficLights };
}
