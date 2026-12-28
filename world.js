function buildCityEnvironment(scene, renderer) {
    const BLOCK_SIZE = 68;
    const GRID_RADIUS = 220;
    const CELLS = GRID_RADIUS * 2 + 1;
    const CITY_SPAN = BLOCK_SIZE * CELLS;
    const HALF_CITY = CITY_SPAN / 2;

    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');
    const rc = document.createElement('canvas'); rc.width = 1024; rc.height = 1024;
    const rctx = rc.getContext('2d');

    ctx.fillStyle = '#181e29'; ctx.fillRect(0, 0, 1024, 1024);
    rctx.fillStyle = '#888888'; rctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 36000; i++) {
        const shade = 20 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 7})`;
        ctx.fillRect(Math.random() * 1024, Math.random() * 1024, 1.2, 1.2);
    }

    const roadHalf = 148;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    for (let s = roadHalf + 48; s < 1024 - roadHalf - 48; s += 44) {
        ctx.fillRect(s, 0, 22, 4); ctx.fillRect(s, 1020, 22, 4);
        ctx.fillRect(0, s, 4, 22); ctx.fillRect(1020, s, 4, 22);
    }
    ctx.fillRect(roadHalf + 42, 4, 4, roadHalf - 10); ctx.fillRect(1024 - roadHalf - 46, 4, 4, roadHalf - 10);
    ctx.fillRect(roadHalf + 42, 1024 - roadHalf + 6, 4, roadHalf - 10); ctx.fillRect(1024 - roadHalf - 46, 1024 - roadHalf + 6, 4, roadHalf - 10);

    for (let z = 12; z < roadHalf - 10; z += 22) {
        ctx.fillRect(roadHalf + 8, z, 30, 10); ctx.fillRect(1024 - roadHalf - 38, z, 30, 10);
        ctx.fillRect(roadHalf + 8, 1024 - roadHalf + z, 30, 10); ctx.fillRect(1024 - roadHalf - 38, 1024 - roadHalf + z, 30, 10);
        ctx.fillRect(z, roadHalf + 8, 10, 30); ctx.fillRect(z, 1024 - roadHalf - 38, 10, 30);
        ctx.fillRect(1024 - roadHalf + z, roadHalf + 8, 10, 30); ctx.fillRect(1024 - roadHalf + z, 1024 - roadHalf - 38, 10, 30);
    }

    const groundTex = new THREE.CanvasTexture(c);
    groundTex.wrapS = THREE.RepeatWrapping; groundTex.wrapT = THREE.RepeatWrapping; groundTex.repeat.set(CELLS, CELLS);
    const roughTex = new THREE.CanvasTexture(rc);
    roughTex.wrapS = THREE.RepeatWrapping; roughTex.wrapT = THREE.RepeatWrapping; roughTex.repeat.set(CELLS, CELLS);

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN, CITY_SPAN),
        new THREE.MeshStandardMaterial({ map: groundTex, roughnessMap: roughTex, roughness: 0.48, metalness: 0.36 })
    );
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    scene.add(ground);

    function createInteriorFloorTex(c1, c2) {
        const fc = document.createElement('canvas'); fc.width = 256; fc.height = 256;
        const fctx = fc.getContext('2d');
        for (let y = 0; y < 256; y += 32) {
            for (let x = 0; x < 256; x += 32) { fctx.fillStyle = ((x + y) / 32) % 2 === 0 ? c1 : c2; fctx.fillRect(x, y, 32, 32); }
        }
        const t = new THREE.CanvasTexture(fc); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6);
        return t;
    }

    function createInteriorWallTex(bgHex, stripeHex) {
        const wc = document.createElement('canvas'); wc.width = 256; wc.height = 256;
        const wctx = wc.getContext('2d');
        wctx.fillStyle = bgHex; wctx.fillRect(0, 0, 256, 256);
        wctx.fillStyle = stripeHex; wctx.fillRect(0, 175, 256, 81);
        wctx.fillStyle = 'rgba(255,255,255,0.14)';
        for (let x = 16; x < 256; x += 64) wctx.fillRect(x, 24, 42, 95);
        return new THREE.CanvasTexture(wc);
    }

    const tileCanvas = document.createElement('canvas'); tileCanvas.width = 128; tileCanvas.height = 128;
    const tctx = tileCanvas.getContext('2d');
    tctx.fillStyle = '#475569'; tctx.fillRect(0, 0, 128, 128);
    for (let ty = 0; ty < 128; ty += 16) {
        for (let tx = 0; tx < 128; tx += 16) {
            const off = ((ty / 16) % 2) * 8, v = 68 + ((tx + ty) % 3) * 8;
            tctx.fillStyle = `rgb(${v},${v + 8},${v + 18})`; tctx.fillRect((tx + off) % 128 + 1, ty + 1, 14, 14);
        }
    }
    const tileTex = new THREE.CanvasTexture(tileCanvas); tileTex.wrapS = THREE.RepeatWrapping; tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(16, 16);
    const sidewalkPavingMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.72, metalness: 0.12 });
    const portalSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 });

    // ЛЕНИНГРАДСКОЕ ШОССЕ (Z) И МОСКОВСКИЙ ПРОСПЕКТ (X)
    const HIGHWAY_GZ = 0;
    const HIGHWAY_Z = HIGHWAY_GZ * BLOCK_SIZE + BLOCK_SIZE / 2;
    const NORTH_HWY_GX = -10;
    const NORTH_HWY_X = NORTH_HWY_GX * BLOCK_SIZE + BLOCK_SIZE / 2;

    const hwyH = new THREE.Mesh(new THREE.PlaneGeometry(CITY_SPAN - 40, 22), new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.34, metalness: 0.42 }));
    hwyH.rotation.x = -Math.PI / 2; hwyH.position.set(0, 0.025, HIGHWAY_Z);
    const hwyV = new THREE.Mesh(new THREE.PlaneGeometry(22, CITY_SPAN - 40), new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.34, metalness: 0.42 }));
    hwyV.rotation.x = -Math.PI / 2; hwyV.position.set(NORTH_HWY_X, 0.024, 0);
    scene.add(hwyH, hwyV);

    [-0.25, 0.25].forEach(off => {
        const lH = new THREE.Mesh(new THREE.PlaneGeometry(CITY_SPAN - 40, 0.18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        lH.rotation.x = -Math.PI / 2; lH.position.set(0, 0.04, HIGHWAY_Z + off);
        const lV = new THREE.Mesh(new THREE.PlaneGeometry(0.18, CITY_SPAN - 40), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        lV.rotation.x = -Math.PI / 2; lV.position.set(NORTH_HWY_X + off, 0.04, 0);
        scene.add(lH, lV);
    });

    // РЕКА ТЕМЗА И МОСТЫ
    const RIVER_GX = 11;
    const RIVER_X = RIVER_GX * BLOCK_SIZE;
    const RIVER_WIDTH = 44;
    const BRIDGE_GZ_LIST = [-90, -70, -52, -32, -12, 0, 12, 32, 52, 70, 90];

    const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(RIVER_WIDTH, CITY_SPAN), new THREE.MeshStandardMaterial({ color: 0x052c44, metalness: 0.92, roughness: 0.08 }));
    riverMesh.rotation.x = -Math.PI / 2; riverMesh.position.set(RIVER_X, 0.04, 0);
    scene.add(riverMesh);

    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x161d29, roughness: 0.35, metalness: 0.4 });
    const archGeo = new THREE.TorusGeometry(23, 0.48, 6, 20, Math.PI);
    BRIDGE_GZ_LIST.forEach(gz => {
        const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
        const deckW = gz === HIGHWAY_GZ ? 22.0 : 15.0;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(RIVER_WIDTH + 6, 0.44, deckW), bridgeDeckMat); deck.position.set(RIVER_X, 0.22, bz);
        const centerLine = new THREE.Mesh(new THREE.BoxGeometry(RIVER_WIDTH + 6, 0.04, 0.28), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); centerLine.position.set(RIVER_X, 0.45, bz);
        const archL = new THREE.Mesh(archGeo, portalSteelMat); archL.position.set(RIVER_X, 0.44, bz - deckW / 2 - 0.3);
        const archR = new THREE.Mesh(archGeo, portalSteelMat); archR.position.set(RIVER_X, 0.44, bz + deckW / 2 + 0.3);
        scene.add(deck, centerLine, archL, archR);
    });

    const colliders = [];
    const buildingFootprints = [];
    const interiorDoors = [];

    function createSignBoardTex(bgHex, borderHex, title, subTitle) {
        const sc = document.createElement('canvas'); sc.width = 512; sc.height = 128;
        const sctx = sc.getContext('2d');
        sctx.fillStyle = bgHex; sctx.fillRect(0, 0, 512, 128);
        sctx.strokeStyle = borderHex; sctx.lineWidth = 8; sctx.strokeRect(4, 4, 504, 120);
        sctx.fillStyle = '#ffffff'; sctx.font = '900 36px Arial'; sctx.textAlign = 'center';
        sctx.fillText(title, 256, 62);
        sctx.fillStyle = borderHex; sctx.font = '800 20px Arial';
        sctx.fillText(subTitle, 256, 102);
        return new THREE.CanvasTexture(sc);
    }

    // 1. МЕЖДУНАРОДНЫЙ АЭРОПОРТ (РЕФЕРЕНС: 3D INTERNATIONAL AIRPORT HD)
    const airportCenter = { gx: -16, gz: -16 };
    const apX = airportCenter.gx * BLOCK_SIZE, apZ = airportCenter.gz * BLOCK_SIZE;
    const apGroup = new THREE.Group(); apGroup.position.set(apX, 0.24, apZ);
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(36, 320).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 }));
    runway.position.set(-48, 0.05, 0);
    for (let rz = -140; rz <= 140; rz += 24) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
        stripe.position.set(-48, 0.08, rz); apGroup.add(stripe);
    }
    const terminalBody = new THREE.Mesh(new THREE.BoxGeometry(44, 18, 96), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.2 }));
    terminalBody.position.set(14, 9, 0);
    const terminalRoof = new THREE.Mesh(new THREE.BoxGeometry(50, 1.5, 102), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.8 }));
    terminalRoof.position.set(14, 18.5, 0);
    const atcTower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.5, 42, 12), portalSteelMat); atcTower.position.set(22, 21, -56);
    const atcCabin = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 4.8, 5, 12), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); atcCabin.position.set(22, 43, -56);
    const apSign = new THREE.Mesh(new THREE.PlaneGeometry(42, 7), new THREE.MeshBasicMaterial({ map: createSignBoardTex('#082f49', '#38bdf8', 'KIKLAUD AIRPORT', 'МЕЖДУНАРОДНЫЙ ТЕРМИНАЛ · ВХОД') }));
    apSign.position.set(14, 23, 49);
    const apDoorZ = apZ + 53;
    const apRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.8, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    apRing.position.set(apX + 14, 0.28, apDoorZ);
    apGroup.add(runway, terminalBody, terminalRoof, atcTower, atcCabin, apSign);
    scene.add(apGroup, apRing);
    colliders.push({ minX: apX - 10, maxX: apX + 38, minZ: apZ - 50, maxZ: apZ + 50 });
    buildingFootprints.push({ x: apX, z: apZ, w: 120, d: 280, isPark: true });
    interiorDoors.push({ id: 'bldg_airport', type: 'airport', title: 'Международный Аэропорт', x: apX + 14, z: apDoorZ, buildingX: apX, buildingZ: apZ, accentHex: 0x38bdf8 });

    // 2. ДЕЛОВОЙ КВАРТАЛ CANARY WHARF (РЕФЕРЕНС: CANARY WHARF ESTATE 3D)
    const cwCenter = { gx: 4, gz: -2 };
    const cwX = cwCenter.gx * BLOCK_SIZE, cwZ = cwCenter.gz * BLOCK_SIZE;
    const cwTowerMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.88, roughness: 0.14 });
    const cwGlassTrim = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    const cwT1 = new THREE.Mesh(new THREE.BoxGeometry(24, 125, 24), cwTowerMat); cwT1.position.set(cwX - 14, 62.5, cwZ - 8);
    const cwPyramid = new THREE.Mesh(new THREE.ConeGeometry(17, 16, 4).rotateY(Math.PI / 4), cwGlassTrim); cwPyramid.position.set(cwX - 14, 133, cwZ - 8);
    const cwT2 = new THREE.Mesh(new THREE.BoxGeometry(22, 96, 22), cwTowerMat); cwT2.position.set(cwX + 15, 48, cwZ - 8);
    const cwBridge = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 7), new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 })); cwBridge.position.set(cwX, 46, cwZ - 8);
    const cwSign = new THREE.Mesh(new THREE.PlaneGeometry(34, 6), new THREE.MeshBasicMaterial({ map: createSignBoardTex('#1e1b4b', '#facc15', 'CANARY WHARF', 'ДЕЛОВОЙ ЦЕНТР И АПАРТАМЕНТЫ') }));
    cwSign.position.set(cwX, 24, cwZ + 6.5);
    const cwDoorZ = cwZ + 11;
    const cwRing = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })); cwRing.position.set(cwX, 0.28, cwDoorZ);
    scene.add(cwT1, cwPyramid, cwT2, cwBridge, cwSign, cwRing);
    colliders.push({ minX: cwX - 28, maxX: cwX + 28, minZ: cwZ - 22, maxZ: cwZ + 6 });
    buildingFootprints.push({ x: cwX, z: cwZ - 8, w: 56, d: 28, isPark: false });
    interiorDoors.push({ id: 'bldg_canary', type: 'canary', title: 'Canary Wharf Tower', x: cwX, z: cwDoorZ, buildingX: cwX, buildingZ: cwZ, accentHex: 0xfacc15 });

    // 3. СТАДИОН «KIKLAUD ARENA»
    const stX = 6 * BLOCK_SIZE, stZ = 8 * BLOCK_SIZE;
    const stGroup = new THREE.Group(); stGroup.position.set(stX, 0.25, stZ);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(66, 94).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.75 })); pitch.position.y = 0.08;
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
    const bowlN = new THREE.Mesh(new THREE.BoxGeometry(88, 16, 12), standMat); bowlN.position.set(0, 8, -52);
    const bowlS = new THREE.Mesh(new THREE.BoxGeometry(88, 16, 12), standMat); bowlS.position.set(0, 8, 52);
    const bowlW = new THREE.Mesh(new THREE.BoxGeometry(12, 16, 114), standMat); bowlW.position.set(-40, 8, 0);
    const bowlE = new THREE.Mesh(new THREE.BoxGeometry(12, 16, 114), standMat); bowlE.position.set(40, 8, 0);
    const stSign = new THREE.Mesh(new THREE.PlaneGeometry(34, 6.2), new THREE.MeshBasicMaterial({ map: createSignBoardTex('#052e16', '#4ade80', 'KIKLAUD ARENA', 'СТАДИОН · ФУТБОЛЬНЫЕ МАТЧИ') })); stSign.position.set(0, 21, 58.5);
    stGroup.add(pitch, bowlN, bowlS, bowlW, bowlE, stSign);
    const stDoorZ = stZ + 62;
    const stRing = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.6, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })); stRing.position.set(stX, 0.28, stDoorZ);
    scene.add(stGroup, stRing);
    colliders.push({ minX: stX - 46, maxX: stX + 46, minZ: stZ - 58, maxZ: stZ + 58 });
    buildingFootprints.push({ x: stX, z: stZ, w: 92, d: 116, isPark: true });
    interiorDoors.push({ id: 'stadium_main', type: 'stadium', title: 'Стадион Kiklaud Arena', x: stX, z: stDoorZ, buildingX: stX, buildingZ: stZ, accentHex: 0x22c55e });

    const salonDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.25 });
    const salonGlassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.08, transparent: true, opacity: 0.52 });

    function registerLandmarkBuilding(cfg) {
        const bx = cfg.gx * BLOCK_SIZE, bz = cfg.gz * BLOCK_SIZE;
        const base = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), cfg.wallMat || salonDarkMat); base.position.set(bx, cfg.h / 2, bz - 4);
        const neon = new THREE.Mesh(new THREE.BoxGeometry(cfg.w + 0.5, 0.4, cfg.d + 0.5), new THREE.MeshBasicMaterial({ color: cfg.accentHex })); neon.position.set(bx, cfg.h + 0.2, bz - 4);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(cfg.w, 28), 5.2), new THREE.MeshBasicMaterial({ map: createSignBoardTex(cfg.bgHex, cfg.borderHex, cfg.title, cfg.subTitle) })); sign.position.set(bx, cfg.h + 3.2, bz + cfg.d / 2 - 3.6);
        const doorZ = bz + cfg.d / 2 + 2.5;
        const doorRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.2, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cfg.accentHex, side: THREE.DoubleSide })); doorRing.position.set(bx, 0.28, doorZ);
        scene.add(base, neon, sign, doorRing);
        colliders.push({ minX: bx - cfg.w / 2 - 0.5, maxX: bx + cfg.w / 2 + 0.5, minZ: bz - 4 - cfg.d / 2 - 0.5, maxZ: bz - 4 + cfg.d / 2 + 0.5 });
        buildingFootprints.push({ x: bx, z: bz - 4, w: cfg.w, d: cfg.d, isPark: false });
        const doorObj = { id: cfg.id, type: cfg.type, title: cfg.title, x: bx, z: doorZ, buildingX: bx, buildingZ: bz, accentHex: cfg.accentHex, estateId: cfg.estateId || null };
        interiorDoors.push(doorObj);
        return doorObj;
    }

    // ЗДАНИЯ ПО ВАШИМ РЕФЕРЕНСАМ (БЕЛЫЙ ДОМ / ОВАЛЬНЫЙ КАБИНЕТ, СОВРЕМЕННЫЙ ГОСПИТАЛЬ, ГАЛЕРЕЯ ИСКУССТВ, ДАТА-ЦЕНТР)
    const taxiBaseCenter = { x: -2 * BLOCK_SIZE, z: 2 * BLOCK_SIZE, spawnX: -2 * BLOCK_SIZE + 8, spawnZ: 2 * BLOCK_SIZE + 16, name: 'База Таксопарка Kiklaud' };
    registerLandmarkBuilding({ id: 'bldg_taxibase', type: 'taxibase', title: 'KIKLAUD TAXI BASE', subTitle: 'ДИСПЕТЧЕРСКАЯ · ВХОД ПЕШКОМ', gx: -2, gz: 2, w: 28, h: 8, d: 14, accentHex: 0xeab308, bgHex: '#18181b', borderHex: '#facc15' });
    const cityHallDoor = registerLandmarkBuilding({ id: 'bldg_cityhall', type: 'cityhall', title: 'ОВАННЫЙ КАБИНЕТ · МЭРИЯ', subTitle: 'ПРАВИТЕЛЬСТВО И БИРЖА ТРУДА', gx: 0, gz: -2, w: 40, h: 22, d: 30, accentHex: 0xa855f7, bgHex: '#2e1065', borderHex: '#c084fc', wallMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }) });
    const carsharingDoor = registerLandmarkBuilding({ id: 'bldg_carsharing', type: 'carsharing', title: 'KIKLAUD DRIVE', subTitle: 'КАРШЕРИНГ И АРЕНДА АВТО', gx: -3, gz: 2, w: 28, h: 8.5, d: 16, accentHex: 0xf43f5e, bgHex: '#4c0519', borderHex: '#fb7185' });
    const salonDoor = registerLandmarkBuilding({ id: 'bldg_salon', type: 'salon', title: 'KIKLAUD MOTORS', subTitle: 'АВТОСАЛОН: BMW · TESLA · AUDI · AMG', gx: -1, gz: -1, w: 34, h: 12, d: 26, accentHex: 0xec4899, bgHex: '#1e1b4b', borderHex: '#f472b6', wallMat: salonGlassMat });
    const estateDoor = registerLandmarkBuilding({ id: 'bldg_estate', type: 'estate', title: 'СБЕРБАНК & ESTATE', subTitle: 'БАНК, НЕДВИЖИМОСТЬ И БИЗНЕСЫ', gx: 1, gz: -1, w: 32, h: 36, d: 26, accentHex: 0x22c55e, bgHex: '#052e16', borderHex: '#4ade80', wallMat: new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.78, roughness: 0.18 }) });
    const hospitalDoor = registerLandmarkBuilding({ id: 'bldg_hospital', type: 'hospital', title: 'СОВРЕМЕННЫЙ ГОСПИТАЛЬ', subTitle: 'МЕДЦЕНТР И ПАЛАТЫ · ВХОД', gx: -5, gz: -4, w: 42, h: 20, d: 28, accentHex: 0xef4444, bgHex: '#450a0a', borderHex: '#f87171', wallMat: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 }) });
    const galleryDoor = registerLandmarkBuilding({ id: 'bldg_gallery', type: 'gallery', title: 'KIKLAUD ART GALLERY', subTitle: 'ГАЛЕРЕЯ СОВРЕМЕННОГО ИСКУССТВА', gx: -4, gz: -2, w: 32, h: 14, d: 24, accentHex: 0xf472b6, bgHex: '#500724', borderHex: '#f9a8d4', wallMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }) });
    const datacenterDoor = registerLandmarkBuilding({ id: 'bldg_datacenter', type: 'datacenter', title: 'KIKLAUD DATA CENTER', subTitle: 'СЕРВЕРНЫЙ КЛАСТЕР И ОБЛАКО', gx: 5, gz: 5, w: 38, h: 14, d: 28, accentHex: 0x06b6d4, bgHex: '#083344', borderHex: '#22d3ee', wallMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.2 }) });
    const cafeDoor = registerLandmarkBuilding({ id: 'bldg_cafe', type: 'cafe', title: 'РЕСТОРАН «КРАСНОГОРСК»', subTitle: 'ЛЕНИНГРАДСКОЕ ШОССЕ · КАФЕ', gx: 3, gz: -4, w: 30, h: 10, d: 22, accentHex: 0xf97316, bgHex: '#431407', borderHex: '#fb923c', wallMat: new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.5 }) });

    ESTATE_DB.forEach(est => {
        if (est.id === 'house_canary' || est.id === 'biz_airport' || est.id === 'biz_gallery' || est.id === 'biz_dc' || est.id === 'biz_cafe') return;
        const ex = est.gx * BLOCK_SIZE, ez = est.gz * BLOCK_SIZE + 23.5;
        const mColor = est.type === 'Бизнес' ? 0xfacc15 : 0x22c55e;
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.8, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: mColor, side: THREE.DoubleSide }));
        ring.position.set(ex, 0.28, ez); scene.add(ring);
        interiorDoors.push({ id: 'est_' + est.id, type: est.type === 'Бизнес' ? 'business_int' : 'apartment_int', title: est.name, x: ex, z: ez, buildingX: ex, buildingZ: est.gz * BLOCK_SIZE, accentHex: mColor, estateId: est.id });
    });

    const stuntRamps = [
        { id: 'ramp_1', x: 0, z: 4 * BLOCK_SIZE + 34, reward: 5000, label: 'Трамплин пр-т Гагарина' },
        { id: 'ramp_2', x: 8 * BLOCK_SIZE + 34, z: HIGHWAY_Z, reward: 8500, label: 'Трамплин Ленинградское ш.' },
        { id: 'ramp_3', x: 16 * BLOCK_SIZE + 34, z: 0, reward: 12000, label: 'Трамплин г. Новоград' }
    ];
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.6, roughness: 0.3 });
    stuntRamps.forEach(rm => {
        const rampMesh = new THREE.Mesh(new THREE.BoxGeometry(9, 1.4, 16), rampMat); rampMesh.position.set(rm.x, 0.9, rm.z); rampMesh.rotation.x = -0.22;
        const neonBorder = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.25, 16.4), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); neonBorder.position.set(rm.x, 1.6, rm.z); neonBorder.rotation.x = -0.22;
        scene.add(rampMesh, neonBorder);
    });

    const giftSpots = [
        { id: 'gift_1', x: -2 * BLOCK_SIZE + 34, z: 6 * BLOCK_SIZE + 34, rewardMoney: 15000, rewardCoins: 25, label: 'Подарок на пр-те Гагарина' },
        { id: 'gift_2', x: 4 * BLOCK_SIZE + 34,  z: -1 * BLOCK_SIZE + 34, rewardMoney: 20000, rewardCoins: 30, label: 'Подарок в Canary Wharf' },
        { id: 'gift_3', x: -15 * BLOCK_SIZE + 34, z: -15 * BLOCK_SIZE + 34, rewardMoney: 25000, rewardCoins: 40, label: 'Подарок в Аэропорту' }
    ];
    const giftMeshes = [];
    const giftBagMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const giftRibbonMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    giftSpots.forEach(gs => {
        const gGroup = new THREE.Group();
        const bag = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), giftBagMat); bag.position.y = 1.15;
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 6, 14).rotateX(Math.PI / 2), giftRibbonMat); band.position.y = 2.0;
        gGroup.add(bag, band); gGroup.position.set(gs.x, 0.1, gs.z); gGroup.visible = !collectedGiftIds.includes(gs.id);
        scene.add(gGroup); giftMeshes.push({ spot: gs, mesh: gGroup });
    });

    const gasStations = [
        { x: -BLOCK_SIZE, z: BLOCK_SIZE, name: 'АЗС Московский пр-т' },
        { x: -8 * BLOCK_SIZE, z: -8 * BLOCK_SIZE, name: 'АЗС Аэропортовское ш.' },
        { x: 4 * BLOCK_SIZE, z: -5 * BLOCK_SIZE, name: 'АЗС Ленинградское ш.' },
        { x: 16 * BLOCK_SIZE, z: 1 * BLOCK_SIZE, name: 'АЗС г. Новоград' }
    ];
    const tuningStations = [
        { x: 2 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'СТО Canary Wharf' },
        { x: -9 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'СТО Московский пр-т' },
        { x: 17 * BLOCK_SIZE, z: 5 * BLOCK_SIZE, name: 'СТО г. Новоград' }
    ];

    const roofOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.4 });
    const gasSignTex = createSignBoardTex('#431407', '#fb923c', 'KIKLAUD FUEL', 'АИ-95 · АИ-100 · ДТ');
    const stoSignTex = createSignBoardTex('#082f49', '#38bdf8', 'АВТОМОЙКА И СТО', 'ЧИП-ТЮНИНГ · ПОДВЕСКА · ДЕТЕЙЛИНГ');

    gasStations.forEach(gs => {
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 15), roofOrangeMat); canopy.position.set(gs.x, 5.6, gs.z - 2);
        const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: gasSignTex })); signBoard.position.set(gs.x, 7.6, gs.z + 5.6);
        const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })); ring.position.set(gs.x, 0.28, gs.z + 8.5);
        scene.add(canopy, signBoard, ring);
    });
    tuningStations.forEach(ts => {
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 6.4, 1.2), salonDarkMat); backWall.position.set(ts.x, 3.2, ts.z - 9);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(21, 1.0, 14.5), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5 })); roof.position.set(ts.x, 6.8, ts.z - 3);
        const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.4), new THREE.MeshBasicMaterial({ map: stoSignTex })); signBoard.position.set(ts.x, 8.8, ts.z + 4.3);
        const zoneRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.8, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })); zoneRing.position.set(ts.x, 0.28, ts.z + 8.5);
        scene.add(backWall, roof, signBoard, zoneRing);
    });

    // 3D-ИНТЕРЬЕРЫ ВНУТРИ ДОМОВ, ОФИСОВ, ГОСПИТАЛЯ И ГАЛЕРЕИ (ПО РЕФЕРЕНСАМ)
    const INTERIOR_Y = 400;
    const interiorRoomGroup = new THREE.Group();
    interiorRoomGroup.position.set(0, INTERIOR_Y, 0); interiorRoomGroup.visible = false;
    scene.add(interiorRoomGroup);

    const intFloorMat = new THREE.MeshStandardMaterial({ map: createInteriorFloorTex('#cbd5e1', '#94a3b8'), roughness: 0.35 });
    const intWallMat = new THREE.MeshStandardMaterial({ map: createInteriorWallTex('#f8fafc', '#334155'), roughness: 0.65 });
    const intFloor = new THREE.Mesh(new THREE.BoxGeometry(28, 0.5, 24), intFloorMat); intFloor.position.set(0, -0.25, 0);
    const intCeil = new THREE.Mesh(new THREE.BoxGeometry(28, 0.5, 24), new THREE.MeshStandardMaterial({ color: 0xf8fafc })); intCeil.position.set(0, 6.4, 0);
    const wBack = new THREE.Mesh(new THREE.BoxGeometry(28, 6.4, 0.5), intWallMat); wBack.position.set(0, 3.2, -12);
    const wFront = new THREE.Mesh(new THREE.BoxGeometry(28, 6.4, 0.5), intWallMat); wFront.position.set(0, 3.2, 12);
    const wLeft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.4, 24), intWallMat); wLeft.position.set(-14, 3.2, 0);
    const wRight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.4, 24), intWallMat); wRight.position.set(14, 3.2, 0);

    // Мебель: Овальный стол президента / стойка ресепшн / диван / серверные стойки / картины
    const ovalDesk = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 1.05, 24), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.35 })); ovalDesk.position.set(0, 0.52, -7.2);
    const blueRug = new THREE.Mesh(new THREE.CircleGeometry(6.5, 32).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 })); blueRug.position.set(0, 0.02, -3.5);
    const sofa1 = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.95, 1.8), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 })); sofa1.position.set(-8.5, 0.48, 2);
    const serverRack1 = new THREE.Mesh(new THREE.BoxGeometry(1.8, 4.2, 2.2), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8 })); serverRack1.position.set(9.5, 2.1, -6);
    const serverRack2 = serverRack1.clone(); serverRack2.position.set(9.5, 2.1, -2);
    const artCanvas1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 0.15), new THREE.MeshBasicMaterial({ color: 0xec4899 })); artCanvas1.position.set(-6, 3.2, -11.6);
    const artCanvas2 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 0.15), new THREE.MeshBasicMaterial({ color: 0x38bdf8 })); artCanvas2.position.set(6, 3.2, -11.6);
    const terminalRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })); terminalRing.position.set(0, 0.04, -3.5);
    const intLight = new THREE.PointLight(0xffffff, 1.5, 40); intLight.position.set(0, 5.4, 0);

    interiorRoomGroup.add(intFloor, intCeil, wBack, wFront, wLeft, wRight, ovalDesk, blueRug, sofa1, serverRack1, serverRack2, artCanvas1, artCanvas2, terminalRing, intLight);
// --- END WORLD PART 1 ---
    // --- 9. НОВЫЕ НЕБОСКРЁБЫ И ЗАСТРОЙКА ГОРОДОВ ---
    function makeFacadeWithGlow(baseColor, glassDark, glassLit, frameColor) {
        const fc = document.createElement('canvas'); fc.width = 256; fc.height = 512;
        const fctx = fc.getContext('2d');
        const ec = document.createElement('canvas'); ec.width = 256; ec.height = 512;
        const ectx2 = ec.getContext('2d');

        fctx.fillStyle = baseColor; fctx.fillRect(0, 0, 256, 512);
        ectx2.fillStyle = '#000000'; ectx2.fillRect(0, 0, 256, 512);
        fctx.fillStyle = frameColor;
        for (let y = 0; y < 512; y += 20) fctx.fillRect(0, y, 256, 2);

        const cols = 8, rows = 24, padX = 7, padY = 4;
        const wW = (256 - padX * (cols + 1)) / cols, wH = (512 - padY * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
                const wx = padX + col * (wW + padX), wy = padY + r * (wH + padY);
                const isLit = ((r * 11 + col * 19 + r * col) % 6 === 0);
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
        return new THREE.MeshStandardMaterial({ map: new THREE.CanvasTexture(cc), transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, roughness: 0.85 });
    }

    const fCondo = makeFacadeWithGlow('#0f172a', '#1e3a8a', '#fef08a', '#38bdf8');
    const fGlass = makeFacadeWithGlow('#0c1629', '#0284c7', '#bae6fd', '#0369a1');
    const fPanel = makeFacadeWithGlow('#3b4759', '#0f172a', '#fde68a', '#475569');
    const fBrick = makeFacadeWithGlow('#5c3d33', '#18202c', '#fed7aa', '#291d1a');
    const fCottage = makeFacadeWithGlow('#78553a', '#1e293b', '#fef08a', '#451a03');

    const styles = [
        new THREE.MeshStandardMaterial({ map: fCondo.map, emissiveMap: fCondo.emissiveMap, emissive: 0xfef08a, emissiveIntensity: 0.78, metalness: 0.82, roughness: 0.16 }),
        new THREE.MeshStandardMaterial({ map: fGlass.map, emissiveMap: fGlass.emissiveMap, emissive: 0x7dd3fc, emissiveIntensity: 0.72, metalness: 0.88, roughness: 0.14 }),
        new THREE.MeshStandardMaterial({ map: fPanel.map, emissiveMap: fPanel.emissiveMap, emissive: 0xfde68a, emissiveIntensity: 0.65, roughness: 0.62 }),
        new THREE.MeshStandardMaterial({ map: fBrick.map, emissiveMap: fBrick.emissiveMap, emissive: 0xfed7aa, emissiveIntensity: 0.65, roughness: 0.72 }),
        new THREE.MeshStandardMaterial({ map: fCottage.map, emissiveMap: fCottage.emissiveMap, emissive: 0xfef08a, emissiveIntensity: 0.60, roughness: 0.75 }),
        makeConstructionFacade()
    ];

    const instBuckets = [[], [], [], [], [], []];
    const corniceList = [];
    const sidewalkList = [];
    const lawnList = [];
    const treeTrunkList = [];
    const treeCrownList = [];
    const pineTrunkList = [];
    const pineTier1List = [];
    const pineTier2List = [];
    const roofList = [];
    const roadNodes = [];
    const trafficLights = [];

    function getCityZone(gx, gz) {
        if (gx >= -22 && gx <= -12 && gz >= -22 && gz <= -12) return 'г. Аэропорт-Сити';
        if (gx >= -18 && gx <= 10 && gz >= -16 && gz <= 16) {
            if (gx >= 2 && gz <= 8 && gz >= -5 && gz <= 2) return 'г. Канэри-Уорф';
            if (Math.abs(gx) <= 5 && Math.abs(gz) <= 5) return 'г. Киклауд-Сити (Центр)';
            if (gx <= -7 && gz >= 5) return 'Набережная Темзы';
            if (gx >= 2 && gz >= 4) return 'бульвар Космонавтов';
            if (gz >= 6) return 'проспект Гагарина';
            return 'Московский проспект';
        }
        if (gx >= 13 && gx <= 42 && gz >= -18 && gz <= 18) return 'г. Новоград';
        if (gx >= -32 && gx <= -4 && gz >= -45 && gz <= -18) return 'г. Северный Град';
        if (Math.abs(gx) <= 75 && Math.abs(gz) <= 75) return 'Ленинградское шоссе';
        return 'Загородный округ';
    }

    function queueBuilding(x, z, w, d, h, styleIdx, hasGableRoof) {
        instBuckets[styleIdx].push({ x, y: h / 2 + 0.24, z, w, h, d });
        if (styleIdx !== 5) corniceList.push({ x, y: h + 0.45, z, w: w + 0.7, d: d + 0.7 });
        if (hasGableRoof) roofList.push({ x, y: h + 1.9, z, w: w + 1.2, d: d + 1.2 });
        colliders.push({ minX: x - w / 2 - 0.5, maxX: x + w / 2 + 0.5, minZ: z - d / 2 - 0.5, maxZ: z + d / 2 + 0.5 });
        if (Math.abs(x) < 3400 && Math.abs(z) < 3400) {
            buildingFootprints.push({ x, z, w, d, isPark: false });
        }
    }

    const BUILD_RADIUS = 115;
    for (let gx = -BUILD_RADIUS; gx <= BUILD_RADIUS; gx++) {
        for (let gz = -BUILD_RADIUS; gz <= BUILD_RADIUS; gz++) {
            const areaName = getCityZone(gx, gz);
            const isNature = (areaName === 'Загородный округ');
            if (isNature && (Math.abs(gx) % 2 !== 0 || Math.abs(gz) % 2 !== 0)) continue;

            const cx = gx * BLOCK_SIZE, cz = gz * BLOCK_SIZE;

            if (!isNature && Math.abs(gx) < 75 && Math.abs(gz) < 75 && (gx + gz) % 2 === 0) {
                const rx = cx + BLOCK_SIZE / 2, rz = cz + BLOCK_SIZE / 2;
                roadNodes.push({ x: rx, z: rz, curbX: cx + 22.0, curbZ: rz - 6.8, pedX: cx + 21.5, pedZ: rz - 10.5, area: areaName, gx, gz });

                if ((Math.abs(gx) <= 8 && Math.abs(gz) <= 8 && (gx + gz) % 4 === 0) || (gz === HIGHWAY_GZ && gx % 5 === 0 && Math.abs(gx) < 60)) {
                    if (Math.abs(rx - RIVER_X) > 20) {
                        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.2, 6), portalSteelMat); pole.position.set(rx - 9.2, 2.6, rz - 9.2);
                        const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.34), salonDarkMat); boxBody.position.set(rx - 9.2, 4.45, rz - 9.05);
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
            }

            if (gx === RIVER_GX) continue;
            if (Math.abs(gx - (-16)) <= 1 && Math.abs(gz - (-16)) <= 2) continue;
            if (Math.abs(gx - 6) <= 1 && Math.abs(gz - 8) <= 1) continue;
            if (interiorDoors.some(d => Math.hypot(d.buildingX - cx, d.buildingZ - cz) < 28)) { sidewalkList.push({ x: cx, z: cz }); continue; }
            if (gasStations.some(g => Math.hypot(g.x - cx, g.z - cz) < 16)) continue;
            if (tuningStations.some(t => Math.hypot(t.x - cx, t.z - cz) < 16)) continue;

            const hash = Math.abs(gx * 17 + gz * 23);

            if (isNature) {
                lawnList.push({ x: cx, z: cz });
                if (hash % 3 === 0) {
                    pineTrunkList.push({ x: cx - 10, z: cz - 10 }, { x: cx + 11, z: cz + 9 });
                    pineTier1List.push({ x: cx - 10, z: cz - 10 }, { x: cx + 11, z: cz + 9 });
                    pineTier2List.push({ x: cx - 10, z: cz - 10 }, { x: cx + 11, z: cz + 9 });
                } else if (hash % 7 === 1) {
                    queueBuilding(cx, cz, 13, 12, 7.5, 4, true);
                } else {
                    treeTrunkList.push({ x: cx - 8, z: cz + 8 });
                    treeCrownList.push({ x: cx - 8, z: cz + 8 });
                }
                continue;
            }

            const isPrivateSector = (areaName === 'Набережная Темзы' || areaName === 'Ленинградское шоссе');
            if (isPrivateSector) lawnList.push({ x: cx, z: cz });
            else sidewalkList.push({ x: cx, z: cz });

            if (isPrivateSector) {
                queueBuilding(cx - 8, cz - 6, 13, 12, 7.5 + (hash % 3), 4, true);
                queueBuilding(cx + 9, cz + 7, 12, 11, 7.0 + (hash % 3), 4, true);
                if (hash % 2 === 0) { pineTrunkList.push({ x: cx + 11, z: cz - 11 }); pineTier1List.push({ x: cx + 11, z: cz - 11 }); pineTier2List.push({ x: cx + 11, z: cz - 11 }); }
            } else if (areaName.includes('Киклауд') || areaName.includes('Канэри') || areaName.includes('Новоград') || areaName.includes('Северный')) {
                if (hash % 7 === 0) {
                    pineTrunkList.push({ x: cx - 10, z: cz - 10 }, { x: cx + 10, z: cz + 10 });
                    pineTier1List.push({ x: cx - 10, z: cz - 10 }, { x: cx + 10, z: cz + 10 });
                    pineTier2List.push({ x: cx - 10, z: cz - 10 }, { x: cx + 10, z: cz + 10 });
                } else if (hash % 8 === 2) {
                    queueBuilding(cx, cz - 2, 22, 22, 58 + (hash % 26), 5, false);
                } else if (hash % 2 === 0) {
                    queueBuilding(cx, cz - 2, 25, 25, 86 + (hash % 54), 0, false);
                } else {
                    queueBuilding(cx - 10, cz, 20, 24, 64 + (hash % 38), 1, false);
                    queueBuilding(cx + 11, cz - 2, 18, 22, 48 + (hash % 24), 0, false);
                }
            } else {
                queueBuilding(cx - 10, cz - 8, 21, 14, 22 + (hash % 12), 2, false);
                queueBuilding(cx + 10, cz + 7, 20, 14, 20 + ((hash + 1) % 12), 3, false);
            }
        }
    }

    const dummy = new THREE.Object3D();

    if (sidewalkList.length > 0) {
        const swMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(49.2, 0.22, 49.2), sidewalkPavingMat, sidewalkList.length);
        sidewalkList.forEach((p, idx) => { dummy.position.set(p.x, 0.11, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); swMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(swMesh);
    }

    if (lawnList.length > 0) {
        const lawnMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(49.2, 0.22, 49.2), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }), lawnList.length);
        lawnList.forEach((p, idx) => { dummy.position.set(p.x, 0.11, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); lawnMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(lawnMesh);
    }

    const boxUnit = new THREE.BoxGeometry(1, 1, 1);
    instBuckets.forEach((list, sIdx) => {
        if (list.length === 0) return;
        const im = new THREE.InstancedMesh(boxUnit, styles[sIdx], list.length);
        list.forEach((b, idx) => { dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, b.h, b.d); dummy.updateMatrix(); im.setMatrixAt(idx, dummy.matrix); });
        scene.add(im);
    });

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

    return {
        BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_GX, RIVER_X, RIVER_WIDTH, BRIDGE_GZ_LIST,
        HIGHWAY_Z, NORTH_HWY_X, INTERIOR_Y, interiorRoomGroup, interiorDoors, giftMeshes, stuntRamps,
        taxiBaseCenter, cityHallDoor, carsharingDoor, salonDoor, estateDoor, hospitalDoor, galleryDoor, datacenterDoor, cafeDoor,
        gasStations, tuningStations, colliders, roadNodes, trafficLights, buildingFootprints
    };
}
