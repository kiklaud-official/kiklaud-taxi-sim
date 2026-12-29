function buildCityEnvironment(scene, renderer) {
    const BLOCK_SIZE = 68;
    const GRID_RADIUS = 180;
    const CELLS = GRID_RADIUS * 2 + 1;
    const CITY_SPAN = BLOCK_SIZE * CELLS;
    const HALF_CITY = CITY_SPAN / 2;

    // 1. ПРОЦЕДУРНЫЕ PBR-ТЕКСТУРЫ АСФАЛЬТА (ALBEDO + ROUGHNESS + BUMP)
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');
    const rc = document.createElement('canvas'); rc.width = 1024; rc.height = 1024;
    const rctx = rc.getContext('2d');
    const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 1024;
    const bctx = bc.getContext('2d');

    ctx.fillStyle = '#1b212c'; ctx.fillRect(0, 0, 1024, 1024);
    rctx.fillStyle = '#9a9a9a'; rctx.fillRect(0, 0, 1024, 1024);
    bctx.fillStyle = '#808080'; bctx.fillRect(0, 0, 1024, 1024);

    // Зернистость щебня и микротрещины для карты высот (bumpMap)
    for (let i = 0; i < 55000; i++) {
        const x = Math.random() * 1024, y = Math.random() * 1024;
        const grain = Math.floor(Math.random() * 34);
        ctx.fillStyle = `rgb(${22 + grain},${26 + grain},${34 + grain})`;
        ctx.fillRect(x, y, 1.4, 1.4);
        bctx.fillStyle = grain > 17 ? '#b5b5b5' : '#4a4a4a';
        bctx.fillRect(x, y, 1.3, 1.3);
        rctx.fillStyle = grain > 20 ? '#686868' : '#b8b8b8';
        rctx.fillRect(x, y, 1.5, 1.5);
    }

    // Следы шин в полосах движения (лёгкий глянец)
    const trackGrads = [64, 96, 928, 960];
    trackGrads.forEach(pos => {
        rctx.fillStyle = 'rgba(70, 70, 70, 0.35)';
        rctx.fillRect(pos - 10, 0, 20, 1024);
        rctx.fillRect(0, pos - 10, 1024, 20);
    });

    // Дорожная разметка и пешеходные переходы
    const roadHalf = 148;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.90)';
    bctx.fillStyle = '#dcdcdc';
    for (let s = roadHalf + 48; s < 1024 - roadHalf - 48; s += 44) {
        ctx.fillRect(s, 0, 22, 4); ctx.fillRect(s, 1020, 22, 4);
        ctx.fillRect(0, s, 4, 22); ctx.fillRect(1020, s, 4, 22);
        bctx.fillRect(s, 0, 22, 4); bctx.fillRect(0, s, 4, 22);
    }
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
    const bumpTex = new THREE.CanvasTexture(bc);
    bumpTex.wrapS = THREE.RepeatWrapping; bumpTex.wrapT = THREE.RepeatWrapping; bumpTex.repeat.set(CELLS, CELLS);

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN, CITY_SPAN),
        new THREE.MeshStandardMaterial({
            map: groundTex, roughnessMap: roughTex, bumpMap: bumpTex,
            bumpScale: 0.04, roughness: 0.56, metalness: 0.24
        })
    );
    ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
    scene.add(ground);

    // 2. СЛОЖНАЯ ГЕОМЕТРИЯ С ФАСКАМИ (БЕЗ ПРИМИТИВНЫХ BOXGEOMETRY)
    function createBeveledBlockGeo(w, h, d, bevel = 0.22, segs = 3) {
        const hw = Math.max(0.1, w / 2 - bevel);
        const hd = Math.max(0.1, d / 2 - bevel);
        const shape = new THREE.Shape();
        shape.moveTo(-hw, -hd);
        shape.lineTo(hw, -hd);
        shape.lineTo(hw, hd);
        shape.lineTo(-hw, hd);
        shape.closePath();
        const geo = new THREE.ExtrudeGeometry(shape, {
            depth: Math.max(0.05, h - bevel * 2),
            bevelEnabled: true,
            bevelSegments: segs,
            steps: 1,
            bevelSize: bevel,
            bevelThickness: bevel
        });
        geo.rotateX(-Math.PI / 2);
        geo.center();
        return geo;
    }

    // Тротуарная плита со скруглённым бордюром и фаской
    const tileCanvas = document.createElement('canvas'); tileCanvas.width = 256; tileCanvas.height = 256;
    const tctx = tileCanvas.getContext('2d');
    const tbCanvas = document.createElement('canvas'); tbCanvas.width = 256; tbCanvas.height = 256;
    const tbctx = tbCanvas.getContext('2d');
    tctx.fillStyle = '#475569'; tctx.fillRect(0, 0, 256, 256);
    tbctx.fillStyle = '#303030'; tbctx.fillRect(0, 0, 256, 256);
    for (let ty = 0; ty < 256; ty += 32) {
        for (let tx = 0; tx < 256; tx += 32) {
            const off = ((ty / 32) % 2) * 16, v = 74 + ((tx + ty) % 3) * 9;
            tctx.fillStyle = `rgb(${v},${v + 8},${v + 16})`;
            tctx.fillRect((tx + off) % 256 + 2, ty + 2, 28, 28);
            tbctx.fillStyle = '#d8d8d8';
            tbctx.fillRect((tx + off) % 256 + 2, ty + 2, 28, 28);
        }
    }
    const tileTex = new THREE.CanvasTexture(tileCanvas); tileTex.wrapS = THREE.RepeatWrapping; tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(14, 14);
    const tileBump = new THREE.CanvasTexture(tbCanvas); tileBump.wrapS = THREE.RepeatWrapping; tileBump.wrapT = THREE.RepeatWrapping; tileBump.repeat.set(14, 14);
    const sidewalkPavingMat = new THREE.MeshStandardMaterial({ map: tileTex, bumpMap: tileBump, bumpScale: 0.03, roughness: 0.72, metalness: 0.14 });
    const beveledSidewalkGeo = createBeveledBlockGeo(49.2, 0.28, 49.2, 0.14, 3);
    const beveledLawnGeo = createBeveledBlockGeo(49.2, 0.28, 49.2, 0.16, 3);

    // 3. ЧУГУННЫЕ ЛЮКИ И ЛИВНЕВЫЕ РЕШЁТКИ НА ПРОЕЗЖЕЙ ЧАСТИ
    const manholeCanvas = document.createElement('canvas'); manholeCanvas.width = 128; manholeCanvas.height = 128;
    const mhCtx = manholeCanvas.getContext('2d');
    mhCtx.fillStyle = '#27272a'; mhCtx.beginPath(); mhCtx.arc(64, 64, 60, 0, Math.PI * 2); mhCtx.fill();
    mhCtx.strokeStyle = '#52525b'; mhCtx.lineWidth = 5; mhCtx.stroke();
    for (let r = 16; r <= 48; r += 12) { mhCtx.beginPath(); mhCtx.arc(64, 64, r, 0, Math.PI * 2); mhCtx.stroke(); }
    const manholeTex = new THREE.CanvasTexture(manholeCanvas);
    const manholeGeo = new THREE.CylinderGeometry(0.62, 0.65, 0.04, 24);
    const manholeMat = new THREE.MeshStandardMaterial({ map: manholeTex, bumpMap: manholeTex, bumpScale: 0.03, metalness: 0.78, roughness: 0.35 });

    const grateGeo = createBeveledBlockGeo(0.95, 0.04, 0.55, 0.02, 2);
    const grateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.3 });

    const portalSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.86, roughness: 0.22 });
    const salonDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.72, roughness: 0.24 });
    const salonGlassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.15, roughness: 0.06, transmission: 0.45, transparent: true, opacity: 0.62 });

    // ШОССЕ, ПРОСПЕКТЫ И РЕКА С АРОЧНЫМИ МОСТАМИ
    const HIGHWAY_GZ = 0;
    const HIGHWAY_Z = HIGHWAY_GZ * BLOCK_SIZE + BLOCK_SIZE / 2;
    const NORTH_HWY_GX = -10;
    const NORTH_HWY_X = NORTH_HWY_GX * BLOCK_SIZE + BLOCK_SIZE / 2;

    const hwyH = new THREE.Mesh(new THREE.PlaneGeometry(CITY_SPAN - 40, 22), new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.36, metalness: 0.38, bumpMap: bumpTex, bumpScale: 0.03 }));
    hwyH.rotation.x = -Math.PI / 2; hwyH.position.set(0, 0.025, HIGHWAY_Z);
    const hwyV = new THREE.Mesh(new THREE.PlaneGeometry(22, CITY_SPAN - 40), new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.36, metalness: 0.38, bumpMap: bumpTex, bumpScale: 0.03 }));
    hwyV.rotation.x = -Math.PI / 2; hwyV.position.set(NORTH_HWY_X, 0.024, 0);
    scene.add(hwyH, hwyV);

    [-0.25, 0.25].forEach(off => {
        const lH = new THREE.Mesh(new THREE.PlaneGeometry(CITY_SPAN - 40, 0.18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        lH.rotation.x = -Math.PI / 2; lH.position.set(0, 0.04, HIGHWAY_Z + off);
        const lV = new THREE.Mesh(new THREE.PlaneGeometry(0.18, CITY_SPAN - 40), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        lV.rotation.x = -Math.PI / 2; lV.position.set(NORTH_HWY_X + off, 0.04, 0);
        scene.add(lH, lV);
    });

    const RIVER_GX = 11;
    const RIVER_X = RIVER_GX * BLOCK_SIZE;
    const RIVER_WIDTH = 44;
    const BRIDGE_GZ_LIST = [-90, -70, -52, -32, -12, 0, 12, 32, 52, 70, 90];

    const riverMesh = new THREE.Mesh(new THREE.PlaneGeometry(RIVER_WIDTH, CITY_SPAN), new THREE.MeshPhysicalMaterial({ color: 0x052c44, metalness: 0.85, roughness: 0.08, clearcoat: 1.0 }));
    riverMesh.rotation.x = -Math.PI / 2; riverMesh.position.set(RIVER_X, 0.04, 0);
    scene.add(riverMesh);

    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x161d29, roughness: 0.35, metalness: 0.42 });
    const archGeo = new THREE.TorusGeometry(23, 0.52, 10, 28, Math.PI);
    BRIDGE_GZ_LIST.forEach(gz => {
        const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
        const deckW = gz === HIGHWAY_GZ ? 22.0 : 15.0;
        const deck = new THREE.Mesh(createBeveledBlockGeo(RIVER_WIDTH + 6, 0.52, deckW, 0.12, 2), bridgeDeckMat); deck.position.set(RIVER_X, 0.24, bz);
        const centerLine = new THREE.Mesh(new THREE.PlaneGeometry(RIVER_WIDTH + 6, 0.28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); centerLine.position.set(RIVER_X, 0.51, bz);
        const archL = new THREE.Mesh(archGeo, portalSteelMat); archL.position.set(RIVER_X, 0.44, bz - deckW / 2 - 0.35);
        const archR = new THREE.Mesh(archGeo, portalSteelMat); archR.position.set(RIVER_X, 0.44, bz + deckW / 2 + 0.35);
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
        sctx.fillStyle = '#ffffff'; sctx.font = '900 34px Arial'; sctx.textAlign = 'center';
        sctx.fillText(title, 256, 62);
        sctx.fillStyle = borderHex; sctx.font = '800 20px Arial';
        sctx.fillText(subTitle, 256, 102);
        return new THREE.CanvasTexture(sc);
    }

    // 4. АРХИТЕКТУРНЫЕ ДОСТОПРИМЕЧАТЕЛЬНОСТИ С ФАСКАМИ И ДЕТАЛЯМИ
    // Международный Аэропорт
    const apX = -16 * BLOCK_SIZE, apZ = -16 * BLOCK_SIZE;
    const apGroup = new THREE.Group(); apGroup.position.set(apX, 0.24, apZ);
    const runway = new THREE.Mesh(new THREE.PlaneGeometry(36, 320).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, bumpMap: bumpTex, bumpScale: 0.03 }));
    runway.position.set(-48, 0.05, 0);
    for (let rz = -140; rz <= 140; rz += 24) {
        const stripe = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 12).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
        stripe.position.set(-48, 0.08, rz); apGroup.add(stripe);
    }
    const terminalBody = new THREE.Mesh(createBeveledBlockGeo(44, 18, 96, 0.85, 4), new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.18 }));
    terminalBody.position.set(14, 9, 0);
    const terminalRoof = new THREE.Mesh(createBeveledBlockGeo(50, 1.8, 102, 0.45, 3), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.82, roughness: 0.15 }));
    terminalRoof.position.set(14, 18.6, 0);
    const atcTower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.5, 42, 20), portalSteelMat); atcTower.position.set(22, 21, -56);
    const atcCabin = new THREE.Mesh(new THREE.CylinderGeometry(6.5, 4.8, 5, 20), new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, metalness: 0.2, roughness: 0.05, transmission: 0.5 })); atcCabin.position.set(22, 43, -56);
    const apSign = new THREE.Mesh(new THREE.PlaneGeometry(42, 7), new THREE.MeshBasicMaterial({ map: createSignBoardTex('#082f49', '#38bdf8', 'KIKLAUD AIRPORT', 'МЕЖДУНАРОДНЫЙ ТЕРМИНАЛ · ВХОД') }));
    apSign.position.set(14, 23, 49.5);
    const apDoorZ = apZ + 53;
    const apRing = new THREE.Mesh(new THREE.RingGeometry(2.6, 3.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }));
    apRing.position.set(apX + 14, 0.28, apDoorZ);
    apGroup.add(runway, terminalBody, terminalRoof, atcTower, atcCabin, apSign);
    scene.add(apGroup, apRing);
    colliders.push({ minX: apX - 10, maxX: apX + 38, minZ: apZ - 50, maxZ: apZ + 50 });
    buildingFootprints.push({ x: apX, z: apZ, w: 120, d: 280, isPark: true });
    interiorDoors.push({ id: 'bldg_airport', type: 'airport', title: 'Международный Аэропорт', x: apX + 14, z: apDoorZ, buildingX: apX, buildingZ: apZ, accentHex: 0x38bdf8 });

    // Деловой квартал Canary Wharf со скошенными гранями и шпилем
    const cwX = 4 * BLOCK_SIZE, cwZ = -2 * BLOCK_SIZE;
    const cwTowerMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.88, roughness: 0.14 });
    const cwT1 = new THREE.Mesh(createBeveledBlockGeo(24, 125, 24, 0.75, 4), cwTowerMat); cwT1.position.set(cwX - 14, 62.5, cwZ - 8);
    const cwPyramid = new THREE.Mesh(new THREE.ConeGeometry(16.5, 16, 4).rotateY(Math.PI / 4), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.15 })); cwPyramid.position.set(cwX - 14, 133, cwZ - 8);
    const cwT2 = new THREE.Mesh(createBeveledBlockGeo(22, 96, 22, 0.65, 4), cwTowerMat); cwT2.position.set(cwX + 15, 48, cwZ - 8);
    const cwBridge = new THREE.Mesh(createBeveledBlockGeo(14, 5, 7, 0.35, 3), salonGlassMat); cwBridge.position.set(cwX, 46, cwZ - 8);
    const cwSign = new THREE.Mesh(new THREE.PlaneGeometry(34, 6), new THREE.MeshBasicMaterial({ map: createSignBoardTex('#1e1b4b', '#facc15', 'CANARY WHARF', 'ДЕЛОВОЙ ЦЕНТР И АПАРТАМЕНТЫ') }));
    cwSign.position.set(cwX, 24, cwZ + 6.5);
    const cwDoorZ = cwZ + 11;
    const cwRing = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })); cwRing.position.set(cwX, 0.28, cwDoorZ);
    scene.add(cwT1, cwPyramid, cwT2, cwBridge, cwSign, cwRing);
    colliders.push({ minX: cwX - 28, maxX: cwX + 28, minZ: cwZ - 22, maxZ: cwZ + 6 });
    buildingFootprints.push({ x: cwX, z: cwZ - 8, w: 56, d: 28, isPark: false });
    interiorDoors.push({ id: 'bldg_canary', type: 'canary', title: 'Canary Wharf Tower', x: cwX, z: cwDoorZ, buildingX: cwX, buildingZ: cwZ, accentHex: 0xfacc15 });

    // Стадион Kiklaud Arena с закруглённой чашей
    const stX = 6 * BLOCK_SIZE, stZ = 8 * BLOCK_SIZE;
    const stGroup = new THREE.Group(); stGroup.position.set(stX, 0.25, stZ);
    const pitch = new THREE.Mesh(new THREE.PlaneGeometry(66, 94).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.78 })); pitch.position.y = 0.08;
    const standMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 });
    const bowlN = new THREE.Mesh(createBeveledBlockGeo(88, 16, 12, 0.65, 3), standMat); bowlN.position.set(0, 8, -52);
    const bowlS = new THREE.Mesh(createBeveledBlockGeo(88, 16, 12, 0.65, 3), standMat); bowlS.position.set(0, 8, 52);
    const bowlW = new THREE.Mesh(createBeveledBlockGeo(12, 16, 114, 0.65, 3), standMat); bowlW.position.set(-40, 8, 0);
    const bowlE = new THREE.Mesh(createBeveledBlockGeo(12, 16, 114, 0.65, 3), standMat); bowlE.position.set(40, 8, 0);
    const stSign = new THREE.Mesh(new THREE.PlaneGeometry(34, 6.2), new THREE.MeshBasicMaterial({ map: createSignBoardTex('#052e16', '#4ade80', 'KIKLAUD ARENA', 'СТАДИОН · ФУТБОЛЬНЫЕ МАТЧИ') })); stSign.position.set(0, 21, 58.5);
    stGroup.add(pitch, bowlN, bowlS, bowlW, bowlE, stSign);
    const stDoorZ = stZ + 62;
    const stRing = new THREE.Mesh(new THREE.RingGeometry(2.5, 3.6, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })); stRing.position.set(stX, 0.28, stDoorZ);
    scene.add(stGroup, stRing);
    colliders.push({ minX: stX - 46, maxX: stX + 46, minZ: stZ - 58, maxZ: stZ + 58 });
    buildingFootprints.push({ x: stX, z: stZ, w: 92, d: 116, isPark: true });
    interiorDoors.push({ id: 'stadium_main', type: 'stadium', title: 'Стадион Kiklaud Arena', x: stX, z: stDoorZ, buildingX: stX, buildingZ: stZ, accentHex: 0x22c55e });

    function registerLandmarkBuilding(cfg) {
        const bx = cfg.gx * BLOCK_SIZE, bz = cfg.gz * BLOCK_SIZE;
        const base = new THREE.Mesh(createBeveledBlockGeo(cfg.w, cfg.h, cfg.d, 0.55, 3), cfg.wallMat || salonDarkMat);
        base.position.set(bx, cfg.h / 2, bz - 4); base.castShadow = true; base.receiveShadow = true;

        // Архитектурный карниз и пилястры с фасками
        const cornice = new THREE.Mesh(createBeveledBlockGeo(cfg.w + 1.1, 0.65, cfg.d + 1.1, 0.16, 2), portalSteelMat);
        cornice.position.set(bx, cfg.h + 0.1, bz - 4);
        const neon = new THREE.Mesh(createBeveledBlockGeo(cfg.w + 0.6, 0.35, cfg.d + 0.6, 0.08, 2), new THREE.MeshBasicMaterial({ color: cfg.accentHex }));
        neon.position.set(bx, cfg.h + 0.45, bz - 4);

        // Входной портал с козырьком и ручками
        const canopy = new THREE.Mesh(createBeveledBlockGeo(6.4, 0.45, 3.2, 0.12, 2), portalSteelMat);
        canopy.position.set(bx, 3.8, bz + cfg.d / 2 - 2.6);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(cfg.w, 28), 5.2), new THREE.MeshBasicMaterial({ map: createSignBoardTex(cfg.bgHex, cfg.borderHex, cfg.title, cfg.subTitle) }));
        sign.position.set(bx, cfg.h + 3.4, bz + cfg.d / 2 - 3.6);

        const doorZ = bz + cfg.d / 2 + 2.5;
        const doorRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 3.2, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: cfg.accentHex, side: THREE.DoubleSide }));
        doorRing.position.set(bx, 0.28, doorZ);
        scene.add(base, cornice, neon, canopy, sign, doorRing);

        colliders.push({ minX: bx - cfg.w / 2 - 0.5, maxX: bx + cfg.w / 2 + 0.5, minZ: bz - 4 - cfg.d / 2 - 0.5, maxZ: bz - 4 + cfg.d / 2 + 0.5 });
        buildingFootprints.push({ x: bx, z: bz - 4, w: cfg.w, d: cfg.d, isPark: false });
        const doorObj = { id: cfg.id, type: cfg.type, title: cfg.title, x: bx, z: doorZ, buildingX: bx, buildingZ: bz, accentHex: cfg.accentHex, estateId: cfg.estateId || null };
        interiorDoors.push(doorObj);
        return doorObj;
    }

    const taxiBaseCenter = { x: -2 * BLOCK_SIZE, z: 2 * BLOCK_SIZE, spawnX: -2 * BLOCK_SIZE + 8, spawnZ: 2 * BLOCK_SIZE + 16, name: 'База Таксопарка Kiklaud' };
    registerLandmarkBuilding({ id: 'bldg_taxibase', type: 'taxibase', title: 'KIKLAUD TAXI BASE', subTitle: 'ДИСПЕТЧЕРСКАЯ · ВХОД ПЕШКОМ', gx: -2, gz: 2, w: 28, h: 8, d: 14, accentHex: 0xeab308, bgHex: '#18181b', borderHex: '#facc15' });
    const cityHallDoor = registerLandmarkBuilding({ id: 'bldg_cityhall', type: 'cityhall', title: 'ОВАЛЬНЫЙ КАБИНЕТ · МЭРИЯ', subTitle: 'ПРАВИТЕЛЬСТВО И БИРЖА ТРУДА', gx: 0, gz: -2, w: 40, h: 22, d: 30, accentHex: 0xa855f7, bgHex: '#2e1065', borderHex: '#c084fc', wallMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }) });
    const carsharingDoor = registerLandmarkBuilding({ id: 'bldg_carsharing', type: 'carsharing', title: 'KIKLAUD DRIVE', subTitle: 'КАРШЕРИНГ И АРЕНДА АВТО', gx: -3, gz: 2, w: 28, h: 8.5, d: 16, accentHex: 0xf43f5e, bgHex: '#4c0519', borderHex: '#fb7185' });
    const salonDoor = registerLandmarkBuilding({ id: 'bldg_salon', type: 'salon', title: 'KIKLAUD MOTORS', subTitle: 'АВТОСАЛОН: BMW · TESLA · AUDI · AMG', gx: -1, gz: -1, w: 34, h: 12, d: 26, accentHex: 0xec4899, bgHex: '#1e1b4b', borderHex: '#f472b6', wallMat: salonGlassMat });
    const estateDoor = registerLandmarkBuilding({ id: 'bldg_estate', type: 'estate', title: 'СБЕРБАНК & ESTATE', subTitle: 'БАНК, НЕДВИЖИМОСТЬ И БИЗНЕСЫ', gx: 1, gz: -1, w: 32, h: 36, d: 26, accentHex: 0x22c55e, bgHex: '#052e16', borderHex: '#4ade80', wallMat: new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.78, roughness: 0.18 }) });
    const hospitalDoor = registerLandmarkBuilding({ id: 'bldg_hospital', type: 'hospital', title: 'СОВРЕМЕННЫЙ ГОСПИТАЛЬ', subTitle: 'МЕДЦЕНТР И ПАЛАТЫ · ВХОД', gx: -5, gz: -4, w: 42, h: 20, d: 28, accentHex: 0xef4444, bgHex: '#450a0a', borderHex: '#f87171', wallMat: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.3 }) });
    const galleryDoor = registerLandmarkBuilding({ id: 'bldg_gallery', type: 'gallery', title: 'KIKLAUD ART GALLERY', subTitle: 'ГАЛЕРЕЯ СОВРЕМЕННОГО ИСКУССТВА', gx: -4, gz: -2, w: 32, h: 14, d: 24, accentHex: 0xf472b6, bgHex: '#500724', borderHex: '#f9a8d4', wallMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 }) });
    const datacenterDoor = registerLandmarkBuilding({ id: 'bldg_datacenter', type: 'datacenter', title: 'KIKLAUD DATA CENTER', subTitle: 'СЕРВЕРНЫЙ КЛАСТЕР И ОБЛАКО', gx: 5, gz: 5, w: 38, h: 14, d: 28, accentHex: 0x06b6d4, bgHex: '#083344', borderHex: '#22d3ee', wallMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.2 }) });
    const cafeDoor = registerLandmarkBuilding({ id: 'bldg_cafe', type: 'cafe', title: 'РЕСТОРАН «КРАСНОГОРСК»', subTitle: 'ЛЕНИНГРАДСКОЕ ШОССЕ · КАФЕ', gx: 3, gz: -4, w: 30, h: 10, d: 22, accentHex: 0xf97316, bgHex: '#431407', borderHex: '#fb923c', wallMat: new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.5 }) });

    ESTATE_DB.forEach(est => {
        if (['house_canary', 'biz_airport', 'biz_gallery', 'biz_dc', 'biz_cafe'].includes(est.id)) return;
        const ex = est.gx * BLOCK_SIZE, ez = est.gz * BLOCK_SIZE + 23.5;
        const mColor = est.type === 'Бизнес' ? 0xfacc15 : 0x22c55e;
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.8, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: mColor, side: THREE.DoubleSide }));
        ring.position.set(ex, 0.28, ez); scene.add(ring);
        interiorDoors.push({ id: 'est_' + est.id, type: est.type === 'Бизнес' ? 'business_int' : 'apartment_int', title: est.name, x: ex, z: ez, buildingX: ex, buildingZ: est.gz * BLOCK_SIZE, accentHex: mColor, estateId: est.id });
    });

    const stuntRamps = [
        { id: 'ramp_1', x: 0, z: 4 * BLOCK_SIZE + 34, reward: 5000, label: 'Трамплин пр-т Гагарина' },
        { id: 'ramp_2', x: 8 * BLOCK_SIZE + 34, z: HIGHWAY_Z, reward: 8500, label: 'Трамплин Ленинградское ш.' },
        { id: 'ramp_3', x: 16 * BLOCK_SIZE + 34, z: 0, reward: 12000, label: 'Трамплин г. Новоград' }
    ];
    const rampGeo = createBeveledBlockGeo(9, 1.4, 16, 0.22, 3);
    const rampMat = new THREE.MeshStandardMaterial({ color: 0xf97316, metalness: 0.65, roughness: 0.28 });
    stuntRamps.forEach(rm => {
        const rampMesh = new THREE.Mesh(rampGeo, rampMat); rampMesh.position.set(rm.x, 0.9, rm.z); rampMesh.rotation.x = -0.22;
        scene.add(rampMesh);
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
        const bag = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 14), giftBagMat); bag.position.y = 1.15;
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 10, 20).rotateX(Math.PI / 2), giftRibbonMat); band.position.y = 2.0;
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

    const roofOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.45 });
    const gasSignTex = createSignBoardTex('#431407', '#fb923c', 'KIKLAUD FUEL', 'АИ-95 · АИ-100 · ДТ');
    const stoSignTex = createSignBoardTex('#082f49', '#38bdf8', 'АВТОМОЙКА И СТО', 'ЧИП-ТЮНИНГ · ПОДВЕСКА · ДЕТЕЙЛИНГ');

    gasStations.forEach(gs => {
        const canopy = new THREE.Mesh(createBeveledBlockGeo(22, 1.2, 15, 0.35, 3), roofOrangeMat); canopy.position.set(gs.x, 5.6, gs.z - 2);
        const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: gasSignTex })); signBoard.position.set(gs.x, 7.6, gs.z + 5.6);
        const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.5, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })); ring.position.set(gs.x, 0.28, gs.z + 8.5);
        scene.add(canopy, signBoard, ring);
    });
    tuningStations.forEach(ts => {
        const backWall = new THREE.Mesh(createBeveledBlockGeo(20, 6.4, 1.4, 0.25, 2), salonDarkMat); backWall.position.set(ts.x, 3.2, ts.z - 9);
        const roof = new THREE.Mesh(createBeveledBlockGeo(21, 1.1, 14.5, 0.3, 3), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.55 })); roof.position.set(ts.x, 6.8, ts.z - 3);
        const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.4), new THREE.MeshBasicMaterial({ map: stoSignTex })); signBoard.position.set(ts.x, 8.8, ts.z + 4.3);
        const zoneRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })); zoneRing.position.set(ts.x, 0.28, ts.z + 8.5);
        scene.add(backWall, roof, signBoard, zoneRing);
    });

    // 5. ДЕТАЛИЗИРОВАННЫЙ 3D-ИНТЕРЬЕР СО СКРУГЛЁННОЙ МЕБЕЛЬЮ И ОБЪЁМНЫМИ РАМАМИ
    const INTERIOR_Y = 400;
    const interiorRoomGroup = new THREE.Group();
    interiorRoomGroup.position.set(0, INTERIOR_Y, 0); interiorRoomGroup.visible = false;
    scene.add(interiorRoomGroup);

    const intFloor = new THREE.Mesh(createBeveledBlockGeo(28, 0.5, 24, 0.1, 2), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.15 })); intFloor.position.set(0, -0.25, 0);
    const intCeil = new THREE.Mesh(createBeveledBlockGeo(28, 0.5, 24, 0.1, 2), new THREE.MeshStandardMaterial({ color: 0xf8fafc })); intCeil.position.set(0, 6.4, 0);
    const intWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
    const wBack = new THREE.Mesh(createBeveledBlockGeo(28, 6.4, 0.6, 0.12, 2), intWallMat); wBack.position.set(0, 3.2, -12);
    const wFront = new THREE.Mesh(createBeveledBlockGeo(28, 6.4, 0.6, 0.12, 2), intWallMat); wFront.position.set(0, 3.2, 12);
    const wLeft = new THREE.Mesh(createBeveledBlockGeo(0.6, 6.4, 24, 0.12, 2), intWallMat); wLeft.position.set(-14, 3.2, 0);
    const wRight = new THREE.Mesh(createBeveledBlockGeo(0.6, 6.4, 24, 0.12, 2), intWallMat); wRight.position.set(14, 3.2, 0);

    const ovalDesk = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.1, 1.05, 32), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.3, metalness: 0.2 })); ovalDesk.position.set(0, 0.52, -7.2);
    const blueRug = new THREE.Mesh(new THREE.CircleGeometry(6.5, 36).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.85 })); blueRug.position.set(0, 0.02, -3.5);
    const sofaSeat = new THREE.Mesh(createBeveledBlockGeo(5.5, 0.55, 1.8, 0.18, 4), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 })); sofaSeat.position.set(-8.5, 0.35, 2);
    const sofaBack = new THREE.Mesh(createBeveledBlockGeo(5.5, 0.85, 0.45, 0.16, 4), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 })); sofaBack.position.set(-8.5, 0.78, 1.3);
    const serverRack1 = new THREE.Mesh(createBeveledBlockGeo(1.8, 4.2, 2.2, 0.15, 3), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.82, roughness: 0.2 })); serverRack1.position.set(9.5, 2.1, -6);
    const serverRack2 = serverRack1.clone(); serverRack2.position.set(9.5, 2.1, -2);
    const artFrame1 = new THREE.Mesh(createBeveledBlockGeo(4.4, 2.8, 0.22, 0.08, 3), new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7 })); artFrame1.position.set(-6, 3.2, -11.55);
    const artFrame2 = new THREE.Mesh(createBeveledBlockGeo(4.4, 2.8, 0.22, 0.08, 3), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.7 })); artFrame2.position.set(6, 3.2, -11.55);
    const terminalRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })); terminalRing.position.set(0, 0.04, -3.5);
    const intLight = new THREE.PointLight(0xffffff, 1.5, 42); intLight.position.set(0, 5.4, 0);

    interiorRoomGroup.add(intFloor, intCeil, wBack, wFront, wLeft, wRight, ovalDesk, blueRug, sofaSeat, sofaBack, serverRack1, serverRack2, artFrame1, artFrame2, terminalRing, intLight);

    // 6. АРХИТЕКТУРНЫЕ ФАСАДЫ ЗДАНИЙ С РЕЛЬЕФНЫМИ ОКОННЫМИ РАМАМИ (BUMP MAP)
    function makeArchitecturalFacade(baseColor, glassDark, glassLit, frameColor) {
        const fc = document.createElement('canvas'); fc.width = 256; fc.height = 512;
        const fctx = fc.getContext('2d');
        const ec = document.createElement('canvas'); ec.width = 256; ec.height = 512;
        const ectx2 = ec.getContext('2d');
        const bmc = document.createElement('canvas'); bmc.width = 256; bmc.height = 512;
        const bmctx = bmc.getContext('2d');

        fctx.fillStyle = baseColor; fctx.fillRect(0, 0, 256, 512);
        ectx2.fillStyle = '#000000'; ectx2.fillRect(0, 0, 256, 512);
        bmctx.fillStyle = '#c8c8c8'; bmctx.fillRect(0, 0, 256, 512);

        fctx.fillStyle = frameColor; bmctx.fillStyle = '#ffffff';
        for (let y = 0; y < 512; y += 20) { fctx.fillRect(0, y, 256, 3); bmctx.fillRect(0, y, 256, 3); }

        const cols = 8, rows = 24, padX = 7, padY = 4;
        const wW = (256 - padX * (cols + 1)) / cols, wH = (512 - padY * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
                const wx = padX + col * (wW + padX), wy = padY + r * (wH + padY);
                const isLit = ((r * 11 + col * 19 + r * col) % 6 === 0);
                fctx.fillStyle = isLit ? glassLit : glassDark;
                fctx.fillRect(wx, wy, wW, wH);
                bmctx.fillStyle = '#282828'; // Углубление оконного проёма
                bmctx.fillRect(wx, wy, wW, wH);
                if (isLit) { ectx2.fillStyle = glassLit; ectx2.fillRect(wx, wy, wW, wH); }
            }
        }
        return { map: new THREE.CanvasTexture(fc), emissiveMap: new THREE.CanvasTexture(ec), bumpMap: new THREE.CanvasTexture(bmc) };
    }

    const fCondo = makeArchitecturalFacade('#0f172a', '#1e3a8a', '#fef08a', '#38bdf8');
    const fGlass = makeArchitecturalFacade('#0c1629', '#0284c7', '#bae6fd', '#0369a1');
    const fPanel = makeArchitecturalFacade('#3b4759', '#0f172a', '#fde68a', '#475569');
    const fBrick = makeArchitecturalFacade('#5c3d33', '#18202c', '#fed7aa', '#291d1a');
    const fCottage = makeArchitecturalFacade('#78553a', '#1e293b', '#fef08a', '#451a03');

    const styles = [
        new THREE.MeshStandardMaterial({ map: fCondo.map, emissiveMap: fCondo.emissiveMap, bumpMap: fCondo.bumpMap, bumpScale: 0.08, emissive: 0xfef08a, emissiveIntensity: 0.78, metalness: 0.82, roughness: 0.16 }),
        new THREE.MeshStandardMaterial({ map: fGlass.map, emissiveMap: fGlass.emissiveMap, bumpMap: fGlass.bumpMap, bumpScale: 0.08, emissive: 0x7dd3fc, emissiveIntensity: 0.72, metalness: 0.88, roughness: 0.14 }),
        new THREE.MeshStandardMaterial({ map: fPanel.map, emissiveMap: fPanel.emissiveMap, bumpMap: fPanel.bumpMap, bumpScale: 0.08, emissive: 0xfde68a, emissiveIntensity: 0.65, roughness: 0.62 }),
        new THREE.MeshStandardMaterial({ map: fBrick.map, emissiveMap: fBrick.emissiveMap, bumpMap: fBrick.bumpMap, bumpScale: 0.08, emissive: 0xfed7aa, emissiveIntensity: 0.65, roughness: 0.72 }),
        new THREE.MeshStandardMaterial({ map: fCottage.map, emissiveMap: fCottage.emissiveMap, bumpMap: fCottage.bumpMap, bumpScale: 0.08, emissive: 0xfef08a, emissiveIntensity: 0.60, roughness: 0.75 })
    ];

    const instBuckets = [[], [], [], [], []];
    const corniceList = [];
    const sidewalkList = [];
    const lawnList = [];
    const manholeList = [];
    const grateList = [];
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
        corniceList.push({ x, y: h + 0.45, z, w: w + 0.85, d: d + 0.85 });
        if (hasGableRoof) roofList.push({ x, y: h + 1.9, z, w: w + 1.2, d: d + 1.2 });
        colliders.push({ minX: x - w / 2 - 0.5, maxX: x + w / 2 + 0.5, minZ: z - d / 2 - 0.5, maxZ: z + d / 2 + 0.5 });
        if (Math.abs(x) < 3400 && Math.abs(z) < 3400) buildingFootprints.push({ x, z, w, d, isPark: false });
    }

    const BUILD_RADIUS = 105;
    for (let gx = -BUILD_RADIUS; gx <= BUILD_RADIUS; gx++) {
        for (let gz = -BUILD_RADIUS; gz <= BUILD_RADIUS; gz++) {
            const areaName = getCityZone(gx, gz);
            const isNature = (areaName === 'Загородный округ');
            if (isNature && (Math.abs(gx) % 2 !== 0 || Math.abs(gz) % 2 !== 0)) continue;

            const cx = gx * BLOCK_SIZE, cz = gz * BLOCK_SIZE;

            if (!isNature && Math.abs(gx) < 75 && Math.abs(gz) < 75 && (gx + gz) % 2 === 0) {
                const rx = cx + BLOCK_SIZE / 2, rz = cz + BLOCK_SIZE / 2;
                roadNodes.push({ x: rx, z: rz, curbX: cx + 22.0, curbZ: rz - 6.8, pedX: cx + 21.5, pedZ: rz - 10.5, area: areaName, gx, gz });

                // Люки и ливневые решётки на перекрёстках
                if (Math.abs(gx) <= 22 && Math.abs(gz) <= 22) {
                    manholeList.push({ x: rx + 2.8, z: rz + 2.8 });
                    grateList.push({ x: cx + 24.2, z: rz - 8.2 });
                }

                if ((Math.abs(gx) <= 8 && Math.abs(gz) <= 8 && (gx + gz) % 4 === 0) || (gz === HIGHWAY_GZ && gx % 5 === 0 && Math.abs(gx) < 60)) {
                    if (Math.abs(rx - RIVER_X) > 20) {
                        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 12), portalSteelMat); pole.position.set(rx - 9.2, 2.6, rz - 9.2);
                        const boxBody = new THREE.Mesh(createBeveledBlockGeo(0.42, 1.15, 0.34, 0.06, 2), salonDarkMat); boxBody.position.set(rx - 9.2, 4.45, rz - 9.05);
                        const redMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
                        const yelMat = new THREE.MeshBasicMaterial({ color: 0x422006 });
                        const grnMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
                        const bRed = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), redMat); bRed.position.set(rx - 9.2, 4.80, rz - 8.86);
                        const bYel = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), yelMat); bYel.position.set(rx - 9.2, 4.45, rz - 8.86);
                        const bGrn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), grnMat); bGrn.position.set(rx - 9.2, 4.10, rz - 8.86);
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
                continue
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
        const swMesh = new THREE.InstancedMesh(beveledSidewalkGeo, sidewalkPavingMat, sidewalkList.length);
        sidewalkList.forEach((p, idx) => { dummy.position.set(p.x, 0.14, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); swMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(swMesh);
    }

    if (lawnList.length > 0) {
        const lawnMesh = new THREE.InstancedMesh(beveledLawnGeo, new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }), lawnList.length);
        lawnList.forEach((p, idx) => { dummy.position.set(p.x, 0.14, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); lawnMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(lawnMesh);
    }

    if (manholeList.length > 0) {
        const mhMesh = new THREE.InstancedMesh(manholeGeo, manholeMat, manholeList.length);
        manholeList.forEach((p, idx) => { dummy.position.set(p.x, 0.03, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); mhMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(mhMesh);
    }

    if (grateList.length > 0) {
        const grMesh = new THREE.InstancedMesh(grateGeo, grateMat, grateList.length);
        grateList.forEach((p, idx) => { dummy.position.set(p.x, 0.03, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); grMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(grMesh);
    }

    const beveledBuildingUnit = createBeveledBlockGeo(1, 1, 1, 0.028, 3);
    instBuckets.forEach((list, sIdx) => {
        if (list.length === 0) return;
        const im = new THREE.InstancedMesh(beveledBuildingUnit, styles[sIdx], list.length);
        list.forEach((b, idx) => { dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, b.h, b.d); dummy.updateMatrix(); im.setMatrixAt(idx, dummy.matrix); });
        scene.add(im);
    });

    if (corniceList.length > 0) {
        const cm = new THREE.InstancedMesh(beveledBuildingUnit, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.35 }), corniceList.length);
        corniceList.forEach((b, idx) => { dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.55, b.d); dummy.updateMatrix(); cm.setMatrixAt(idx, dummy.matrix); });
        scene.add(cm);
    }

    if (roofList.length > 0) {
        const roofCone = new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4);
        const rm = new THREE.InstancedMesh(roofCone, new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }), roofList.length);
        roofList.forEach((r, idx) => { dummy.position.set(r.x, r.y, r.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(r.w, 3.2, r.d); dummy.updateMatrix(); rm.setMatrixAt(idx, dummy.matrix); });
        scene.add(rm);
    }

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723, roughness: 0.85 });
    if (treeTrunkList.length > 0) {
        const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.42, 3.0, 12), trunkMat, treeTrunkList.length);
        const cm = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(2.6, 2), new THREE.MeshStandardMaterial({ color: 0x1b4332, roughness: 0.78 }), treeCrownList.length);
        treeTrunkList.forEach((t, idx) => {
            dummy.position.set(t.x, 1.5, t.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); tm.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(t.x, 4.0, t.z); dummy.updateMatrix(); cm.setMatrixAt(idx, dummy.matrix);
        });
        scene.add(tm, cm);
    }
    if (pineTrunkList.length > 0) {
        const pineMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.8 });
        const ptm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.20, 0.38, 2.6, 12), trunkMat, pineTrunkList.length);
        const pt1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 3.8, 14), pineMat, pineTier1List.length);
        const pt2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 3.0, 14), pineMat, pineTier2List.length);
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
