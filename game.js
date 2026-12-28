function loadThreeScript(url) {
    return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = url; s.onload = resolve; s.onerror = reject;
        document.head.appendChild(s);
    });
}

(async function startEngine() {
    if (typeof THREE === 'undefined') {
        const mirrors = [
            ['https:/', 'cloudflare.com', 'ajax', 'libs', 'three.js', 'r128', 'three.min.js'].join('/'),
            ['https:/', 'cdn.jsdelivr.net', 'npm', 'three@0.128.0', 'build', 'three.min.js'].join('/'),
            ['https:/', 'unpkg.com', 'three@0.128.0', 'build', 'three.min.js'].join('/')
        ];
        for (let i = 0; i < mirrors.length; i++) {
            try { await loadThreeScript(mirrors[i]); if (typeof THREE !== 'undefined') break; } catch (e) {}
        }
    }
    if (typeof THREE !== 'undefined' && typeof buildCityEnvironment === 'function') initGameLoop();
})();

function initGameLoop() {
    const canvas = document.getElementById('game-canvas');
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.26;

    const scene = new THREE.Scene();

    function createSkyTexture(topHex, midHex, botHex) {
        const c = document.createElement('canvas'); c.width = 32; c.height = 256;
        const ctx = c.getContext('2d');
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, topHex); g.addColorStop(0.55, midHex); g.addColorStop(1, botHex);
        ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 256);
        return new THREE.CanvasTexture(c);
    }

    const skyPresets = [
        { top: '#1e3a8a', mid: '#60a5fa', bot: '#fde68a', fog: 0x93c5fd, sunCol: 0xfff7ed, sunInt: 2.0, hemiInt: 1.2 },
        { top: '#0f172a', mid: '#334155', bot: '#ea580c', fog: 0x475569, sunCol: 0xfdba74, sunInt: 1.55, hemiInt: 0.88 },
        { top: '#020617', mid: '#0f172a', bot: '#1e293b', fog: 0x091124, sunCol: 0x7dd3fc, sunInt: 0.72, hemiInt: 0.55 },
        { top: '#1e1b4b', mid: '#4f46e5', bot: '#fb923c', fog: 0x64748b, sunCol: 0xfed7aa, sunInt: 1.45, hemiInt: 0.85 }
    ];

    scene.background = new THREE.Color(skyPresets[0].fog);
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(2800, 18, 12),
        new THREE.MeshBasicMaterial({ map: createSkyTexture(skyPresets[0].top, skyPresets[0].mid, skyPresets[0].bot), side: THREE.BackSide, depthWrite: false, fog: false })
    );
    scene.add(skyDome);
    scene.fog = new THREE.FogExp2(skyPresets[0].fog, 0.00065);

    const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 2900);
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, skyPresets[0].hemiInt);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(skyPresets[0].sunCol, skyPresets[0].sunInt);
    dirLight.position.set(180, 260, 140);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024; dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.left = -160; dirLight.shadow.camera.right = 160;
    dirLight.shadow.camera.top = 160; dirLight.shadow.camera.bottom = -160;
    scene.add(dirLight);

    let gameMinutes = 8 * 60;
    let lastSkyPhase = -1;

    function updateAutoTimeOfDay(dt) {
        gameMinutes = (gameMinutes + dt * (60 / 45)) % 1440;
        const hrs = Math.floor(gameMinutes / 60);
        const mins = Math.floor(gameMinutes % 60);
        const clockEl = document.getElementById('hud-clock');
        if (clockEl) clockEl.textContent = String(hrs).padStart(2, '0') + ':' + String(mins).padStart(2, '0');
        if (activeInterior) return;

        let phaseIdx = 0;
        if (hrs >= 18 && hrs < 21) phaseIdx = 1;
        else if (hrs >= 21 || hrs < 5) phaseIdx = 2;
        else if (hrs >= 5 && hrs < 8) phaseIdx = 3;

        if (phaseIdx !== lastSkyPhase) {
            lastSkyPhase = phaseIdx;
            const sp = skyPresets[phaseIdx];
            skyDome.material.map = createSkyTexture(sp.top, sp.mid, sp.bot);
            skyDome.material.needsUpdate = true;
            scene.background.setHex(sp.fog); scene.fog.color.setHex(sp.fog);
            dirLight.color.setHex(sp.sunCol); dirLight.intensity = sp.sunInt; hemiLight.intensity = sp.hemiInt;
        }
    }

    const world = buildCityEnvironment(scene, renderer);
    const {
        BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_GX, RIVER_X, RIVER_WIDTH, BRIDGE_GZ_LIST,
        HIGHWAY_Z, NORTH_HWY_X, INTERIOR_Y, interiorRoomGroup, interiorDoors, giftMeshes,
        taxiBaseCenter, cityHallDoor, carsharingDoor, salonDoor, estateDoor, hospitalDoor, schoolDoor, collegeDoor, logisticsDoor,
        gasStations, tuningStations, colliders, roadNodes, trafficLights, buildingFootprints
    } = world;

    function createSideCheckersTexture() {
        const c = document.createElement('canvas'); c.width = 256; c.height = 64;
        const ctx = c.getContext('2d');
        for (let col = 0; col < 12; col++) {
            for (let row = 0; row < 3; row++) {
                ctx.fillStyle = (col + row) % 2 === 0 ? '#0f172a' : 'rgba(255,255,255,0.85)';
                ctx.fillRect(10 + col * 12, 14 + row * 12, 12, 12);
            }
        }
        ctx.fillStyle = '#0f172a'; ctx.font = '900 28px Arial'; ctx.fillText('TAXI', 162, 42);
        return new THREE.CanvasTexture(c);
    }

    function createRoofSignTexture() {
        const c = document.createElement('canvas'); c.width = 256; c.height = 64;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 256, 64);
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 250, 58);
        ctx.fillStyle = '#0f172a'; ctx.font = '900 36px Arial'; ctx.textAlign = 'center'; ctx.fillText('TAXI', 128, 45);
        return new THREE.CanvasTexture(c);
    }

    function createHeadlightGlowTexture() {
        const c = document.createElement('canvas'); c.width = 128; c.height = 128;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(186,230,253,0.72)'); g.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
        return new THREE.CanvasTexture(c);
    }
    const glowTex = createHeadlightGlowTexture();

    const carGroup = new THREE.Group();
    carGroup.position.set(taxiBaseCenter.spawnX, 0.24, taxiBaseCenter.spawnZ);
    scene.add(carGroup);
    const chassisPivot = new THREE.Group();
    carGroup.add(chassisPivot);

    const initCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
    const bodyMat = new THREE.MeshStandardMaterial({ color: initCar.color, metalness: 0.72, roughness: 0.16 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x070b14, metalness: 0.92, roughness: 0.08, transparent: true, opacity: 0.65 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45 });
    const leatherMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.94, roughness: 0.12 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0xef4444, metalness: 0.65, roughness: 0.25 });
    const rotorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.88, roughness: 0.28 });

    const CAR_GEOS = {};
    function makeExtrudeCar(pts, depth, bev) {
        const s = new THREE.Shape();
        s.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
        s.closePath();
        const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: bev, bevelThickness: bev });
        g.translate(0, 0, -depth / 2); g.rotateY(-Math.PI / 2);
        return g;
    }

    CAR_GEOS.core = makeExtrudeCar([[-1.35, 0.28], [-1.35, 0.96], [1.15, 0.96], [1.15, 0.28]], 1.88, 0.10);
    CAR_GEOS.hood = makeExtrudeCar([[1.05, 0.56], [1.05, 0.96], [2.34, 0.68], [2.34, 0.54]], 1.78, 0.08);
    CAR_GEOS.fBumper = makeExtrudeCar([[2.18, 0.25], [2.18, 0.68], [2.44, 0.55], [2.42, 0.25]], 1.92, 0.09);
    CAR_GEOS.trunk = makeExtrudeCar([[-2.36, 0.56], [-2.34, 0.98], [-1.68, 0.99], [-1.25, 0.97], [-1.25, 0.56]], 1.82, 0.08);
    CAR_GEOS.rBumper = makeExtrudeCar([[-2.40, 0.25], [-2.42, 0.64], [-2.12, 0.64], [-2.12, 0.25]], 1.92, 0.09);
    CAR_GEOS.sedanCabin = makeExtrudeCar([[-1.72, 0.94], [-1.26, 1.46], [0.26, 1.48], [1.24, 0.94]], 1.56, 0.07);
    CAR_GEOS.suvLower = makeExtrudeCar([[-2.22, 0.36], [-2.26, 1.15], [1.10, 1.15], [2.26, 1.05], [2.30, 0.36]], 1.98, 0.07);
    CAR_GEOS.suvCabin = makeExtrudeCar([[-2.14, 1.12], [-2.08, 1.88], [0.62, 1.88], [1.12, 1.12]], 1.78, 0.05);
    // Угловатый 3D-кузов Tesla Cybertruck
    CAR_GEOS.cyberBody = makeExtrudeCar([[-2.55, 0.42], [-2.55, 1.24], [-0.35, 1.82], [2.48, 0.84], [2.48, 0.42]], 2.04, 0.03);
    CAR_GEOS.cyberGlass = makeExtrudeCar([[-1.35, 1.22], [-0.35, 1.78], [1.35, 1.18]], 1.82, 0.02);
    // Высокий коммерческий фургон Mercedes-Benz Sprinter
    CAR_GEOS.vanBody = makeExtrudeCar([[-2.75, 0.36], [-2.75, 2.38], [1.15, 2.38], [1.65, 1.32], [2.52, 1.05], [2.55, 0.36]], 2.08, 0.06);
    CAR_GEOS.vanGlass = makeExtrudeCar([[1.12, 1.32], [1.15, 2.28], [1.62, 1.32]], 1.92, 0.03);

    const exteriorBodyGroup = new THREE.Group();
    chassisPivot.add(exteriorBodyGroup);

    const coreBody = new THREE.Mesh(CAR_GEOS.core, bodyMat);
    const hoodMesh = new THREE.Mesh(CAR_GEOS.hood, bodyMat);
    const frontBumperMesh = new THREE.Mesh(CAR_GEOS.fBumper, bodyMat);
    const trunkMesh = new THREE.Mesh(CAR_GEOS.trunk, bodyMat);
    const rearBumperMesh = new THREE.Mesh(CAR_GEOS.rBumper, bodyMat);
    const cabinGlass = new THREE.Mesh(CAR_GEOS.sedanCabin, glassMat);
    const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.05, 1.15), bodyMat); roofPanel.position.set(0, 1.54, -0.22);
    const altChassisMesh = new THREE.Mesh(CAR_GEOS.suvLower, bodyMat); altChassisMesh.visible = false;

    // Открытый 3D-салон и дуги безопасности для родстера Audi R8 Spyder
    const cabrioInteriorGroup = new THREE.Group();
    const r8Windshield = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.48, 0.05), glassMat);
    r8Windshield.position.set(0, 1.18, 0.85); r8Windshield.rotation.x = -0.78;
    [-0.42, 0.42].forEach(sx => {
        const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.12), leatherMat); seatBack.position.set(sx, 0.92, -0.22); seatBack.rotation.x = -0.22;
        const rollHoop = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 8, 16, Math.PI), chromeMat); rollHoop.position.set(sx, 1.22, -0.35);
        cabrioInteriorGroup.add(seatBack, rollHoop);
    });
    cabrioInteriorGroup.visible = false;

    exteriorBodyGroup.add(coreBody, hoodMesh, frontBumperMesh, trunkMesh, rearBumperMesh, cabinGlass, roofPanel, altChassisMesh, cabrioInteriorGroup);
// --- END GAME PART 1 ---
    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const drlMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    const leftTurnMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
    const rightTurnMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });

    [-0.72, 0.72].forEach(lx => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.14), trimMat);
        housing.position.set(lx, 0.65, 2.41);
        const glowPlane = new THREE.Mesh(
            new THREE.PlaneGeometry(0.85, 0.55),
            new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
        );
        glowPlane.position.set(lx, 0.65, 2.51);
        const roadBeam = new THREE.Mesh(
            new THREE.PlaneGeometry(1.5, 5.5).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false })
        );
        roadBeam.position.set(lx * 0.9, 0.05, 4.8);
        const drl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.14), drlMat); drl.position.set(lx, 0.57, 2.42);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.15, 0.12), brakeLightMat); tl.position.set(lx, 0.78, -2.46);
        exteriorBodyGroup.add(housing, glowPlane, roadBeam, drl, tl);
    });

    // Сплошная LED-балка спереди и сзади для Tesla Cybertruck
    const cyberFrontBar = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.06, 0.08), headLightMat);
    cyberFrontBar.position.set(0, 0.84, 2.50); cyberFrontBar.visible = false;
    const cyberRearBar = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.07, 0.08), brakeLightMat);
    cyberRearBar.position.set(0, 1.22, -2.56); cyberRearBar.visible = false;
    exteriorBodyGroup.add(cyberFrontBar, cyberRearBar);

    const ltFront = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.1), leftTurnMat); ltFront.position.set(0.96, 0.65, 2.38);
    const ltRear = ltFront.clone(); ltRear.position.set(0.98, 0.78, -2.44);
    const rtFront = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.1), rightTurnMat); rtFront.position.set(-0.96, 0.65, 2.38);
    const rtRear = rtFront.clone(); rtRear.position.set(-0.98, 0.78, -2.44);
    exteriorBodyGroup.add(ltFront, ltRear, rtFront, rtRear);

    const brandKitGroup = new THREE.Group();
    exteriorBodyGroup.add(brandKitGroup);

    const spoilerGroup = new THREE.Group();
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.05, 0.24), trimMat);
    wingBlade.position.set(0, 1.24, -2.18); wingBlade.rotation.x = 0.14;
    [-0.66, 0.66].forEach(sx => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.14), trimMat);
        leg.position.set(sx, 1.12, -2.16); spoilerGroup.add(leg);
    });
    spoilerGroup.add(wingBlade); spoilerGroup.visible = false;
    exteriorBodyGroup.add(spoilerGroup);

    const neonMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.05, 4.3).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    neonMesh.position.set(0, 0.05, 0); neonMesh.visible = false;
    carGroup.add(neonMesh);

    const sideCheckerMat = new THREE.MeshBasicMaterial({ map: createSideCheckersTexture(), transparent: true });
    const sideDecals = [];
    [-1.08, 1.08].forEach(sx => {
        const decal = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.34), sideCheckerMat);
        decal.position.set(sx, 0.72, -0.15);
        decal.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
        exteriorBodyGroup.add(decal); sideDecals.push(decal);
    });

    const taxiSignTex = createRoofSignTexture();
    const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.80, 0.20, 0.28),
        new THREE.MeshStandardMaterial({ map: taxiSignTex, emissive: 0xfacc15, emissiveMap: taxiSignTex, emissiveIntensity: 0.75 })
    );
    taxiSign.position.set(0, 1.65, -0.18);
    exteriorBodyGroup.add(taxiSign);

    function applyBrandBodyKit(car) {
        while (brandKitGroup.children.length > 0) brandKitGroup.remove(brandKitGroup.children[0]);
        if (kcShopOwned.includes('gold_wrap') && (car.owned || car.id === rentedCarId)) {
            bodyMat.color.setHex(0xfacc15); bodyMat.metalness = 0.94; bodyMat.roughness = 0.10;
        } else {
            bodyMat.color.setHex(car.color);
            bodyMat.metalness = car.bodyType === 'cybertruck' ? 0.92 : (car.id === 'vaz2107' ? 0.35 : 0.72);
            bodyMat.roughness = car.bodyType === 'cybertruck' ? 0.18 : (car.id === 'vaz2107' ? 0.42 : 0.16);
        }

        const bt = car.bodyType;
        const isStandard = (bt === 'sedan' || bt === 'liftback' || bt === 'sport' || bt === 'coupe' || bt === 'cabrio');
        coreBody.visible = isStandard; hoodMesh.visible = isStandard; frontBumperMesh.visible = isStandard;
        trunkMesh.visible = isStandard; rearBumperMesh.visible = isStandard;

        altChassisMesh.visible = !isStandard;
        if (bt === 'suv') { altChassisMesh.geometry = CAR_GEOS.suvLower; cabinGlass.geometry = CAR_GEOS.suvCabin; }
        else if (bt === 'cybertruck') { altChassisMesh.geometry = CAR_GEOS.cyberBody; cabinGlass.geometry = CAR_GEOS.cyberGlass; }
        else if (bt === 'van') { altChassisMesh.geometry = CAR_GEOS.vanBody; cabinGlass.geometry = CAR_GEOS.vanGlass; }
        else { cabinGlass.geometry = CAR_GEOS.sedanCabin; }

        cabinGlass.visible = (bt !== 'cabrio');
        cabrioInteriorGroup.visible = (bt === 'cabrio');
        roofPanel.visible = (bt === 'sedan' || bt === 'liftback' || bt === 'sport' || bt === 'coupe');
        cyberFrontBar.visible = (bt === 'cybertruck');
        cyberRearBar.visible = (bt === 'cybertruck');

        chassisPivot.scale.set(bt === 'van' ? 1.06 : 1.0, (bt === 'coupe' || bt === 'cabrio') ? 0.90 : 1.0, bt === 'van' ? 1.08 : 0.98);
        roofPanel.position.set(0, 1.54, -0.22);

        const isLuxury = car.tariff === 'Бизнес' || car.tariff === 'Премиум' || bt === 'van' || bt === 'cabrio';
        sideDecals.forEach(d => { d.visible = !isLuxury && currentJobId === 'taxi'; });
        taxiSign.visible = !isLuxury && currentJobId === 'taxi';
        taxiSign.position.set(0, bt === 'suv' ? 2.02 : 1.65, -0.18);

        const tune = getCarTuning(car.id);
        spoilerGroup.visible = (!!tune.spoiler || bt === 'cabrio' || car.id === 'bmwm4') && isStandard;
        neonMesh.visible = !!tune.neon;
        glassMat.opacity = tune.tint ? 0.88 : 0.65;

        if (bt === 'suv') {
            const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 16).rotateX(Math.PI / 2), trimMat); spareTire.position.set(0, 1.05, -2.36);
            const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.12), chromeMat); bullBar.position.set(0, 0.62, 2.38);
            brandKitGroup.add(spareTire, bullBar);
        } else if (car.grill === 'bmw') {
            [-0.24, 0.24].forEach(kx => {
                const rim = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.26, 0.08), chromeMat); rim.position.set(kx, 0.58, 2.46);
                const core = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.21, 0.09), trimMat); core.position.set(kx, 0.58, 2.465);
                brandKitGroup.add(rim, core);
            });
        } else if (car.grill === 'audi') {
            const hexGrill = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.30, 0.08), trimMat); hexGrill.position.set(0, 0.54, 2.47);
            const hexRim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.34, 0.06), chromeMat); hexRim.position.set(0, 0.54, 2.46);
            brandKitGroup.add(hexRim, hexGrill);
        } else if (bt !== 'cybertruck') {
            const frame = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.27, 0.08), chromeMat); frame.position.set(0, 0.58, 2.46);
            const core = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.09), trimMat); core.position.set(0, 0.58, 2.465);
            brandKitGroup.add(frame, core);
        }
    }

    const plateFront = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.04), new THREE.MeshBasicMaterial({ color: 0xffffff })); plateFront.position.set(0, 0.38, 2.49);
    const plateRear = plateFront.clone(); plateRear.position.set(0, 0.54, -2.49);
    exteriorBodyGroup.add(plateFront, plateRear);

    let blinkerState = 'none';
    window.toggleBlinker = function(mode) {
        initAudio();
        blinkerState = (blinkerState === mode) ? 'none' : mode;
        document.getElementById('blink-l').classList.toggle('active', blinkerState === 'left' || blinkerState === 'hazard');
        document.getElementById('blink-r').classList.toggle('active', blinkerState === 'right' || blinkerState === 'hazard');
        document.getElementById('blink-h').classList.toggle('active', blinkerState === 'hazard');
    };

    // --- 3D-КОКПИТ В СТИЛЕ LOGITECH G29 SIMULATOR (КАМЕРА 2) ---
    const cockpitGroup = new THREE.Group();
    const dashBase = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.22, 0.48), trimMat); dashBase.position.set(0, 0.78, 0.88);
    const centerConsole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.52), leatherMat); centerConsole.position.set(0, 0.55, 0.62);
    const gearShifterStick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.16, 8), chromeMat); gearShifterStick.position.set(0, 0.84, 0.55);
    const gearKnob = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), leatherMat); gearKnob.position.set(0, 0.92, 0.55);

    // Центральный мультимедийный экран навигатора в торпеде
    const naviScreen = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.17, 0.02), new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
    naviScreen.position.set(0, 0.95, 0.72); naviScreen.rotation.y = Math.PI;

    // 3D-педали внизу (двигаются при нажатии газа и тормоза!)
    const pedal3DBrake = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.02), chromeMat);
    pedal3DBrake.position.set(0.46, 0.36, 0.94); pedal3DBrake.rotation.x = -0.35;
    const pedal3DGas = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.15, 0.02), chromeMat);
    pedal3DGas.position.set(0.35, 0.36, 0.94); pedal3DGas.rotation.x = -0.35;

    const clusterCanvas = document.createElement('canvas'); clusterCanvas.width = 256; clusterCanvas.height = 64;
    const clCtx = clusterCanvas.getContext('2d');
    const clusterTex = new THREE.CanvasTexture(clusterCanvas);

    function update3DCockpitCluster(kmhVal, gearStr, fuelPct) {
        clCtx.fillStyle = '#040812'; clCtx.fillRect(0, 0, 256, 64);
        clCtx.strokeStyle = '#0ea5e9'; clCtx.lineWidth = 3; clCtx.strokeRect(2, 2, 252, 60);
        clCtx.fillStyle = '#38bdf8'; clCtx.font = '900 32px monospace'; clCtx.textAlign = 'left';
        clCtx.fillText(`${kmhVal} KM/H`, 14, 43);
        clCtx.fillStyle = '#facc15'; clCtx.font = '900 28px Arial';
        clCtx.fillText(gearStr, 165, 42);
        clCtx.fillStyle = fuelPct < 20 ? '#ef4444' : '#4ade80'; clCtx.font = '800 16px Arial';
        clCtx.fillText(`${fuelPct}%`, 202, 40);
        clusterTex.needsUpdate = true;
    }
    update3DCockpitCluster(0, 'P', 100);

    const clusterHood = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.15), leatherMat); clusterHood.position.set(0.42, 0.94, 0.78);
    const digitalCluster = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.09), new THREE.MeshBasicMaterial({ map: clusterTex }));
    digitalCluster.position.set(0.42, 0.94, 0.704); digitalCluster.rotation.y = Math.PI;

    // 3D-руль Logitech G29 с синей нулевой меткой, LED-индикатором оборотов и подрулевыми лепестками
    const steeringGroup = new THREE.Group();
    steeringGroup.position.set(0.42, 0.91, 0.56); steeringGroup.rotation.x = -0.34;
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.019, 10, 26), trimMat);
    const blueCenterStripe = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.042, 0.042), new THREE.MeshBasicMaterial({ color: 0x0284c7 }));
    blueCenterStripe.position.set(0, 0.165, 0);
    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.036, 14).rotateX(Math.PI / 2), leatherMat);
    const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.028, 0.018), chromeMat);
    const paddleL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.01), chromeMat); paddleL.position.set(0.11, 0.02, 0.025);
    const paddleR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.01), chromeMat); paddleR.position.set(-0.11, 0.02, 0.025);

    const g29Leds = [];
    const ledCols = [0x22c55e, 0x22c55e, 0xfacc15, 0xfacc15, 0xef4444, 0xef4444];
    for (let li = 0; li < 6; li++) {
        const ledMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
        const ledDot = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.008, 0.01), ledMat);
        ledDot.position.set(-0.032 + li * 0.013, 0.046, -0.019);
        steeringGroup.add(ledDot);
        g29Leds.push({ mat: ledMat, activeColor: ledCols[li] });
    }
    steeringGroup.add(wheelRim, blueCenterStripe, wheelHub, spokeH, paddleL, paddleR);

    cockpitGroup.add(dashBase, centerConsole, gearShifterStick, gearKnob, naviScreen, pedal3DBrake, pedal3DGas, clusterHood, digitalCluster, steeringGroup);

    const driverHandGroup = new THREE.Group();
    driverHandGroup.position.set(0.18, 0.72, 0.44);
    const phoneBody3D = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.185, 0.012), new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.7 }));
    driverHandGroup.add(phoneBody3D);
    cockpitGroup.add(driverHandGroup);

    let phoneLiftProgress = 0;
    let isPhoneOpen = false;
    let camMode = 0;
    chassisPivot.add(cockpitGroup);
    applyBrandBodyKit(initCar);

    const wheels = [];
    const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.30, 22).rotateZ(Math.PI / 2);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const rimBarrelGeo = new THREE.CylinderGeometry(0.29, 0.29, 0.31, 18).rotateZ(Math.PI / 2);
    const rotorGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.04, 16).rotateZ(Math.PI / 2);
    const wheelWellGeo = new THREE.CylinderGeometry(0.49, 0.49, 0.36, 16, 1, false, 0, Math.PI).rotateZ(Math.PI / 2);
    const wheelWellMat = new THREE.MeshBasicMaterial({ color: 0x04060a });

    [[-1.02, 0.42, 1.42], [1.02, 0.42, 1.42], [-1.02, 0.42, -1.42], [1.02, 0.42, -1.42]].forEach(pos => {
        const arch = new THREE.Mesh(wheelWellGeo, wheelWellMat); arch.position.set(pos[0] * 0.96, pos[1], pos[2]); carGroup.add(arch);
        const rotor = new THREE.Mesh(rotorGeo, rotorMat); rotor.position.set(pos[0] * 0.92, pos[1], pos[2]);
        const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), caliperMat); caliper.position.set(pos[0] * 0.92, pos[1] + 0.13, pos[2] + (pos[2] > 0 ? -0.13 : 0.13));
        carGroup.add(rotor, caliper);

        const wGroup = new THREE.Group();
        const tire = new THREE.Mesh(tireGeo, tireMat);
        const rimBarrel = new THREE.Mesh(rimBarrelGeo, trimMat);
        const outerLip = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.015, 8, 20).rotateY(Math.PI / 2), chromeMat); outerLip.position.x = pos[0] > 0 ? 0.15 : -0.15;
        const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.33, 12).rotateZ(Math.PI / 2), chromeMat);
        wGroup.add(tire, rimBarrel, outerLip, centerCap);
        for (let sp = 0; sp < 5; sp++) {
            const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.54), chromeMat); spoke.rotation.x = (sp * Math.PI) / 5; wGroup.add(spoke);
        }
        wGroup.position.set(pos[0], pos[1], pos[2]);
        carGroup.add(wGroup); wheels.push(wGroup);
    });
// --- END GAME PART 2 ---
    window.paintCar = function(hex) {
        if (rentedCarId) { showToast('НЕЛЬЗЯ ПЕРЕКРАСИТЬ АРЕНДОВАННОЕ АВТО КАРШЕРИНГА'); return; }
        bodyMat.color.setHex(hex);
        const cur = CARS_DB.find(c => c.id === activeCarId);
        if (cur) cur.color = hex;
        saveGameProgress();
    };

    function createHumanMesh(shirtHex, pantsHex, hairHex, hasHat) {
        const person = new THREE.Group();
        const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 });
        const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72 });
        const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.78 });
        const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
        const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.85 });

        const torso = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.56, 0.22), shirtMat); torso.position.y = 1.12;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 8), skinMat); head.position.y = 1.58;
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.142, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat); hair.position.set(0, 1.60, -0.01);
        const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.08, 8), new THREE.MeshStandardMaterial({ color: 0x1e293b })); hat.position.y = 1.68; hat.visible = !!hasHat;

        const leftArmPivot = new THREE.Group(); leftArmPivot.position.set(-0.26, 1.36, 0);
        const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.52, 6), shirtMat); lArm.position.y = -0.26; leftArmPivot.add(lArm);

        const rightArmPivot = new THREE.Group(); rightArmPivot.position.set(0.26, 1.36, 0);
        const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.52, 6), shirtMat); rArm.position.y = -0.26; rightArmPivot.add(rArm);

        const leftLegPivot = new THREE.Group(); leftLegPivot.position.set(-0.11, 0.84, 0);
        const lLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.76, 6), pantsMat); lLeg.position.y = -0.38;
        const lShoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.24), shoeMat); lShoe.position.set(0, -0.80, 0.04); leftLegPivot.add(lLeg, lShoe);

        const rightLegPivot = new THREE.Group(); rightLegPivot.position.set(0.11, 0.84, 0);
        const rLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.76, 6), pantsMat); rLeg.position.y = -0.38;
        const rShoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.24), shoeMat); rShoe.position.set(0, -0.80, 0.04); rightLegPivot.add(rLeg, rShoe);

        person.add(torso, head, hair, hat, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot);
        person.userData = { leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot, shirtMat, pantsMat, hairMat, hat };
        return person;
    }

    const playerPedMesh = createHumanMesh(0x0284c7, 0x0f172a, 0x271c19, false);
    playerPedMesh.visible = false;
    scene.add(playerPedMesh);

    let isOnFoot = false;
    let playerHeading = 0;
    let activeInterior = null;
    let savedOutdoorPos = { x: 0, y: 0.22, z: 0 };

    window.toggleVehicleOnFoot = function() {
        if (activeInterior) { showToast('СНАЧАЛА ВЫЙДИТЕ ИЗ ЗДАНИЯ НА УЛИЦУ'); return; }
        if (!isOnFoot) {
            if (Math.abs(speed) > 1.5) { showToast('ОСТАНОВИТЕ АВТОМОБИЛЬ ПЕРЕД ВЫХОДОМ'); return; }
            speed = 0; isOnFoot = true; playerHeading = heading;
            playerPedMesh.position.set(carGroup.position.x - Math.cos(heading) * 2.1, 0.22, carGroup.position.z + Math.sin(heading) * 2.1);
            playerPedMesh.rotation.y = playerHeading; playerPedMesh.visible = true; exteriorBodyGroup.visible = true;
            document.getElementById('btn-toggle-vehicle').textContent = '🚘 СЕСТЬ В АВТО [F]';
            document.getElementById('blinker-bar').style.display = 'none';
            document.getElementById('speedo-sub-lbl').innerHTML = 'ПЕШКОМ · <span id="gear-val">WALK</span>';
            showToast('ВЫ ВЫШЛИ ИЗ МАШИНЫ · ПОДОЙДИТЕ К ДВЕРИ ЗДАНИЯ', true);
        } else {
            if (Math.hypot(playerPedMesh.position.x - carGroup.position.x, playerPedMesh.position.z - carGroup.position.z) > 8.5) {
                showToast('ПОДОЙДИТЕ БЛИЖЕ К СВОЕМУ АВТОМОБИЛЮ'); return;
            }
            isOnFoot = false; playerPedMesh.visible = false;
            document.getElementById('btn-toggle-vehicle').textContent = '🚶 ВЫЙТИ ИЗ АВТО [F]';
            document.getElementById('blinker-bar').style.display = 'flex';
            document.getElementById('speedo-sub-lbl').innerHTML = 'KM/H · <span id="gear-val">P</span>';
            document.getElementById('btn-enter-interior').style.display = 'none';
        }
    };

    window.enterNearbyInterior = function() {
        if (!isOnFoot || activeInterior) return;
        let nearDoor = null;
        for (let i = 0; i < interiorDoors.length; i++) {
            if (Math.hypot(playerPedMesh.position.x - interiorDoors[i].x, playerPedMesh.position.z - interiorDoors[i].z) < 4.5) { nearDoor = interiorDoors[i]; break; }
        }
        if (!nearDoor) return;

        activeInterior = nearDoor;
        savedOutdoorPos = { x: playerPedMesh.position.x, y: 0.22, z: playerPedMesh.position.z };
        interiorRoomGroup.visible = true;
        playerPedMesh.position.set(0, INTERIOR_Y, 8.2); playerHeading = Math.PI; playerPedMesh.rotation.y = playerHeading;
        questProgress.interiorsVisited = (questProgress.interiorsVisited || 0) + 1;
        saveGameProgress();

        document.getElementById('btn-enter-interior').style.display = 'none';
        document.getElementById('btn-exit-interior').style.display = 'block';
        document.getElementById('btn-toggle-vehicle').style.display = 'none';
        showToast(`ВЫ ВОШЛИ В: ${nearDoor.title.toUpperCase()}`, true);
        openInteriorTerminal(nearDoor);
    };

    window.exitCurrentInterior = function() {
        if (!activeInterior) return;
        interiorRoomGroup.visible = false;
        playerPedMesh.position.set(savedOutdoorPos.x, 0.22, savedOutdoorPos.z);
        activeInterior = null; closeGameModal();
        document.getElementById('btn-exit-interior').style.display = 'none';
        document.getElementById('btn-toggle-vehicle').style.display = 'block';
        showToast('ВЫ ВЫШЛИ НА УЛИЦУ');
    };

    function openInteriorTerminal(door) {
        if (door.type === 'salon') { openGameModal('garage'); return; }
        if (door.type === 'carsharing') { openGameModal('carsharing'); return; }
        if (door.type === 'estate') { openGameModal('estate'); return; }

        document.getElementById('main-modal').classList.add('open');
        document.getElementById('main-menu-tabs').style.display = 'none';
        document.getElementById('modal-main-title').textContent = door.title;
        document.querySelectorAll('.m-sec').forEach(el => el.style.display = 'none');
        const box = document.getElementById('msec-interior');
        box.style.display = 'block';

        if (door.type === 'cityhall') {
            box.innerHTML = `
                <div class="job-item" style="border-color:#a855f7;">
                    <div style="font-size:12px; font-weight:900; color:#c084fc;">МЭРИЯ KIKLAUD RP · ОФИЦИАЛЬНАЯ БИРЖА ТРУДА</div>
                    <div style="font-size:11px; color:#cbd5e1; margin-top:3px;">Выберите профессию для работы в открытом мире:</div>
                </div>
                ${JOBS_DB.map(j => `
                    <div class="opt-card ${currentJobId === j.id ? 'selected' : ''}" onclick="selectProfession('${j.id}')">
                        <div>
                            <strong>${j.name}</strong>
                            <div style="font-size:11px; color:#4ade80; font-weight:800;">${j.payInfo}</div>
                            <div style="font-size:11px; color:#94a3b8; margin-top:2px;">${j.desc}</div>
                        </div>
                        <div style="font-weight:900; color:${currentJobId === j.id ? '#facc15' : '#38bdf8'}; white-space:nowrap;">
                            ${currentJobId === j.id ? 'УСТРОЕН ✓' : 'УСТРОИТЬСЯ'}
                        </div>
                    </div>
                `).join('')}
            `;
        } else if (door.type === 'apartment_int' || door.type === 'business_int') {
            const est = ESTATE_DB.find(e => e.id === door.estateId) || ESTATE_DB[0];
            const owned = ownedEstateIds.includes(est.id);
            const leased = leasedOutEstateIds.includes(est.id);
            box.innerHTML = `
                <div class="job-item" style="border-color:#22c55e;">
                    <div style="font-size:12px; font-weight:900; color:#4ade80;">ИНТЕРЬЕР ОБЪЕКТА: ${est.name.toUpperCase()}</div>
                    <div style="font-size:12px; color:#e2e8f0; margin:6px 0;">${est.desc}</div>
                    <div style="font-size:12px; color:#facc15; font-weight:900;">Стоимость: ${est.price.toLocaleString('ru-RU')} ₽ · Доход: +${est.income.toLocaleString('ru-RU')} ₽/мин</div>
                    ${owned
                        ? `<div style="margin-top:10px; color:#4ade80; font-weight:900;">✓ ВЫ ВЛАДЕЛЕЦ ЭТОГО ОБЪЕКТА</div>
                           <button type="button" class="bank-btn" style="margin-top:8px;" onclick="toggleLeaseEstate('${est.id}'); openInteriorTerminal(activeInterior);">
                               ${leased ? 'Снять со сдачи в аренду (сейчас сдаётся +50%)' : 'Сдать жильцам в аренду (+50% к доходу)'}
                           </button>`
                        : `<button type="button" class="job-btn" onclick="buyEstateItem('${est.id}'); openInteriorTerminal(activeInterior);">КУПИТЬ ЗА ${est.price.toLocaleString('ru-RU')} ₽</button>`}
                </div>
            `;
        } else if (door.type === 'hospital') {
            box.innerHTML = `
                <div class="job-item" style="border-color:#ef4444;">
                    <div style="font-size:13px; font-weight:900; color:#f87171;">ГОРОДСКАЯ БОЛЬНИЦА KIKLAUD</div>
                    <div style="font-size:11px; color:#cbd5e1; margin:6px 0;">Приёмное отделение скорой помощи и медкомиссия для водителей.</div>
                    <button type="button" class="job-btn" style="background:#ef4444; color:#fff;" onclick="selectProfession('medic'); closeGameModal();">Устроиться водителем Скорой помощи</button>
                </div>
            `;
        } else if (door.type === 'school') {
            box.innerHTML = `
                <div class="job-item" style="border-color:#38bdf8;">
                    <div style="font-size:13px; font-weight:900; color:#38bdf8;">${door.title.toUpperCase()}</div>
                    <div style="font-size:11px; color:#cbd5e1; margin:6px 0;">Учебный корпус с аудиториями. Прохождение курсов даёт +120 XP!</div>
                    <button type="button" class="job-btn" onclick="playerXP += 120; saveGameProgress(); showToast('ЛЕКЦИЯ ПРОЙДЕНА: +120 XP!', true); closeGameModal();">Пройти курс повышения квалификации (+120 XP)</button>
                </div>
            `;
        } else {
            box.innerHTML = `
                <div class="job-item" style="border-color:#f59e0b;">
                    <div style="font-size:13px; font-weight:900; color:#fbbf24;">${door.title.toUpperCase()}</div>
                    <div style="font-size:11px; color:#cbd5e1; margin:6px 0;">Логистический хаб ВкусВилл и строительный участок.</div>
                    <div style="display:flex; gap:8px;">
                        <button type="button" class="job-btn" style="flex:1;" onclick="selectProfession('logistics'); closeGameModal();">Логист (рейсы)</button>
                        <button type="button" class="job-btn" style="flex:1; background:#f97316; color:#fff;" onclick="doBuilderShift()">Смена строителя (+1 800 ₽)</button>
                    </div>
                </div>
            `;
        }
    }

    window.selectProfession = function(jobId) {
        currentJobId = jobId; activeOrder = null; incomingOffer = null; isOnDuty = false;
        const curCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
        applyBrandBodyKit(curCar); saveGameProgress();
        const jObj = JOBS_DB.find(j => j.id === jobId);
        showToast(`НОВАЯ ПРОФЕССИЯ: ${jObj ? jObj.name.toUpperCase() : jobId}`, true);
        if (activeInterior) openInteriorTerminal(activeInterior);
        renderProApp();
    };

    window.doBuilderShift = function() {
        money += 1800; todayEarnings += 1800; playerXP += 65; coins += 10;
        questProgress.trips++; questProgress.earnedMoney += 1800;
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast('СМЕНА НА СТРОЙКЕ ЗАВЕРШЕНА: +1 800 ₽ · +10 KC', true);
    };

    const PASSENGERS_DB = [
        { name: "Алексей", shirt: 0x3b82f6, pants: 0x1e293b, hair: 0x271c19, hat: false },
        { name: "Мария",   shirt: 0xec4899, pants: 0x0f172a, hair: 0x78350f, hat: false },
        { name: "Дмитрий", shirt: 0x10b981, pants: 0x334155, hair: 0x111827, hat: true  },
        { name: "Елена",   shirt: 0xf59e0b, pants: 0x1e293b, hair: 0xfde047, hat: false },
        { name: "Артём",   shirt: 0x6366f1, pants: 0x0f172a, hair: 0x451a03, hat: true  },
        { name: "София",   shirt: 0xef4444, pants: 0x1e293b, hair: 0x090d16, hat: false }
    ];

    const passengerGroup = createHumanMesh(0x38bdf8, 0x1e293b, 0x271c19, false);
    passengerGroup.visible = false;
    scene.add(passengerGroup);
    let passengerAnim = null;

    function stylePassengerMesh(pData) {
        passengerGroup.userData.shirtMat.color.setHex(pData.shirt);
        passengerGroup.userData.pantsMat.color.setHex(pData.pants);
        passengerGroup.userData.hairMat.color.setHex(pData.hair);
        passengerGroup.userData.hat.visible = !!pData.hat;
    }

    const trafficCars = [];
    const pedestrians = [];
    const tColors = [0x64748b, 0x1d4ed8, 0xb91c1c, 0xe2e8f0, 0x0f766e, 0xd97706, 0x334155, 0x0f172a, 0xf8fafc];

    function createTrafficCarMesh(colorHex, isSuvModel) {
        const tGroup = new THREE.Group();
        const tMat = new THREE.MeshStandardMaterial({ color: colorHex, metalness: 0.7, roughness: 0.18 });
        if (isSuvModel) tGroup.add(new THREE.Mesh(CAR_GEOS.suvLower, tMat), new THREE.Mesh(CAR_GEOS.suvCabin, glassMat));
        else tGroup.add(new THREE.Mesh(CAR_GEOS.core, tMat), new THREE.Mesh(CAR_GEOS.hood, tMat), new THREE.Mesh(CAR_GEOS.trunk, tMat), new THREE.Mesh(CAR_GEOS.fBumper, tMat), new THREE.Mesh(CAR_GEOS.rBumper, tMat), new THREE.Mesh(CAR_GEOS.sedanCabin, glassMat));
        const tBrakeMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
        const tTail = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.08), tBrakeMat); tTail.position.set(0, 0.78, -2.44);
        tGroup.add(tTail);
        const tWheels = [];
        [[-0.98, 0.42, 1.40], [0.98, 0.42, 1.40], [-0.98, 0.42, -1.40], [0.98, 0.42, -1.40]].forEach(wp => {
            const wg = new THREE.Group();
            wg.add(new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(rimBarrelGeo, chromeMat));
            wg.position.set(wp[0], wp[1], wp[2]); tGroup.add(wg); tWheels.push(wg);
        });
        tGroup.scale.set(0.96, 0.96, 0.96);
        return { tGroup, tBrakeMat, tWheels };
    }

    for (let i = 0; i < 86; i++) {
        const { tGroup, tBrakeMat, tWheels } = createTrafficCarMesh(tColors[i % tColors.length], i % 4 === 0);
        const axis = i % 2 === 0 ? 'x' : 'z';
        const dir = i % 4 < 2 ? 1 : -1;
        let roadIndex = ((i % 45) - 22) * BLOCK_SIZE + BLOCK_SIZE / 2;
        if (axis === 'x') {
            if (i % 5 === 0) roadIndex = HIGHWAY_Z;
            else roadIndex = BRIDGE_GZ_LIST[i % BRIDGE_GZ_LIST.length] * BLOCK_SIZE + BLOCK_SIZE / 2;
            tGroup.position.set(-1400 + ((i * 173) % 2800), 0, roadIndex + dir * 3.6);
            tGroup.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
            if (i % 6 === 0) roadIndex = NORTH_HWY_X;
            else if (Math.abs(roadIndex - RIVER_X) < RIVER_WIDTH) roadIndex = (RIVER_GX - 2) * BLOCK_SIZE + BLOCK_SIZE / 2;
            tGroup.position.set(roadIndex - dir * 3.6, 0, -1600 + ((i * 191) % 3200));
            tGroup.rotation.y = dir > 0 ? 0 : Math.PI;
        }
        scene.add(tGroup);
        trafficCars.push({ mesh: tGroup, brakeMat: tBrakeMat, wheels: tWheels, axis, dir, roadIndex, baseSpd: (roadIndex === HIGHWAY_Z || roadIndex === NORTH_HWY_X ? 21 : 14) + (i % 5), curSpd: 14 });
    }

    const pedShirtColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7, 0xec4899, 0x06b6d4, 0xf8fafc];
    for (let p = 0; p < 54; p++) {
        const ped = createHumanMesh(pedShirtColors[p % pedShirtColors.length], 0x1e293b, 0x271c19, p % 5 === 0);
        let gx = ((p % 35) - 17);
        if (gx === RIVER_GX) gx = RIVER_GX - 1;
        const gz = ((Math.floor(p / 2) % 35) - 17);
        const sideOffset = (p % 2 === 0 ? 1 : -1) * 23.0;
        const axis = p % 2 === 0 ? 'x' : 'z';
        const dir = p % 4 < 2 ? 1 : -1;
        ped.position.set(gx * BLOCK_SIZE + sideOffset, 0.22, gz * BLOCK_SIZE + sideOffset);
        ped.rotation.y = axis === 'x' ? (dir > 0 ? Math.PI / 2 : -Math.PI / 2) : (dir > 0 ? 0 : Math.PI);
        scene.add(ped);
        pedestrians.push({ mesh: ped, axis, dir, spd: 1.5, phase: p * 1.1, minBound: (axis === 'x' ? gx : gz) * BLOCK_SIZE - 23, maxBound: (axis === 'x' ? gx : gz) * BLOCK_SIZE + 23 });
    }

    window.setTrafficDensity = function(val) {
        trafficCount = parseInt(val, 10) || 0;
        const carLimit = Math.min(trafficCars.length, Math.ceil(trafficCount * 0.62));
        const pedLimit = Math.min(pedestrians.length, Math.max(0, trafficCount - carLimit));
        trafficCars.forEach((t, idx) => { t.mesh.visible = idx < carLimit; });
        pedestrians.forEach((p, idx) => { p.mesh.visible = trafficCount > 0 && idx < pedLimit; });
        const sel = document.getElementById('traffic-density-select');
        if (sel) sel.value = String(trafficCount);
        saveGameProgress();
    };
    window.setTrafficDensity(trafficCount);

    const markerGeo = new THREE.RingGeometry(2.3, 3.6, 24).rotateX(-Math.PI / 2);
    const markerMat = new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide });
    const targetMarker = new THREE.Mesh(markerGeo, markerMat);
    targetMarker.position.y = 0.08; targetMarker.visible = false;
    scene.add(targetMarker);

    let dynamicRoutePoints = [];
    let lastRouteCalcTime = 0;

    function worldToRoadGrid(x, z) {
        const halfB = BLOCK_SIZE / 2;
        const gx = Math.max(-GRID_RADIUS, Math.min(GRID_RADIUS - 1, Math.round((x - halfB) / BLOCK_SIZE)));
        const gz = Math.max(-GRID_RADIUS, Math.min(GRID_RADIUS - 1, Math.round((z - halfB) / BLOCK_SIZE)));
        return { gx, gz, x: gx * BLOCK_SIZE + halfB, z: gz * BLOCK_SIZE + halfB };
    }

    function snapToNearestRoad(x, z) {
        const halfB = BLOCK_SIZE / 2;
        const rx = Math.round((x - halfB) / BLOCK_SIZE) * BLOCK_SIZE + halfB;
        const rz = Math.round((z - halfB) / BLOCK_SIZE) * BLOCK_SIZE + halfB;
        return Math.abs(x - rx) < Math.abs(z - rz) ? { x: rx, z: z } : { x: x, z: rz };
    }

    function recalculateProRoute(carX, carZ, destX, destZ) {
        const halfB = BLOCK_SIZE / 2;
        const startNode = worldToRoadGrid(carX, carZ);
        const endNode = worldToRoadGrid(destX, destZ);
        const openSet = [{ gx: startNode.gx, gz: startNode.gz, g: 0, f: Math.abs(startNode.gx - endNode.gx) + Math.abs(startNode.gz - endNode.gz) }];
        const cameFrom = {};
        const gScore = {};
        gScore[startNode.gx + ',' + startNode.gz] = 0;

        let foundKey = null, safety = 0;
        while (openSet.length > 0 && safety < 4200) {
            safety++;
            openSet.sort((a, b) => a.f - b.f);
            const cur = openSet.shift();
            const curKey = cur.gx + ',' + cur.gz;
            if (cur.gx === endNode.gx && cur.gz === endNode.gz) { foundKey = curKey; break; }

            const neighbors = [{ gx: cur.gx + 1, gz: cur.gz }, { gx: cur.gx - 1, gz: cur.gz }, { gx: cur.gx, gz: cur.gz + 1 }, { gx: cur.gx, gz: cur.gz - 1 }];
            for (let i = 0; i < neighbors.length; i++) {
                const nb = neighbors[i];
                if (nb.gx < -GRID_RADIUS || nb.gx >= GRID_RADIUS || nb.gz < -GRID_RADIUS || nb.gz >= GRID_RADIUS) continue;
                const crossesRiver = (cur.gx === RIVER_GX - 1 && nb.gx === RIVER_GX) || (cur.gx === RIVER_GX && nb.gx === RIVER_GX - 1);
                if (crossesRiver && !BRIDGE_GZ_LIST.includes(cur.gz)) continue;

                const nbKey = nb.gx + ',' + nb.gz;
                const tentG = cur.g + 1;
                if (gScore[nbKey] === undefined || tentG < gScore[nbKey]) {
                    cameFrom[nbKey] = curKey; gScore[nbKey] = tentG;
                    openSet.push({ gx: nb.gx, gz: nb.gz, g: tentG, f: tentG + Math.abs(nb.gx - endNode.gx) + Math.abs(nb.gz - endNode.gz) });
                }
            }
        }

        const pts = [{ x: carX, z: carZ }];
        if (foundKey) {
            const pathNodes = [];
            let curr = foundKey;
            while (curr) {
                const parts = curr.split(',');
                pathNodes.unshift({ x: parseInt(parts[0], 10) * BLOCK_SIZE + halfB, z: parseInt(parts[1], 10) * BLOCK_SIZE + halfB });
                curr = cameFrom[curr];
            }
            let startIdx = 0;
            if (pathNodes.length > 1) {
                const d0 = Math.hypot(pathNodes[0].x - carX, pathNodes[0].z - carZ);
                const d1 = Math.hypot(pathNodes[1].x - carX, pathNodes[1].z - carZ);
                if (d1 < d0 + BLOCK_SIZE * 0.45) startIdx = 1;
            }
            for (let k = startIdx; k < pathNodes.length; k++) pts.push(pathNodes[k]);
        }
        pts.push({ x: destX, z: destZ });
        dynamicRoutePoints = pts;
    }

    const navBannerEl = document.getElementById('mission-text');
    function setNavBanner(text) {
        if (!text) { navBannerEl.textContent = ''; navBannerEl.classList.add('hidden'); }
        else { navBannerEl.textContent = text; navBannerEl.classList.remove('hidden'); }
    }

    function setCustomWaypoint(wx, wz, label) {
        if (activeOrder) { showToast('СНАЧАЛА ЗАВЕРШИТЕ ТЕКУЩИЙ ЗАКАЗ'); return; }
        savedWaypoint = { x: wx, z: wz, label: label || 'Точка на карте' };
        missionStage = 'custom'; targetMarker.visible = true; markerMat.color.setHex(0xf97316);
        targetMarker.position.set(wx, 0.08, wz);
        recalculateProRoute(carGroup.position.x, carGroup.position.z, wx, wz);
        setNavBanner(`МАРШРУТ: ${savedWaypoint.label.toUpperCase()}`);
        saveGameProgress(); drawFullMapCanvas();
    }

    window.clearCustomWaypoint = function() {
        savedWaypoint = null;
        if (missionStage === 'custom') {
            missionStage = 'none'; targetMarker.visible = false; dynamicRoutePoints = [];
            document.getElementById('navi-turn-pill').style.display = 'none'; setNavBanner('');
        }
        saveGameProgress(); drawFullMapCanvas();
    };

    window.routeToCityHall = function() { closeFullMap(); setCustomWaypoint(cityHallDoor.x, cityHallDoor.z + 5.0, 'Мэрия и Биржа труда'); };
    window.routeToTaxiBase = function() { closeFullMap(); setCustomWaypoint(taxiBaseCenter.spawnX, taxiBaseCenter.spawnZ + 12.0, taxiBaseCenter.name); };
    window.routeToCarsharingBuilding = function() { closeFullMap(); setCustomWaypoint(carsharingDoor.x, carsharingDoor.z + 5.0, 'Каршеринг Kiklaud Drive'); };
    window.routeToSalonBuilding = function() { closeFullMap(); setCustomWaypoint(salonDoor.x, salonDoor.z + 5.0, 'Автосалон Kiklaud Motors'); };
    window.routeToNearestEstateCenter = function() { closeFullMap(); setCustomWaypoint(estateDoor.x, estateDoor.z + 5.0, 'СберБанк и Kiklaud Estate'); };
    window.routeToHospital = function() { closeFullMap(); setCustomWaypoint(hospitalDoor.x, hospitalDoor.z + 5.0, 'Городская Больница'); };
    window.routeToSchool = function() { closeFullMap(); setCustomWaypoint(schoolDoor.x, schoolDoor.z + 5.0, 'Школа №1 Kiklaud'); };
    window.routeToLogistics = function() { closeFullMap(); setCustomWaypoint(logisticsDoor.x, logisticsDoor.z + 5.0, 'ВкусВилл Logistics'); };

    window.routeToNearestGas = function() {
        let nearest = gasStations[0], bestDist = Infinity;
        gasStations.forEach(gs => { const d = Math.hypot(gs.x - carGroup.position.x, gs.z - carGroup.position.z); if (d < bestDist) { bestDist = d; nearest = gs; } });
        closeFullMap(); setCustomWaypoint(nearest.x, nearest.z + 8.5, nearest.name);
    };

    window.routeToNearestTuning = function() {
        let nearest = tuningStations[0], bestDist = Infinity;
        tuningStations.forEach(ts => { const d = Math.hypot(ts.x - carGroup.position.x, ts.z - carGroup.position.z); if (d < bestDist) { bestDist = d; nearest = ts; } });
        closeFullMap(); setCustomWaypoint(nearest.x, nearest.z + 8.5, nearest.name);
    };

    window.routeToEstate = function(id) {
        const est = ESTATE_DB.find(e => e.id === id);
        if (!est) return;
        closeGameModal();
        setCustomWaypoint(est.gx * BLOCK_SIZE, est.gz * BLOCK_SIZE + 26.0, est.name);
        showToast(`МАРШРУТ ДО ОБЪЕКТА: ${est.name}`, true);
    };
// --- END GAME PART 3 ---
    // --- 7. КИКЛАУД ПРО, KIKLAUD MARKET И BATTLE PASS ---
    let nextOfferCountdown = 3.0;
    let activeProSubTab = 'orders';
    let activeMarketSubTab = 'used';

    function createSingleOrder() {
        if (!roadNodes || roadNodes.length === 0) return null;
        const curCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
        const rankMap = { 'Эконом-': 0, 'Эконом': 1, 'Комфорт': 2, 'Комфорт+': 3, 'Бизнес': 4, 'Премиум': 5 };
        const curRank = rankMap[curCar.tariff] || 0;

        const validNodes = roadNodes.filter(n => Math.abs(n.curbX - RIVER_X) > RIVER_WIDTH / 2 + 4);
        let nearNodes = validNodes.filter(n => Math.hypot(n.curbX - carGroup.position.x, n.curbZ - carGroup.position.z) < 750);
        if (nearNodes.length === 0) nearNodes = validNodes;
        const pNode = nearNodes[Math.floor(Math.random() * nearNodes.length)];

        let dNode;
        do { dNode = validNodes[Math.floor(Math.random() * validNodes.length)]; }
        while (Math.hypot(dNode.curbX - pNode.curbX, dNode.curbZ - pNode.curbZ) < 320);

        const distMeters = Math.round(Math.hypot(dNode.curbX - pNode.curbX, dNode.curbZ - pNode.curbZ));
        const pickupMeters = Math.round(Math.hypot(pNode.curbX - carGroup.position.x, pNode.curbZ - carGroup.position.z));
        const vipBonus = kcShopOwned.includes('vip_tax') ? 1.25 : 1.0;
        const pProfile = PASSENGERS_DB[Math.floor(Math.random() * PASSENGERS_DB.length)];

        let jobLabel = 'Эконом';
        let clientTitle = pProfile.name;
        let baseMult = 1.0;

        if (currentJobId === 'logistics') {
            jobLabel = 'Доставка · ВкусВилл';
            clientTitle = 'Заказ ВкусВилл #' + (100 + Math.floor(Math.random() * 899));
            baseMult = 2.1;
        } else if (currentJobId === 'cash') {
            jobLabel = 'Инкассация СберБанк';
            clientTitle = 'Кассета СберБанк #' + (10 + Math.floor(Math.random() * 89));
            baseMult = 2.6;
        } else if (currentJobId === 'medic') {
            jobLabel = 'Скорая помощь · Вызов';
            clientTitle = 'Пациент: ' + pProfile.name;
            baseMult = 2.4;
        } else {
            const allowedTariffs = ['Эконом'];
            if (curRank >= 2) allowedTariffs.push('Комфорт');
            if (curRank >= 4) allowedTariffs.push('Бизнес');
            if (curRank >= 5) allowedTariffs.push('Премиум');
            jobLabel = allowedTariffs[Math.floor(Math.random() * allowedTariffs.length)];
            const tMult = jobLabel === 'Премиум' ? 3.2 : (jobLabel === 'Бизнес' ? 2.2 : (jobLabel === 'Комфорт' ? 1.5 : 1.0));
            baseMult = tMult * (curRank === 0 ? 0.65 : 1.0);
            if (curRank === 0) jobLabel = 'Эконом (Старое авто)';
        }

        const reward = Math.round((280 + distMeters * 0.58) * baseMult * vipBonus);
        return {
            client: clientTitle, profile: pProfile, tariff: jobLabel,
            pickup: pNode, dropoff: dNode, dist: distMeters, pickupDist: pickupMeters, reward
        };
    }

    function playOrderPing() {
        if (!audioCtx || !soundEnabled) return;
        const now = audioCtx.currentTime;
        [880, 1174].forEach((f, idx) => {
            const o = audioCtx.createOscillator();
            const g = audioCtx.createGain();
            o.type = 'sine'; o.frequency.setValueAtTime(f, now + idx * 0.12);
            g.gain.setValueAtTime(0.14, now + idx * 0.12);
            g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.35);
            o.connect(g); g.connect(audioCtx.destination);
            o.start(now + idx * 0.12); o.stop(now + idx * 0.12 + 0.36);
        });
    }

    window.toggleDutyLine = function() {
        initAudio();
        if (currentJobId === 'builder') {
            showToast('ДЛЯ РАБОТЫ СТРОИТЕЛЕМ ЗАЙДИТЕ В ВКУСВИЛЛ LOGISTICS');
            return;
        }
        isOnDuty = !isOnDuty;
        incomingOffer = null;
        if (isOnDuty) {
            showToast('ВЫ НА ЛИНИИ · ПОИСК ЗАКАЗОВ ВКЛЮЧЁН', true);
            setNavBanner('КИКЛАУД ПРО: ПОИСК ЗАКАЗОВ НА ЛИНИИ...');
            nextOfferCountdown = 2.5;
        } else {
            showToast('ПОИСК ЗАКАЗОВ ВЫКЛЮЧЕН');
            if (!activeOrder && !savedWaypoint) setNavBanner('');
        }
        renderProApp();
    };

    window.acceptIncomingOffer = function() {
        if (!incomingOffer) return;
        activeOrder = incomingOffer;
        incomingOffer = null;
        savedWaypoint = null;
        tripFines = 0; missionStage = 'pickup';
        targetMarker.visible = true; markerMat.color.setHex(0x22c55e);
        targetMarker.position.set(activeOrder.pickup.curbX, 0.08, activeOrder.pickup.curbZ);
        recalculateProRoute(carGroup.position.x, carGroup.position.z, activeOrder.pickup.curbX, activeOrder.pickup.curbZ);
        stylePassengerMesh(activeOrder.profile);
        passengerGroup.position.set(activeOrder.pickup.pedX, 0.22, activeOrder.pickup.pedZ);
        passengerGroup.visible = true;
        setNavBanner(`ПОДАЧА (${activeOrder.pickupDist} М): ${activeOrder.client.toUpperCase()}`);
        isPhoneOpen = false; document.getElementById('driver-phone').classList.remove('open');
        saveGameProgress(); renderProApp();
    };

    window.declineIncomingOffer = function() {
        incomingOffer = null;
        nextOfferCountdown = 4.0;
        if (isOnDuty) setNavBanner('КИКЛАУД ПРО: ПОИСК СЛЕДУЮЩЕГО ЗАКАЗА...');
        renderProApp();
    };

    window.cycleCursorStyle = function() {
        const list = ['arrow', 'car', 'sport'];
        cursorStyle = list[(list.indexOf(cursorStyle) + 1) % list.length];
        saveGameProgress(); renderProApp();
        showToast('СТИЛЬ КУРСОРА ОБНОВЛЁН НА КАРТЕ!', true);
    };

    window.toggleAutoAccept = function() {
        autoAcceptOrders = !autoAcceptOrders;
        saveGameProgress(); renderProApp();
        showToast(autoAcceptOrders ? 'АВТОПРИЁМ ЗАКАЗОВ ВКЛЮЧЁН' : 'АВТОПРИЁМ ВЫКЛЮЧЕН', autoAcceptOrders);
    };

    window.toggleAutoTax = function() {
        autoTaxEnabled = !autoTaxEnabled;
        saveGameProgress(); renderProApp();
    };

    window.claimDailyGoal = function() {
        if (dailyGoalDone) { showToast('ЦЕЛЬ НА СЕГОДНЯ УЖЕ ВЫПОЛНЕНА'); return; }
        if (completedTrips < 3) { showToast(`ВЫПОЛНИТЕ ЕЩЁ ${3 - completedTrips} ЗАКАЗА ДО БОНУСА 4 400 ₽`); return; }
        dailyGoalDone = true;
        money += 4400; todayEarnings += 4400;
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast('ЦЕЛЬ ВЫПОЛНЕНА: БОНУС +4 400 ₽!', true);
        renderProApp();
    };

    window.routeToNearestGift = function() {
        const uncollected = giftMeshes.filter(g => g.mesh.visible);
        if (uncollected.length === 0) { showToast('ВСЕ ПОДАРКИ НА КАРТЕ УЖЕ СОБРАНЫ!'); return; }
        let nearest = uncollected[0], bestD = Infinity;
        uncollected.forEach(g => {
            const d = Math.hypot(g.spot.x - carGroup.position.x, g.spot.z - carGroup.position.z);
            if (d < bestD) { bestD = d; nearest = g; }
        });
        isPhoneOpen = false; document.getElementById('driver-phone').classList.remove('open');
        setCustomWaypoint(nearest.spot.x, nearest.spot.z, nearest.spot.label);
        showToast(`МАРШРУТ ДО ПОДАРКА: ${nearest.spot.label.toUpperCase()}`, true);
    };

    window.callTowTruck = function() {
        let nearest = gasStations[0], bestDist = Infinity;
        gasStations.forEach(gs => { const d = Math.hypot(gs.x - carGroup.position.x, gs.z - carGroup.position.z); if (d < bestDist) { bestDist = d; nearest = gs; } });
        const towFee = Math.min(money, 1500);
        money -= towFee; fuel = 35; speed = 0;
        carGroup.position.set(nearest.x, 0, nearest.z + 8.5);
        syncAllWalletUI();
        document.getElementById('hud-fuel').textContent = '35%';
        document.getElementById('tow-truck-btn').style.display = 'none';
        isPhoneOpen = false; document.getElementById('driver-phone').classList.remove('open');
        saveGameProgress();
        showToast(`ЭВАКУАТОР ДОСТАВИЛ НА АЗС (-${towFee} ₽, +35% ТОПЛИВА)`, true);
    };

    window.goPhoneHome = function() {
        document.getElementById('phone-home-screen').style.display = 'flex';
        document.getElementById('app-view-pro').style.display = 'none';
        document.getElementById('app-view-market').style.display = 'none';
        updatePhoneHomeWidget();
    };

    window.openPhoneApp = function(app, subTab) {
        document.getElementById('phone-home-screen').style.display = 'none';
        document.getElementById('app-view-pro').style.display = app === 'pro' ? 'flex' : 'none';
        document.getElementById('app-view-market').style.display = app === 'market' ? 'flex' : 'none';
        if (app === 'market') renderMarketApp();
        else { if (subTab) activeProSubTab = subTab; switchProTab(activeProSubTab); }
    };

    function updatePhoneHomeWidget() {
        const elName = document.getElementById('phone-home-driver');
        if (elName) elName.textContent = driverName;
        const jObj = JOBS_DB.find(j => j.id === currentJobId);
        const elJob = document.getElementById('phone-home-job');
        if (elJob) elJob.textContent = 'Профессия: ' + (jObj ? jObj.name : 'Таксист');
        const elMoney = document.getElementById('phone-home-money');
        if (elMoney) elMoney.textContent = money.toLocaleString('ru-RU') + ' ₽';
        const elCoins = document.getElementById('phone-home-coins');
        if (elCoins) elCoins.textContent = coins + ' KC';
    }

    window.switchProTab = function(tab) {
        activeProSubTab = tab;
        ['orders', 'money', 'messages', 'profile'].forEach(t => {
            const btn = document.getElementById('pnav-' + t);
            if (btn) btn.classList.toggle('active', t === tab);
        });
        renderProApp();
    };

    function drawPhoneMiniRadar() {
        const c = document.getElementById('pro-phone-map');
        if (!c) return;
        const pctx = c.getContext('2d');
        const W = c.width, H = c.height;
        pctx.fillStyle = '#141c27'; pctx.fillRect(0, 0, W, H);
        pctx.save(); pctx.translate(W / 2, H / 2);
        const sc = 0.28;
        pctx.strokeStyle = '#293548'; pctx.lineWidth = 7;
        for (let g = -6; g <= 6; g += 2) {
            const off = g * BLOCK_SIZE * sc;
            pctx.beginPath(); pctx.moveTo(-200, off); pctx.lineTo(200, off); pctx.stroke();
            pctx.beginPath(); pctx.moveTo(off, -200); pctx.lineTo(off, 200); pctx.stroke();
        }
        pctx.fillStyle = '#232e3f';
        pctx.fillRect(-68, -68, 44, 44); pctx.fillRect(24, -68, 44, 44);
        pctx.fillRect(-68, 24, 44, 44); pctx.fillRect(24, 24, 44, 44);
        pctx.fillStyle = '#64748b'; pctx.font = '800 9px Arial'; pctx.textAlign = 'center';
        pctx.fillText('ЖК Южный', -46, 48); pctx.fillText('18к1', 46, -42); pctx.fillText('ЗАВОДСКАЯ УЛ.', 0, 76);
        pctx.fillStyle = '#dc2626'; pctx.beginPath(); pctx.arc(-28, -28, 9, 0, Math.PI * 2); pctx.fill();
        pctx.fillStyle = '#facc15'; pctx.fillRect(-33, -29, 10, 2); pctx.fillRect(-29, -33, 2, 10);
        pctx.fillStyle = cursorStyle === 'sport' ? '#ef4444' : (cursorStyle === 'car' ? '#facc15' : '#cbd5e1');
        pctx.beginPath(); pctx.moveTo(0, -11); pctx.lineTo(9, 10); pctx.lineTo(0, 5); pctx.lineTo(-9, 10); pctx.closePath(); pctx.fill();
        pctx.restore();
    }

    function renderProApp() {
        const box = document.getElementById('pro-main-body');
        if (!box) return;
        const ratingStr = driverRating.toFixed(2);
        const jObj = JOBS_DB.find(j => j.id === currentJobId) || JOBS_DB[0];
        const curCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
        document.getElementById('orders-badge').textContent = incomingOffer ? '!' : (isOnDuty ? '●' : '0');

        if (activeProSubTab === 'orders') {
            if (activeOrder) {
                box.innerHTML = `
                    <div class="yp-card" style="border-color:#facc15;">
                        <div style="font-size:10px; color:#facc15; font-weight:900;">${activeOrder.tariff.toUpperCase()} · В ПУТИ</div>
                        <div style="font-weight:900; font-size:15px; margin:4px 0;">${activeOrder.client}</div>
                        <div style="font-size:11px; color:#a1a1aa;">Подача: ${activeOrder.pickup.area}</div>
                        <div style="font-size:11px; color:#facc15;">Куда: ${activeOrder.dropoff.area} (${activeOrder.dist} м)</div>
                        <div style="font-weight:900; color:#4ade80; font-size:16px; margin:6px 0;">${activeOrder.reward.toLocaleString('ru-RU')} ₽</div>
                        <button type="button" class="yp-yellow-btn" style="background:#ef4444; color:#fff;" onclick="cancelOrder()">Отменить заказ</button>
                    </div>`;
            } else if (incomingOffer) {
                const secLeft = Math.max(1, Math.ceil(incomingOfferTimer));
                box.innerHTML = `
                    <div class="yp-card" style="border-color:#22c55e; background:#052e16;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <span style="font-size:11px; color:#4ade80; font-weight:900;">НОВЫЙ ЗАКАЗ · ${incomingOffer.tariff.toUpperCase()}</span>
                            <span style="background:#ef4444; color:#fff; padding:2px 7px; border-radius:6px; font-size:11px; font-weight:900;">${secLeft} СЕК</span>
                        </div>
                        <div style="font-weight:900; font-size:15px; margin:4px 0;">${incomingOffer.client} · ${incomingOffer.pickupDist} м</div>
                        <div style="font-size:11px; color:#d4d4d8;">${incomingOffer.pickup.area} → ${incomingOffer.dropoff.area} (${incomingOffer.dist} м)</div>
                        <div style="font-weight:900; color:#4ade80; font-size:17px; margin:6px 0;">+${incomingOffer.reward.toLocaleString('ru-RU')} ₽</div>
                        <div style="display:flex; gap:6px;">
                            <button type="button" class="yp-yellow-btn" style="flex:2; background:#22c55e;" onclick="acceptIncomingOffer()">ПРИНЯТЬ</button>
                            <button type="button" class="yp-yellow-btn" style="flex:1; background:#27272a; color:#fff;" onclick="declineIncomingOffer()">Пропуск</button>
                        </div>
                    </div>`;
            } else {
                const uncollectedGifts = giftMeshes.filter(g => g.mesh.visible).length;
                box.innerHTML = `
                    <div style="position:relative; border-radius:16px; overflow:hidden; margin-bottom:8px; border:1px solid rgba(255,255,255,0.1);">
                        <canvas id="pro-phone-map" width="286" height="165" style="width:100%; height:165px; display:block;"></canvas>
                        <div onclick="routeToNearestGift()" style="position:absolute; top:10px; left:10px; background:rgba(9,9,11,0.88); border:1px solid rgba(255,255,255,0.15); padding:5px 9px; border-radius:10px; font-size:10px; font-weight:800; cursor:pointer;">
                            🎁 Подарки на карте: ${uncollectedGifts} (Маршрут ❯)
                        </div>
                    </div>
                    <div class="yp-card" onclick="claimDailyGoal()" style="display:flex; justify-content:space-between; align-items:center; cursor:pointer; padding:10px 12px;">
                        <span style="background:#27272a; color:#38bdf8; font-weight:900; font-size:11px; padding:4px 8px; border-radius:8px;">До 4 400 ₽</span>
                        <div style="flex:1; margin-left:8px;">
                            <div style="font-size:12px; font-weight:900;">${dailyGoalDone ? 'Цель выполнена ✓' : 'Выберите цель дня'}</div>
                            <div style="font-size:10px; color:#a1a1aa;">${dailyGoalDone ? 'Бонус зачислен на Карту Про' : `Выполнено ${Math.min(3, completedTrips)}/3 заказов`}</div>
                        </div>
                        <span style="color:#71717a;">❯</span>
                    </div>
                    <div class="yp-card" style="margin-bottom:0;">
                        <div style="font-size:16px; font-weight:900;">${isOnDuty ? 'На линии · Поиск заказов' : 'Не на линии'}</div>
                        <div style="font-size:11px; color:#a1a1aa; margin:2px 0 10px;">${isOnDuty ? 'Ожидаем ближайший вызов диспетчера...' : 'Поиск заказов выключен'}</div>
                        <button type="button" class="yp-yellow-btn" style="background:${isOnDuty ? '#ef4444' : '#facc15'}; color:${isOnDuty ? '#fff' : '#09090b'};" onclick="toggleDutyLine()">
                            ${isOnDuty ? 'Уйти с линии' : 'Включить поиск заказов'}
                        </button>
                    </div>
                `;
                setTimeout(drawPhoneMiniRadar, 0);
            }
        } else if (activeProSubTab === 'money') {
            box.innerHTML = `
                <div style="font-size:18px; font-weight:900; margin-bottom:2px;">Деньги</div>
                <div style="font-size:10px; color:#a1a1aa; margin-bottom:8px;">Сводка дохода за неделю</div>
                <div style="display:flex; justify-content:space-between; text-align:center; font-size:10px; color:#71717a; margin-bottom:8px;">
                    <span>22<br>вт</span><span>23<br>ср</span><span>24<br>чт</span><span>25<br>пт</span><span>26<br>сб</span><span>27<br>вс</span>
                    <span style="color:#fff; font-weight:900; border-bottom:2px solid #38bdf8; padding-bottom:2px;">28<br>пн</span>
                </div>
                <div class="yp-card" style="display:flex; justify-content:space-between; align-items:center;">
                    <span style="font-weight:800; font-size:13px;">Сегодня</span>
                    <span style="font-weight:900; font-size:14px; color:#4ade80;">${todayEarnings.toLocaleString('ru-RU')} ₽ ❯</span>
                </div>
                <div class="yp-card" style="background:linear-gradient(135deg,#3b0764,#1e1b4b); border-color:#a855f7;">
                    <div style="font-weight:900; font-size:13px; color:#f3e8ff;">Кешбэк 10%</div>
                    <div style="font-size:10px; color:#d8b4fe;">На АЗС и автомойки с Картой Про</div>
                </div>
                <div class="yp-card" style="display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <div style="font-size:11px; color:#a1a1aa;">Карта Про</div>
                        <div style="font-size:18px; font-weight:900; margin-top:4px;">${money.toLocaleString('ru-RU')} ₽</div>
                    </div>
                    <div style="width:28px; height:28px; border-radius:8px; background:#facc15; color:#09090b; font-weight:900; display:flex; align-items:center; justify-content:center;">✕</div>
                </div>
                <div class="yp-card" style="padding:4px 12px;">
                    <div class="yp-row" onclick="takeBankLoan(100000)">
                        <div><strong>Доступен Сплит на 100 000 ₽</strong><div style="font-size:10px; color:#a1a1aa;">Оплачивайте покупки частями</div></div>
                        <span style="color:#4ade80;">+100k ❯</span>
                    </div>
                    <div class="yp-row" onclick="toggleAutoTax()">
                        <span>Автооплата налога (4%)</span>
                        <span style="color:${autoTaxEnabled ? '#4ade80' : '#71717a'};">${autoTaxEnabled ? 'ВКЛ ✓' : 'ВЫКЛ'}</span>
                    </div>
                    <div class="yp-row">
                        <span>Чаевые за сегодня</span>
                        <span style="color:#facc15;">${todayTips.toLocaleString('ru-RU')} ₽</span>
                    </div>
                </div>
            `;
        } else if (activeProSubTab === 'messages') {
            const msgDot = document.getElementById('msg-dot');
            if (msgDot) msgDot.style.display = 'none';
            box.innerHTML = `
                <div style="font-size:16px; font-weight:900; margin-bottom:8px;">Сообщения и отзывы</div>
                ${driverReviews.map(r => `
                    <div class="yp-card">
                        <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                            <strong>${r.author}</strong>
                            <span style="color:#facc15; font-weight:900;">${'★'.repeat(r.stars)}</span>
                        </div>
                        <div style="color:#e4e4e7; font-size:11px; line-height:1.35;">${r.text}</div>
                        <div style="margin-top:5px;"><span style="background:rgba(250,204,21,0.16); color:#facc15; font-size:10px; padding:2px 7px; border-radius:6px; font-weight:800;">${r.tag}</span></div>
                    </div>
                `).join('')}
            `;
        } else {
            const cursorLabels = { arrow: 'Стрелка ▲', car: 'Жёлтое такси 🚖', sport: 'Спорткар 🏎️' };
            box.innerHTML = `
                <div style="display:flex; align-items:center; gap:10px; margin-bottom:10px;">
                    <div style="width:42px; height:42px; border-radius:50%; background:#facc15; color:#09090b; font-weight:900; font-size:18px; display:flex; align-items:center; justify-content:center;">${driverName[0] || 'Г'}</div>
                    <div>
                        <div style="font-size:16px; font-weight:900;">${driverName} ❯</div>
                        <div style="font-size:11px; color:#a1a1aa;">${jObj.name}</div>
                    </div>
                </div>
                <div style="display:flex; gap:8px; margin-bottom:8px;">
                    <div class="yp-card" style="flex:1; margin:0; display:flex; justify-content:space-between; align-items:center;">
                        <div><div style="font-size:16px; font-weight:900;">${ratingStr}</div><div style="font-size:10px; color:#a1a1aa;">Рейтинг</div></div>
                        <span style="font-size:22px; color:#facc15;">★</span>
                    </div>
                    <div class="yp-card" style="flex:1; margin:0; cursor:pointer;" onclick="cycleCursorStyle()">
                        <div style="font-size:11px; font-weight:900;">Стиль курсора</div>
                        <div style="font-size:11px; color:#facc15; font-weight:800; margin-top:3px;">${cursorLabels[cursorStyle]}</div>
                    </div>
                </div>
                <div class="yp-card" style="padding:4px 12px;">
                    <div class="yp-row"><span>Парк</span><span style="color:#a1a1aa;">Самозанятый ❯</span></div>
                    <div class="yp-row"><span>Тариф и авто</span><span style="color:#a1a1aa;">${curCar.tariff} · ${curCar.name.split(' ')[0]}</span></div>
                    <div class="yp-row"><span>Оплата</span><span style="color:#a1a1aa;">Наличными или картой</span></div>
                    <div class="yp-row" onclick="toggleAutoAccept()"><span>Автоприём заказов</span><span style="color:${autoAcceptOrders ? '#4ade80' : '#a1a1aa'};">${autoAcceptOrders ? 'ВКЛ ❯' : 'ВЫКЛ ❯'}</span></div>
                    <div class="yp-row" onclick="showToast('ДИАГНОСТИКА ПРОЙДЕНА: ДВИГАТЕЛЬ И ТОРМОЗА 100%', true)"><span>Диагностика авто</span><span style="color:#4ade80;">OK ❯</span></div>
                    <div class="yp-row" onclick="showToast('ФОТОКОНТРОЛЬ ПРОЙДЕН: РЕЙТИНГ ПОДТВЕРЖДЁН!', true)"><span>Фотоконтроль</span><span style="color:#38bdf8;">Пройден ❯</span></div>
                </div>
            `;
        }
    }
// --- END GAME PART 4A ---
    // KIKLAUD MARKET
    window.switchMarketTab = function(tab) {
        activeMarketSubTab = tab;
        ['used', 'rentout', 'web'].forEach(t => {
            const btn = document.getElementById('mtab-' + t);
            if (btn) btn.style.color = (t === tab) ? '#facc15' : '#94a3b8';
        });
        renderMarketApp();
    };

    window.buyUsedCarListing = function(listingId) {
        const item = USED_CARS_MARKET_DB.find(x => x.id === listingId);
        if (!item) return;
        const car = CARS_DB.find(c => c.id === item.carId);
        if (!car) return;
        if (car.owned) { showToast('У ВАС УЖЕ ЕСТЬ ЭТА МОДЕЛЬ В ГАРАЖЕ'); return; }
        if (money < item.price) { showToast(`НЕДОСТАТОЧНО СРЕДСТВ (НУЖНО ${item.price.toLocaleString('ru-RU')} ₽)`); return; }
        money -= item.price; car.owned = true; boughtUsedCarIds.push(listingId);
        rentedCarId = null; activeCarId = car.id; showcaseIdx = CARS_DB.findIndex(c => c.id === car.id);
        applyBrandBodyKit(car); syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`КУПЛЕНО С ПРОБЕГОМ: ${item.title}!`, true);
        renderMarketApp(); updatePhoneHomeWidget();
    };

    window.toggleLeaseEstate = function(estId) {
        if (!ownedEstateIds.includes(estId)) return;
        const idx = leasedOutEstateIds.indexOf(estId);
        if (idx >= 0) { leasedOutEstateIds.splice(idx, 1); showToast('НЕДВИЖИМОСТЬ СНЯТА С АРЕНДЫ'); }
        else { leasedOutEstateIds.push(estId); showToast('КВАРТИРА/ДОМ СДАНЫ В АРЕНДУ (+50% К ДОХОДУ)', true); }
        saveGameProgress(); renderMarketApp();
    };

    window.toggleLeaseCar = function(carId) {
        if (carId === activeCarId) { showToast('НЕЛЬЗЯ СДАТЬ МАШИНУ, НА КОТОРОЙ ВЫ СЕЙЧАС ЕДЕТЕ'); return; }
        const idx = leasedOutCarIds.indexOf(carId);
        if (idx >= 0) { leasedOutCarIds.splice(idx, 1); showToast('АВТОМОБИЛЬ ВОЗВРАЩЁН В ВАШ ГАРАЖ'); }
        else { leasedOutCarIds.push(carId); showToast('АВТО СДАНО В АРЕНДУ ДРУГИМ ВОДИТЕЛЯМ!', true); }
        saveGameProgress(); renderMarketApp();
    };

    window.saveMarketWebsiteUrl = function() {
        const inp = document.getElementById('market-site-input');
        if (inp && inp.value.trim()) { marketSiteUrl = inp.value.trim(); saveGameProgress(); showToast('САЙТ СИНХРОНИЗИРОВАН!', true); renderMarketApp(); }
    };

    window.syncWebMarketPromo = function() {
        const promoKey = 'web_sync_bonus';
        if (claimedQuests.includes(promoKey)) { showToast('БОНУС УЖЕ ПОЛУЧЕН'); return; }
        claimedQuests.push(promoKey); money += 25000; coins += 40;
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast('СИНХРОНИЗАЦИЯ С ВЕБ-МАРКЕТОМ: +25 000 ₽ · +40 KC!', true);
        renderMarketApp(); updatePhoneHomeWidget();
    };

    function renderMarketApp() {
        const box = document.getElementById('market-sec-body');
        if (!box) return;
        if (activeMarketSubTab === 'used') {
            box.innerHTML = `<div style="font-size:11px; color:#38bdf8; font-weight:800; margin-bottom:6px;">Вторичный авторынок от граждан:</div>` +
                USED_CARS_MARKET_DB.map(u => {
                    const car = CARS_DB.find(c => c.id === u.carId);
                    const isOwned = car && car.owned;
                    return `<div class="job-item"><div style="font-size:10px; color:#94a3b8;">Продавец: ${u.seller}</div><strong style="font-size:13px;">${u.title}</strong><div style="font-size:11px; color:#cbd5e1; margin:3px 0;">${u.note}</div><div style="font-weight:900; color:#4ade80; font-size:14px;">${u.price.toLocaleString('ru-RU')} ₽</div><button type="button" class="job-btn" style="background:${isOwned ? '#334155' : '#38bdf8'}; color:${isOwned ? '#94a3b8' : '#090d16'};" onclick="buyUsedCarListing('${u.id}')">${isOwned ? 'УЖЕ В ГАРАЖЕ ✓' : 'КУПИТЬ Б/У АВТО'}</button></div>`;
                }).join('');
        } else if (activeMarketSubTab === 'rentout') {
            const myEstates = ESTATE_DB.filter(e => ownedEstateIds.includes(e.id));
            const myExtraCars = CARS_DB.filter(c => c.owned && c.id !== 'vaz2107');
            box.innerHTML = `<div style="font-size:11px; font-weight:900; color:#facc15; margin-bottom:6px;">ВАША НЕДВИЖИМОСТЬ (${myEstates.length}):</div>` +
                (myEstates.length === 0 ? '<div style="font-size:11px; color:#64748b; margin-bottom:8px;">Нет купленных квартир</div>' : myEstates.map(e => {
                    const leased = leasedOutEstateIds.includes(e.id);
                    return `<div class="job-item"><strong>${e.name}</strong><button type="button" class="bank-btn" onclick="toggleLeaseEstate('${e.id}')">${leased ? 'Сдаётся (Снять)' : 'Сдать в аренду (+50%)'}</button></div>`;
                }).join('')) +
                `<div style="font-size:11px; font-weight:900; color:#38bdf8; margin:6px 0;">ВАШИ АВТО (${myExtraCars.length}):</div>` +
                (myExtraCars.length === 0 ? '<div style="font-size:11px; color:#64748b;">Нет дополнительных авто</div>' : myExtraCars.map(c => {
                    const leased = leasedOutCarIds.includes(c.id);
                    return `<div class="job-item"><strong>${c.name}</strong><button type="button" class="bank-btn" onclick="toggleLeaseCar('${c.id}')">${leased ? 'В аренде (Вернуть)' : 'Сдать авто в аренду'}</button></div>`;
                }).join(''));
        } else {
            const synced = claimedQuests.includes('web_sync_bonus');
            box.innerHTML = `<div class="job-item"><div style="font-weight:900; font-size:13px; color:#e879f9;">САЙТ-МАГАЗИН</div><input type="text" class="cpm-input" id="market-site-input" style="width:100%; font-size:11px; margin:6px 0;" value="${marketSiteUrl}"><button type="button" class="bank-btn" onclick="saveMarketWebsiteUrl()">Сохранить адрес</button><button type="button" class="job-btn" onclick="syncWebMarketPromo()">${synced ? 'СИНХРОНИЗИРОВАНО ✓' : 'БОНУС САЙТА (+25 000 ₽)'}</button></div>`;
        }
    }

    window.takeBankLoan = function(amount) {
        if (completedTrips < 2) { showToast('СПЛИТ ДОСТУПЕН ПОСЛЕ 2 ЗАКАЗОВ'); return; }
        if (bankDebt > 0) { showToast('СНАЧАЛА ПОГАСИТЕ ТЕКУЩИЙ ДОЛГ'); return; }
        money += amount; bankDebt += Math.round(amount * 1.25);
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`СПЛИТ ОДОБРЕН: +${amount.toLocaleString('ru-RU')} ₽`, true);
        renderProApp(); updatePhoneHomeWidget();
    };

    function addPassengerReview(clientName, finesCount) {
        const stars = finesCount === 0 ? 5 : (finesCount === 1 ? 4 : 3);
        driverReviews.unshift({ author: clientName, stars, text: finesCount === 0 ? 'Отличная поездка и комфортный автомобиль!' : 'Были замечания по вождению.', tag: finesCount === 0 ? 'Комфорт' : 'ПДД' });
        if (driverReviews.length > 20) driverReviews.pop();
        driverRating = Math.max(3.5, Math.min(5.0, (driverRating * 9 + stars) / 10));
        completedTrips++;
        const dot = document.getElementById('msg-dot'); if (dot) dot.style.display = 'inline';
        saveGameProgress();
    }

    // BATTLE PASS
    window.switchBpSubTab = function(sub) { bpActiveSubTab = sub; renderBattlePass(); };
    window.buyBattlePassPremium = function() {
        if (bpPremium || coins < 250) { showToast('НУЖНО 250 KC'); return; }
        coins -= 250; bpPremium = true; syncAllWalletUI(); saveGameProgress(); playCashSound(); renderBattlePass();
    };
    window.buyKcExclusive = function(itemId) {
        if (kcShopOwned.includes(itemId)) return;
        const item = KC_SHOP_DB.find(x => x.id === itemId);
        if (!item || coins < item.cost) { showToast('НЕДОСТАТОЧНО KC'); return; }
        coins -= item.cost; kcShopOwned.push(itemId);
        if (itemId === 'jesko') { const j = CARS_DB.find(c => c.id === 'jesko'); if (j) { j.owned = true; rentedCarId = null; activeCarId = 'jesko'; } }
        applyBrandBodyKit(CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0]);
        syncAllWalletUI(); saveGameProgress(); playCashSound(); renderBattlePass();
    };
    window.claimQuestReward = function(qId) {
        if (claimedQuests.includes(qId)) return;
        const q = BP_QUESTS_DB.find(x => x.id === qId);
        if (!q || (questProgress[q.key] || 0) < q.target) return;
        claimedQuests.push(qId); playerXP += q.xp; coins += q.coins;
        syncAllWalletUI(); saveGameProgress(); playCashSound(); renderBattlePass();
    };
    window.claimBpReward = function(lvlNum, isPrem) {
        const lvl = Number(lvlNum);
        if (getPlayerLevelInfo().lvl < lvl || (isPrem && !bpPremium)) return;
        const list = isPrem ? bpClaimedPrem : bpClaimedFree;
        if (list.includes(lvl)) return;
        const item = BATTLEPASS_DB.find(b => b.lvl === lvl);
        if (!item) return;
        const rType = isPrem ? item.premType : item.freeType;
        const rVal = isPrem ? item.premVal : item.freeVal;
        if (rType === 'money') money += Number(rVal);
        else if (rType === 'coins') coins += Number(rVal);
        else if (rType === 'tune') { getCarTuning(activeCarId)[rVal] = true; applyBrandBodyKit(CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0]); }
        else if (rType === 'car') { const c = CARS_DB.find(x => x.id === rVal); if (c) { c.owned = true; rentedCarId = null; activeCarId = c.id; applyBrandBodyKit(c); } }
        list.push(lvl); syncAllWalletUI(); saveGameProgress(); playCashSound(); renderBattlePass();
    };

    function renderBattlePass() {
        const box = document.getElementById('msec-battlepass');
        if (!box) return;
        const lvlInfo = getPlayerLevelInfo();
        const navHtml = `<div class="tab-row" style="margin-bottom:10px;"><button type="button" class="t-btn ${bpActiveSubTab === 'main' ? 'active' : ''}" onclick="switchBpSubTab('main')">Главная</button><button type="button" class="t-btn ${bpActiveSubTab === 'rewards' ? 'active' : ''}" onclick="switchBpSubTab('rewards')">Награды</button><button type="button" class="t-btn ${bpActiveSubTab === 'quests' ? 'active' : ''}" onclick="switchBpSubTab('quests')">Задания</button><button type="button" class="t-btn ${bpActiveSubTab === 'shop' ? 'active' : ''}" onclick="switchBpSubTab('shop')">Магазин KC</button></div>`;
        if (bpActiveSubTab === 'main') {
            box.innerHTML = navHtml + `<div class="job-item"><div style="font-size:16px; font-weight:900;">Этап ${lvlInfo.lvl} из 15 (${coins} KC)</div><div style="height:8px; background:#1e293b; border-radius:99px; overflow:hidden; margin:8px 0;"><div style="height:100%; width:${lvlInfo.pct}%; background:#c084fc;"></div></div>${bpPremium ? '<div style="color:#facc15; font-weight:900;">★ PREMIUM АКТИВЕН</div>' : '<button type="button" class="job-btn" onclick="buyBattlePassPremium()">Купить Premium (250 KC)</button>'}</div>`;
        } else if (bpActiveSubTab === 'rewards') {
            box.innerHTML = navHtml + BATTLEPASS_DB.map(b => `<div class="job-item"><strong>Этап ${b.lvl}:</strong> ${b.freeLabel} / ★ ${b.premLabel} <div style="display:flex; gap:6px; margin-top:6px;"><button type="button" class="fmap-btn" style="flex:1;" onclick="claimBpReward(${b.lvl}, false)">${bpClaimedFree.includes(b.lvl) ? 'Получено ✓' : 'Забрать'}</button><button type="button" class="fmap-btn" style="flex:1;" onclick="claimBpReward(${b.lvl}, true)">${bpClaimedPrem.includes(b.lvl) ? 'Получено ✓' : 'Premium'}</button></div></div>`).join('');
        } else if (bpActiveSubTab === 'quests') {
            box.innerHTML = navHtml + BP_QUESTS_DB.map(q => `<div class="job-item"><strong>${q.title}</strong> (${Math.min(q.target, Math.floor(questProgress[q.key] || 0))}/${q.target})<button type="button" class="fmap-btn" style="width:100%; margin-top:6px;" onclick="claimQuestReward('${q.id}')">${claimedQuests.includes(q.id) ? 'Получено ✓' : 'Забрать награду'}</button></div>`).join('');
        } else {
            box.innerHTML = navHtml + KC_SHOP_DB.map(ex => `<div class="job-item"><strong>${ex.name}</strong> (${ex.cost} KC)<div style="font-size:11px; color:#94a3b8;">${ex.desc}</div><button type="button" class="job-btn" onclick="buyKcExclusive('${ex.id}')">${kcShopOwned.includes(ex.id) ? 'Куплено ✓' : 'Купить за ' + ex.cost + ' KC'}</button></div>`).join('');
        }
    }
// --- END GAME PART 4B-1 ---
    // КАРШЕРИНГ И НЕДВИЖИМОСТЬ
    window.rentCarsharingCar = function(carId) {
        const car = CARS_DB.find(c => c.id === carId && c.rentPerMin > 0);
        if (!car || money < car.rentPerMin) { showToast(`НУЖНО ${car ? car.rentPerMin : 500} ₽`); return; }
        money -= car.rentPerMin; rentedCarId = car.id; activeCarId = car.id; rentTimerSec = 60; fuel = 100;
        applyBrandBodyKit(car); syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`АРЕНДОВАНО: ${car.name} (-${car.rentPerMin} ₽/МИН)`, true); renderCarsharingModal();
    };
    window.stopCarsharingRent = function() {
        if (!rentedCarId) return;
        rentedCarId = null;
        const ownedFirst = CARS_DB.find(c => c.owned && !leasedOutCarIds.includes(c.id)) || CARS_DB[0];
        activeCarId = ownedFirst.id; applyBrandBodyKit(ownedFirst); syncAllWalletUI(); saveGameProgress(); renderCarsharingModal();
    };
    function renderCarsharingModal() {
        const box = document.getElementById('msec-carsharing');
        if (!box) return;
        const rentList = CARS_DB.filter(c => c.rentPerMin > 0 && !c.owned && !c.kcOnly);
        box.innerHTML = (rentedCarId ? `<button type="button" class="game-action-btn" style="width:100%; margin-bottom:8px;" onclick="stopCarsharingRent()">Завершить аренду</button>` : '') +
            rentList.map(c => `<div class="opt-card ${rentedCarId === c.id ? 'selected' : ''}" onclick="rentCarsharingCar('${c.id}')"><div><strong>${c.name}</strong> <span style="color:#38bdf8;">[${c.tariff}]</span></div><div style="font-weight:900; color:#fb7185;">${rentedCarId === c.id ? 'В АРЕНДЕ' : c.rentPerMin + ' ₽/мин'}</div></div>`).join('');
    }

    window.buyEstateItem = function(id) {
        if (ownedEstateIds.includes(id)) return;
        const item = ESTATE_DB.find(e => e.id === id);
        if (!item || money < item.price) { showToast('НЕДОСТАТОЧНО СРЕДСТВ'); return; }
        money -= item.price; ownedEstateIds.push(item.id); playerXP += 120;
        syncAllWalletUI(); saveGameProgress(); playCashSound(); renderEstateModal();
    };
    window.collectPassiveIncome = function() {
        if (pendingPassiveIncome <= 0) return;
        money += pendingPassiveIncome; todayEarnings += pendingPassiveIncome; pendingPassiveIncome = 0;
        syncAllWalletUI(); saveGameProgress(); playCashSound(); renderEstateModal();
    };
    function renderEstateModal() {
        const box = document.getElementById('msec-estate');
        if (!box) return;
        box.innerHTML = `<div class="job-item"><button type="button" class="bank-btn" onclick="collectPassiveIncome()">Собрать прибыль: ${pendingPassiveIncome.toLocaleString('ru-RU')} ₽</button></div>` +
            ESTATE_DB.map(e => `<div class="job-item"><strong>${e.name}</strong> (${e.price.toLocaleString('ru-RU')} ₽)<div style="display:flex; gap:6px; margin-top:6px;"><button type="button" class="fmap-btn sto" style="flex:1;" onclick="if(activeInterior)exitCurrentInterior(); routeToEstate('${e.id}');">📍 Маршрут</button>${ownedEstateIds.includes(e.id) ? '' : `<button type="button" class="bank-btn" style="flex:1; margin:0;" onclick="buyEstateItem('${e.id}')">Купить</button>`}</div></div>`).join('');
    }

    function syncAllWalletUI() {
        document.getElementById('hud-money').textContent = money.toLocaleString('ru-RU') + ' ₽';
        document.getElementById('title-money').textContent = money.toLocaleString('ru-RU') + ' ₽';
        document.getElementById('title-coins').textContent = coins + ' KC';
        document.getElementById('title-driver-name').textContent = driverName;
        document.getElementById('title-rating').textContent = '★ ' + driverRating.toFixed(2);
        document.getElementById('title-assets').textContent = 'Имущество: ' + ownedEstateIds.length;
    }

    window.buyOrToggleTuning = function(type) {
        if (rentedCarId) { showToast('НЕЛЬЗЯ ТЮНИНГОВАТЬ КАРШЕРИНГ'); return; }
        const tune = getCarTuning(activeCarId);
        const costs = { engine: tune.engineStage === 0 ? 40500 : 108000, susp: 34200, spoiler: 19800, tint: 10800, neon: 25200 };
        if (type === 'engine' && tune.engineStage >= 2) return;
        if (type !== 'engine' && tune[type]) return;
        if (money < costs[type]) { showToast('НЕДОСТАТОЧНО СРЕДСТВ'); return; }
        money -= costs[type];
        if (type === 'engine') tune.engineStage++; else tune[type] = true;
        applyBrandBodyKit(CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0]);
        syncAllWalletUI(); saveGameProgress(); playCashSound(); renderTuning();
    };
    function renderTuning() {
        const tune = getCarTuning(activeCarId);
        document.getElementById('tuning-list').innerHTML = `
            <div class="opt-card" onclick="buyOrToggleTuning('engine')"><div><strong>Чип-тюнинг (Stage ${tune.engineStage}/2)</strong></div><div style="color:#4ade80;">${tune.engineStage >= 2 ? 'МАКС' : 'Улучшить'}</div></div>
            <div class="opt-card" onclick="buyOrToggleTuning('susp')"><div><strong>Спорт-подвеска</strong></div><div style="color:#4ade80;">${tune.sportSusp ? 'ОК' : '34 200 ₽'}</div></div>
            <div class="opt-card" onclick="buyOrToggleTuning('spoiler')"><div><strong>Спойлер</strong></div><div style="color:#4ade80;">${tune.spoiler ? 'ОК' : '19 800 ₽'}</div></div>
            <div class="opt-card" onclick="buyOrToggleTuning('tint')"><div><strong>Тонировка 95%</strong></div><div style="color:#4ade80;">${tune.tint ? 'ОК' : '10 800 ₽'}</div></div>
            <div class="opt-card" onclick="buyOrToggleTuning('neon')"><div><strong>Неон днища</strong></div><div style="color:#4ade80;">${tune.neon ? 'ОК' : '25 200 ₽'}</div></div>
        `;
    }

    let showcaseIdx = Math.max(0, CARS_DB.findIndex(c => c.id === activeCarId));
    window.updateShowcaseUI = function() {
        const c = CARS_DB[showcaseIdx];
        document.getElementById('driver-name-input').value = driverName;
        document.getElementById('hud-fuel').textContent = Math.ceil(fuel) + '%';
        document.getElementById('showcase-car-name').textContent = c.name;
        const statusTxt = c.owned ? (c.id === activeCarId ? 'ВЫБРАНО' : 'В ГАРАЖЕ') : (c.kcOnly ? 'МАГАЗИН KC' : (c.price.toLocaleString('ru-RU') + ' ₽'));
        document.getElementById('showcase-car-meta').textContent = `${c.tariff.toUpperCase()} · ${Math.round(c.maxSpd * 3.6)} КМ/Ч · ${statusTxt}`;
        syncAllWalletUI(); applyBrandBodyKit(c);
        if (c.owned && !leasedOutCarIds.includes(c.id)) { rentedCarId = null; activeCarId = c.id; saveGameProgress(); renderProApp(); }
    };
    window.cycleShowcaseCar = function(dir) { showcaseIdx = (showcaseIdx + dir + CARS_DB.length) % CARS_DB.length; window.updateShowcaseUI(); };
    window.updateShowcaseUI(); window.toggleFpsCounter(showFps);

    window.togglePhone = function() {
        isPhoneOpen = !isPhoneOpen;
        document.getElementById('driver-phone').classList.toggle('open', isPhoneOpen);
        if (isPhoneOpen) { if (incomingOffer) window.openPhoneApp('pro', 'orders'); else window.goPhoneHome(); }
    };
    window.cancelOrder = function() {
        activeOrder = null; missionStage = 'none'; targetMarker.visible = false; passengerGroup.visible = false;
        dynamicRoutePoints = []; document.getElementById('navi-turn-pill').style.display = 'none';
        setNavBanner(isOnDuty ? 'КИКЛАУД ПРО: ПОИСК ЗАКАЗОВ НА ЛИНИИ...' : '');
        saveGameProgress(); renderProApp();
    };
    window.openGameModal = function(tab) {
        document.getElementById('main-modal').classList.add('open');
        const isBuildingUI = ['carsharing', 'estate', 'garage', 'tuning', 'interior'].includes(tab);
        document.getElementById('main-menu-tabs').style.display = isBuildingUI ? 'none' : 'flex';
        document.getElementById('modal-main-title').textContent = 'KIKLAUD RP 2.6';
        switchModalTab(tab || 'modes');
    };
    window.closeGameModal = function() { document.getElementById('main-modal').classList.remove('open'); };
    window.switchModalTab = function(tab) {
        document.querySelectorAll('.m-sec').forEach(el => el.style.display = 'none');
        document.getElementById('msec-' + tab).style.display = 'block';
        document.querySelectorAll('.t-btn').forEach(b => b.classList.remove('active'));
        const tabBtn = document.getElementById('mtab-' + tab); if (tabBtn) tabBtn.classList.add('active');
        if (tab === 'carsharing') renderCarsharingModal();
        if (tab === 'garage') renderGarage();
        if (tab === 'tuning') renderTuning();
        if (tab === 'battlepass') renderBattlePass();
        if (tab === 'estate') renderEstateModal();
    };

    window.setGameMode = function(mode, keepSavedRoute) {
        gameMode = mode;
        document.querySelectorAll('#msec-modes .opt-card').forEach(el => el.classList.remove('selected'));
        document.getElementById('mode-' + mode).classList.add('selected');
        if (keepSavedRoute && (activeOrder || savedWaypoint)) { closeGameModal(); return; }
        activeOrder = null; savedWaypoint = null; passengerGroup.visible = false; dynamicRoutePoints = [];
        document.getElementById('navi-turn-pill').style.display = 'none';
        if (mode === 'timeattack') spawnNextCheckpoint();
        else { missionStage = 'none'; targetMarker.visible = false; setNavBanner(''); }
        saveGameProgress(); closeGameModal();
    };
    function spawnNextCheckpoint() {
        missionStage = 'checkpoint';
        const cp = roadNodes[Math.floor(Math.random() * roadNodes.length)];
        targetMarker.visible = true; markerMat.color.setHex(0x38bdf8);
        targetMarker.position.set(cp.x, 0.08, cp.z);
        recalculateProRoute(carGroup.position.x, carGroup.position.z, cp.x, cp.z);
        setNavBanner('ЧЕКПОИНТ ОТМЕЧЕН НА НАВИГАТОРЕ (+1 500 ₽)');
    }
    function renderGarage() {
        const salonCars = CARS_DB.filter(c => !c.kcOnly);
        document.getElementById('cars-list').innerHTML = salonCars.map(c => `<div class="opt-card ${c.id === activeCarId && !rentedCarId ? 'selected' : ''}" onclick="selectOrBuyCar('${c.id}')"><div><strong>${c.name}</strong> <span style="color:#38bdf8;">[${c.tariff}]</span></div><div style="font-weight:800; color:${c.owned ? '#4ade80' : '#f59e0b'};">${c.owned ? 'В ГАРАЖЕ' : c.price.toLocaleString('ru-RU') + ' ₽'}</div></div>`).join('');
    }
    window.selectOrBuyCar = function(id) {
        const car = CARS_DB.find(c => c.id === id);
        if (!car) return;
        if (!car.owned) {
            if (money < car.price) { showToast(`НУЖНО ${car.price.toLocaleString('ru-RU')} ₽`); return; }
            money -= car.price; car.owned = true; syncAllWalletUI(); playCashSound();
        }
        rentedCarId = null; activeCarId = id; showcaseIdx = CARS_DB.findIndex(c => c.id === id);
        applyBrandBodyKit(car); saveGameProgress(); renderGarage(); renderProApp();
    };

    window.applyGraphicsPreset = function(preset) {
        currentGfxPreset = preset;
        document.querySelectorAll('#msec-settings .opt-card').forEach(b => b.classList.toggle('selected', b.dataset.preset === preset));
        const dpr = window.devicePixelRatio || 1;
        renderer.setPixelRatio(preset === 'ultra' ? Math.min(dpr, 2) : (preset === 'high' ? Math.min(dpr, 1.5) : 1.0));
        renderer.shadowMap.enabled = (preset === 'ultra' || preset === 'high');
        camera.far = preset === 'low' ? 1200 : 2800;
        camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); saveGameProgress();
    };
    applyGraphicsPreset(currentGfxPreset);

    let steerInputVal = 0;
    window.changeSteerType = function(t) {
        currentSteerType = t;
        document.getElementById('buttons-steer').style.display = t === 'buttons' ? 'flex' : 'none';
        document.getElementById('wheel-ctrl').style.display = t === 'wheel' ? 'block' : 'none';
        saveGameProgress();
    };
    window.changeSteerType(currentSteerType);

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
        el.addEventListener('pointerup', () => set(false)); el.addEventListener('pointerleave', () => set(false)); el.addEventListener('pointercancel', () => set(false));
    }
    bindBtn('btn-gas', 'gas'); bindBtn('btn-brake', 'brake'); bindBtn('btn-left', 'left'); bindBtn('btn-right', 'right');

    window.addEventListener('keydown', e => {
        initAudio();
        if (e.code === 'KeyW' || e.code === 'ArrowUp') input.gas = true;
        if (e.code === 'KeyS' || e.code === 'ArrowDown') input.brake = true;
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = true;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = true;
        if (e.code === 'KeyH') playHorn();
        if (e.code === 'KeyP') togglePhone();
        if (e.code === 'KeyF' && isPlaying) toggleVehicleOnFoot();
        if (e.code === 'KeyE' && isPlaying) { if (activeInterior) exitCurrentInterior(); else enterNearbyInterior(); }
        if (e.code === 'KeyM' && isPlaying) { if (fullMapModal.classList.contains('open')) window.closeFullMap(); else window.openFullMap(); }
    });
    window.addEventListener('keyup', e => {
        if (e.code === 'KeyW' || e.code === 'ArrowUp') input.gas = false;
        if (e.code === 'KeyS' || e.code === 'ArrowDown') input.brake = false;
        if (e.code === 'KeyA' || e.code === 'ArrowLeft') input.left = false;
        if (e.code === 'KeyD' || e.code === 'ArrowRight') input.right = false;
    });

    window.cycleCamera = function() {
        camMode = (camMode + 1) % 3;
        const curCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
        exteriorBodyGroup.visible = isOnFoot ? true : (camMode !== 1 || curCar.bodyType === 'cabrio');
        if (camMode === 1) showToast('КАМЕРА: LOGITECH G29 КОКПИТ', true);
    };

    function drawPlayerCursorIcon(ctx2d, styleKey) {
        if (styleKey === 'car') { ctx2d.fillStyle = '#facc15'; ctx2d.fillRect(-4.5, -8, 9, 16); ctx2d.fillStyle = '#090d16'; ctx2d.fillRect(-3.5, -4, 7, 4); }
        else if (styleKey === 'sport') { ctx2d.fillStyle = '#ef4444'; ctx2d.beginPath(); ctx2d.moveTo(0, -10); ctx2d.lineTo(6, 8); ctx2d.lineTo(0, 5); ctx2d.lineTo(-6, 8); ctx2d.closePath(); ctx2d.fill(); }
        else { ctx2d.fillStyle = '#e2e8f0'; ctx2d.beginPath(); ctx2d.moveTo(0, -9); ctx2d.lineTo(6.5, 7.5); ctx2d.lineTo(0, 3.5); ctx2d.lineTo(-6.5, 7.5); ctx2d.closePath(); ctx2d.fill(); }
    }

    const fullMapModal = document.getElementById('fullmap-modal');
    const fullMapCanvas = document.getElementById('fullmap-canvas');
    const fmCtx = fullMapCanvas.getContext('2d');

    window.openFullMap = function() {
        fullMapModal.classList.add('open');
        const rect = fullMapCanvas.parentElement.getBoundingClientRect();
        fullMapCanvas.width = Math.max(300, Math.floor(rect.width)); fullMapCanvas.height = Math.max(300, Math.floor(rect.height));
        drawFullMapCanvas();
    };
    window.closeFullMap = function() { fullMapModal.classList.remove('open'); };

    function drawFullMapCanvas() {
        if (!fullMapModal.classList.contains('open')) return;
        const W = fullMapCanvas.width, H = fullMapCanvas.height, cx = W / 2, cy = H / 2;
        const scale = Math.min(W, H) / (HALF_CITY * 1.65);

        fmCtx.clearRect(0, 0, W, H); fmCtx.fillStyle = '#141c27'; fmCtx.fillRect(0, 0, W, H);
        fmCtx.strokeStyle = '#283446'; fmCtx.lineWidth = Math.max(1.2, 8 * scale);
        for (let g = -48; g < 48; g += 2) {
            const rPos = (g * BLOCK_SIZE + BLOCK_SIZE / 2) * scale;
            fmCtx.beginPath(); fmCtx.moveTo(cx + rPos, cy - HALF_CITY * scale); fmCtx.lineTo(cx + rPos, cy + HALF_CITY * scale); fmCtx.stroke();
            fmCtx.beginPath(); fmCtx.moveTo(cx - HALF_CITY * scale, cy + rPos); fmCtx.lineTo(cx + HALF_CITY * scale, cy + rPos); fmCtx.stroke();
        }
        fmCtx.fillStyle = '#074366';
        fmCtx.fillRect(cx + (RIVER_X - RIVER_WIDTH / 2) * scale, cy - HALF_CITY * scale, RIVER_WIDTH * scale, HALF_CITY * 2 * scale);

        if (buildingFootprints) {
            for (let b = 0; b < buildingFootprints.length; b++) {
                const fp = buildingFootprints[b];
                fmCtx.fillStyle = fp.isPark ? '#165336' : '#263244';
                fmCtx.fillRect(cx + (fp.x - fp.w / 2) * scale, cy + (fp.z - fp.d / 2) * scale, fp.w * scale, fp.d * scale);
            }
        }

        fmCtx.fillStyle = 'rgba(148, 163, 184, 0.92)'; fmCtx.font = '800 9px Arial'; fmCtx.textAlign = 'center';
        [{ name: 'ИЛЬИНСКОЕ ШОССЕ', x: 180, z: HIGHWAY_Z - 14 }, { name: 'УЛ. КОРОЛЁВА', x: NORTH_HWY_X - 75, z: -260 }, { name: 'ЮЖНЫЙ БУЛЬВАР', x: -140, z: 490 }, { name: 'ЖК ЮЖНЫЙ', x: -136, z: 544 }, { name: 'NOVOGRAD BAY', x: 1220, z: 20 }].forEach(dl => fmCtx.fillText(dl.name, cx + dl.x * scale, cy + dl.z * scale));

        if (targetMarker.visible && dynamicRoutePoints.length > 1) {
            fmCtx.strokeStyle = missionStage === 'pickup' ? '#22c55e' : (missionStage === 'custom' ? '#f97316' : '#facc15');
            fmCtx.lineWidth = 3.5; fmCtx.beginPath();
            dynamicRoutePoints.forEach((pt, idx) => { const rx = cx + pt.x * scale, rz = cy + pt.z * scale; if (idx === 0) fmCtx.moveTo(rx, rz); else fmCtx.lineTo(rx, rz); });
            fmCtx.stroke();
        }

        const actorX = isOnFoot ? playerPedMesh.position.x : carGroup.position.x;
        const actorZ = isOnFoot ? playerPedMesh.position.z : carGroup.position.z;
        fmCtx.save(); fmCtx.translate(cx + actorX * scale, cy + actorZ * scale); fmCtx.rotate(-(isOnFoot ? playerHeading : heading) + Math.PI);
        drawPlayerCursorIcon(fmCtx, cursorStyle);
        fmCtx.restore();
    }

    fullMapCanvas.addEventListener('pointerdown', e => {
        const rect = fullMapCanvas.getBoundingClientRect();
        const W = fullMapCanvas.width, H = fullMapCanvas.height, scale = Math.min(W, H) / (HALF_CITY * 1.65);
        const snapped = snapToNearestRoad((e.clientX - rect.left - W / 2) / scale, (e.clientY - rect.top - H / 2) / scale);
        setCustomWaypoint(snapped.x, snapped.z, 'Точка на карте');
        showToast('МАРШРУТ ПОСТРОЕН ПО ДОРОГАМ', true);
    });
// --- END GAME PART 4B-2 ---
    // --- 9. ГЛАВНЫЙ ЦИКЛ ---
    let speed = 0, heading = 0, steerAngle = 0, pitchAngle = 0, walkPhase = 0, distAccumMeters = 0;
    const mapCanvas = document.getElementById('minimap'), mctx = mapCanvas.getContext('2d');
    let lastTime = performance.now(), frames = 0, fpsAcc = 0, prevBlinkOn = false, passiveTimer = 0, lastStoPopupTime = 0;

    function issueFine(reason, now) {
        if (now - lastFineTime < 4500) return;
        lastFineTime = now; tripFines++; money = Math.max(0, money - 1500); syncAllWalletUI(); saveGameProgress();
        showToast(`ШТРАФ ПДД (${reason.toUpperCase()}): -1 500 ₽`);
    }

    function animateHumanStep(humanGroup, phaseVal, isMoving) {
        const ud = humanGroup.userData;
        if (!ud || !ud.leftLegPivot) return;
        if (!isMoving) { ud.leftLegPivot.rotation.x = 0; ud.rightLegPivot.rotation.x = 0; ud.leftArmPivot.rotation.x = 0; ud.rightArmPivot.rotation.x = 0; return; }
        const swing = Math.sin(phaseVal) * 0.55;
        ud.leftLegPivot.rotation.x = swing; ud.rightLegPivot.rotation.x = -swing; ud.leftArmPivot.rotation.x = -swing * 0.75; ud.rightArmPivot.rotation.x = swing * 0.75;
    }

    function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        updateAutoTimeOfDay(dt);

        if (showFps) { frames++; fpsAcc += dt; if (fpsAcc >= 0.5) { document.getElementById('hud-fps').textContent = Math.round(frames / fpsAcc); frames = 0; fpsAcc = 0; } }

        const targetLift = isPhoneOpen ? 1 : 0;
        phoneLiftProgress += (targetLift - phoneLiftProgress) * Math.min(1, dt * 10);
        driverHandGroup.position.y = 0.72 + phoneLiftProgress * 0.42; driverHandGroup.position.z = 0.44 + phoneLiftProgress * 0.14; driverHandGroup.visible = phoneLiftProgress > 0.04;

        const blinkOn = Math.floor(now / 380) % 2 === 0;
        if (blinkerState !== 'none' && blinkOn !== prevBlinkOn) playRelayClick();
        prevBlinkOn = blinkOn;
        leftTurnMat.color.setHex((blinkOn && (blinkerState === 'left' || blinkerState === 'hazard')) ? 0xf59e0b : 0x451a03);
        rightTurnMat.color.setHex((blinkOn && (blinkerState === 'right' || blinkerState === 'hazard')) ? 0xf59e0b : 0x451a03);

        const cycleTime = (now / 1000) % 12;
        trafficLights.forEach((tl, idx) => {
            const localT = (cycleTime + (idx % 2) * 6) % 12;
            const state = localT < 5 ? 'green' : (localT < 6.5 ? 'yellow' : (localT < 11 ? 'red' : 'yellow'));
            tl.redMat.color.setHex(state === 'red' ? 0xef4444 : 0x450a0a);
            tl.yelMat.color.setHex(state === 'yellow' ? 0xfacc15 : 0x422006);
            tl.grnMat.color.setHex(state === 'green' ? 0x22c55e : 0x052e16);
        });

        const actorPos = isOnFoot ? playerPedMesh.position : carGroup.position;
        giftMeshes.forEach(g => {
            if (!g.mesh.visible) return;
            g.mesh.rotation.y += dt * 1.8;
            if (Math.hypot(actorPos.x - g.spot.x, actorPos.z - g.spot.z) < 4.5) {
                g.mesh.visible = false; collectedGiftIds.push(g.spot.id); money += g.spot.rewardMoney; coins += g.spot.rewardCoins;
                syncAllWalletUI(); saveGameProgress(); playCashSound();
                showToast(`ПОДАРОК: +${g.spot.rewardMoney.toLocaleString('ru-RU')} ₽ · +${g.spot.rewardCoins} KC!`, true);
            }
        });

        const carLimit = Math.min(trafficCars.length, Math.ceil(trafficCount * 0.62));
        const pedLimit = Math.min(pedestrians.length, Math.max(0, trafficCount - carLimit));
        if (trafficCount > 0 && !activeInterior) {
            for (let i = 0; i < carLimit; i++) {
                const tc = trafficCars[i]; let targetSpd = tc.baseSpd;
                if (tc.axis === 'z' && Math.abs(tc.mesh.position.x - RIVER_X) < RIVER_WIDTH / 2 + 2) tc.mesh.position.x = RIVER_X - BLOCK_SIZE / 2 - tc.dir * 3.6;
                const dxP = carGroup.position.x - tc.mesh.position.x, dzP = carGroup.position.z - tc.mesh.position.z;
                if (tc.axis === 'x' && Math.abs(dzP) < 3.4 && dxP * tc.dir > 0 && dxP * tc.dir < 17) targetSpd = 0;
                if (tc.axis === 'z' && Math.abs(dxP) < 3.4 && dzP * tc.dir > 0 && dzP * tc.dir < 17) targetSpd = 0;
                tc.curSpd += (targetSpd - tc.curSpd) * Math.min(1, dt * 5);
                tc.brakeMat.color.setHex(tc.curSpd < tc.baseSpd * 0.5 ? 0xef4444 : 0x7f1d1d);
                tc.mesh.position[tc.axis] += tc.dir * tc.curSpd * dt;
                if (tc.wheels) tc.wheels.forEach(w => { w.rotation.x += tc.curSpd * dt * 2.2; });
                if (Math.abs(tc.mesh.position[tc.axis]) > 2300) {
                    tc.dir *= -1;
                    if (tc.axis === 'x') { tc.mesh.position.z = tc.roadIndex + tc.dir * 3.6; tc.mesh.rotation.y = tc.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
                    else { tc.mesh.position.x = tc.roadIndex - tc.dir * 3.6; tc.mesh.rotation.y = tc.dir > 0 ? 0 : Math.PI; }
                }
            }
            for (let pIdx = 0; pIdx < pedLimit; pIdx++) {
                const p = pedestrians[pIdx];
                p.mesh.position[p.axis] += p.dir * p.spd * dt; p.phase += dt * 7.5; animateHumanStep(p.mesh, p.phase, true);
                if (p.mesh.position[p.axis] > p.maxBound) { p.dir = -1; p.mesh.rotation.y = p.axis === 'x' ? -Math.PI / 2 : Math.PI; }
                if (p.mesh.position[p.axis] < p.minBound) { p.dir = 1; p.mesh.rotation.y = p.axis === 'x' ? Math.PI / 2 : 0; }
            }
        }

        if (!isPlaying) {
            const orbitAng = now * 0.0005;
            camera.position.set(carGroup.position.x + Math.sin(orbitAng) * 6.4, 2.35, carGroup.position.z + Math.cos(orbitAng) * 6.4);
            camera.lookAt(carGroup.position.x, 0.95, carGroup.position.z);
            renderer.render(scene, camera);
            return;
        }

        if (rentedCarId) {
            rentTimerSec -= dt;
            if (rentTimerSec <= 0) {
                rentTimerSec = 60;
                const rCar = CARS_DB.find(c => c.id === rentedCarId);
                const fee = rCar ? rCar.rentPerMin : 500;
                if (money >= fee) { money -= fee; syncAllWalletUI(); saveGameProgress(); showToast(`КАРШЕРИНГ: -${fee} ₽/МИН`); }
                else window.stopCarsharingRent();
            }
        }

        if (isOnDuty && !activeOrder) {
            if (!incomingOffer) {
                nextOfferCountdown -= dt;
                if (nextOfferCountdown <= 0) {
                    incomingOffer = createSingleOrder(); incomingOfferTimer = 15.0;
                    if (autoAcceptOrders) { window.acceptIncomingOffer(); showToast('АВТОПРИЁМ: НОВЫЙ ЗАКАЗ ПРИНЯТ!', true); }
                    else { playOrderPing(); isPhoneOpen = true; document.getElementById('driver-phone').classList.add('open'); window.openPhoneApp('pro', 'orders'); }
                }
            } else {
                incomingOfferTimer -= dt;
                if (incomingOfferTimer <= 0) { incomingOffer = null; nextOfferCountdown = 4.0; renderProApp(); }
                else if (isPhoneOpen && activeProSubTab === 'orders') renderProApp();
            }
        }

        if (ownedEstateIds.length > 0 || leasedOutCarIds.length > 0) {
            passiveTimer += dt;
            if (passiveTimer >= 60) {
                passiveTimer = 0; let inc = 0;
                ownedEstateIds.forEach(oid => { const it = ESTATE_DB.find(e => e.id === oid); if (it) inc += Math.round(it.income * (leasedOutEstateIds.includes(oid) ? 1.5 : 1.0)); });
                leasedOutCarIds.forEach(cid => { const cObj = CARS_DB.find(c => c.id === cid); if (cObj) inc += Math.max(400, Math.round((cObj.rentPerMin || 400) * 0.7)); });
                pendingPassiveIncome += inc; saveGameProgress();
            }
        }

        if (isOnFoot) {
            if (engineGain && soundEnabled) engineGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.05);
            const btnSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
            playerHeading += (btnSteer !== 0 ? btnSteer : steerInputVal) * 2.8 * dt;
            let walkSpd = input.gas ? 5.4 : (input.brake ? -3.2 : 0);
            const nx = playerPedMesh.position.x + Math.sin(playerHeading) * walkSpd * dt;
            const nz = playerPedMesh.position.z + Math.cos(playerHeading) * walkSpd * dt;

            if (activeInterior) {
                playerPedMesh.position.x = Math.max(-11.5, Math.min(11.5, nx)); playerPedMesh.position.z = Math.max(-9.5, Math.min(9.5, nz));
                if (Math.hypot(playerPedMesh.position.x, playerPedMesh.position.z + 4.0) < 1.8 && Math.abs(walkSpd) > 0.1) openInteriorTerminal(activeInterior);
            } else {
                let blocked = Math.abs(nx) > HALF_CITY - 6 || Math.abs(nz) > HALF_CITY - 6;
                if (!blocked) { for (let i = 0; i < colliders.length; i++) { const c = colliders[i]; if (nx > c.minX && nx < c.maxX && nz > c.minZ && nz < c.maxZ) { blocked = true; break; } } }
                if (!blocked) { playerPedMesh.position.x = nx; playerPedMesh.position.z = nz; }
                let nearDoor = null;
                for (let dIdx = 0; dIdx < interiorDoors.length; dIdx++) { if (Math.hypot(playerPedMesh.position.x - interiorDoors[dIdx].x, playerPedMesh.position.z - interiorDoors[dIdx].z) < 4.5) { nearDoor = interiorDoors[dIdx]; break; } }
                const enterBtn = document.getElementById('btn-enter-interior');
                if (nearDoor) { enterBtn.style.display = 'block'; enterBtn.textContent = `🚪 ВОЙТИ: ${nearDoor.title.toUpperCase()} [E]`; } else enterBtn.style.display = 'none';
            }

            playerPedMesh.rotation.y = playerHeading; walkPhase += Math.abs(walkSpd) * dt * 2.4; animateHumanStep(playerPedMesh, walkPhase, Math.abs(walkSpd) > 0.1);
            document.getElementById('speed-val').textContent = Math.round(Math.abs(walkSpd) * 3.6);
            const camDist = activeInterior ? 3.8 : 4.6, camH = activeInterior ? INTERIOR_Y + 2.2 : 2.3;
            camera.position.lerp(new THREE.Vector3(playerPedMesh.position.x - Math.sin(playerHeading) * camDist, camH, playerPedMesh.position.z - Math.cos(playerHeading) * camDist), Math.min(1, dt * 10));
            camera.lookAt(playerPedMesh.position.x, playerPedMesh.position.y + 1.35, playerPedMesh.position.z);
            renderer.render(scene, camera);
            return;
        }

        if (passengerAnim) {
            passengerAnim.progress += dt * 1.4;
            const t = Math.min(1, passengerAnim.progress);
            passengerGroup.position.x = passengerAnim.startX + (passengerAnim.endX - passengerAnim.startX) * t;
            passengerGroup.position.z = passengerAnim.startZ + (passengerAnim.endZ - passengerAnim.startZ) * t;
            passengerGroup.position.y = passengerAnim.startY + (passengerAnim.endY - passengerAnim.startY) * t;
            passengerGroup.rotation.y = Math.atan2(passengerAnim.endX - passengerAnim.startX, passengerAnim.endZ - passengerAnim.startZ);
            animateHumanStep(passengerGroup, t * Math.PI * 6, true);
            if (t >= 1) { animateHumanStep(passengerGroup, 0, false); const cb = passengerAnim.onDone; passengerAnim = null; cb(); }
        } else if (passengerGroup.visible) animateHumanStep(passengerGroup, 0, false);

        const baseSpec = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
        const tune = getCarTuning(activeCarId);
        const effMaxSpd = baseSpec.maxSpd * (1 + tune.engineStage * 0.14);
        const effAccel = baseSpec.accel * (1 + tune.engineStage * 0.16);
        const fuelBurn = (baseSpec.fuelRate || 1.0) * (kcShopOwned.includes('eco_chip') ? 0.35 : 1.0);

        const hasFuel = fuel > 0.05;
        const towBtn = document.getElementById('tow-truck-btn');
        let targetPitch = 0;

        if (!hasFuel) { fuel = 0; speed *= Math.pow(0.05, dt); if (Math.abs(speed) < 0.2) speed = 0; towBtn.style.display = 'block'; }
        else {
            towBtn.style.display = 'none';
            if (input.gas && !passengerAnim) { speed += effAccel * dt; fuel = Math.max(0, fuel - dt * 0.36 * fuelBurn); if (speed < effMaxSpd * 0.9) targetPitch = -0.025; }
            else if (input.brake && !passengerAnim) { speed -= 38 * dt; if (speed > 1) targetPitch = 0.032; if (speed < 0) fuel = Math.max(0, fuel - dt * 0.2 * fuelBurn); }
            else speed *= Math.pow(0.24, dt);
        }

        pedal3DGas.rotation.x = input.gas ? -0.68 : -0.35;
        pedal3DBrake.rotation.x = input.brake ? -0.68 : -0.35;
        const rpmRatio = hasFuel ? Math.min(1, Math.abs(speed) / effMaxSpd) : 0;
        g29Leds.forEach((led, idx) => { led.mat.color.setHex(rpmRatio > (idx + 0.5) / 6 ? led.activeColor : 0x1e293b); });

        brakeLightMat.color.setHex(input.brake ? 0xef4444 : 0x991b1b);
        document.getElementById('hud-fuel').textContent = Math.ceil(fuel) + '%';
        document.getElementById('rpm-fill').style.width = (hasFuel ? (12 + rpmRatio * 88) : 0) + '%';

        if (engineOsc && engineGain && soundEnabled) {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            if (!hasFuel) engineGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.05);
            else { engineOsc.frequency.setTargetAtTime(46 + rpmRatio * 98 + (input.gas ? 14 : 0), audioCtx.currentTime, 0.06); engineGain.gain.setTargetAtTime(0.035 + rpmRatio * 0.045, audioCtx.currentTime, 0.06); }
        }

        speed = Math.max(-15, Math.min(effMaxSpd, speed));
        if (Math.abs(speed) < 0.05 && (!hasFuel || (!input.gas && !input.brake))) speed = 0;

        const btnSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
        steerAngle += ((btnSteer !== 0 ? btnSteer : steerInputVal) * 0.55 - steerAngle) * Math.min(1, dt * (tune.sportSusp ? 12 : 9));
        if (Math.abs(speed) > 0.2) heading += steerAngle * (tune.sportSusp ? 2.6 : 2.3) * dt * (speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(speed) / 8);

        const nextX = carGroup.position.x + Math.sin(heading) * speed * dt;
        const nextZ = carGroup.position.z + Math.cos(heading) * speed * dt;

        let inRiver = false;
        if (Math.abs(nextX - RIVER_X) < RIVER_WIDTH / 2 - 1.2) {
            let onBridge = false;
            for (let b = 0; b < BRIDGE_GZ_LIST.length; b++) { if (Math.abs(nextZ - (BRIDGE_GZ_LIST[b] * BLOCK_SIZE + BLOCK_SIZE / 2)) < 8.2) { onBridge = true; break; } }
            if (!onBridge) inRiver = true;
        }

        let hit = inRiver || Math.abs(nextX) > HALF_CITY - 6 || Math.abs(nextZ) > HALF_CITY - 6;
        if (!hit) { for (let i = 0; i < colliders.length; i++) { const c = colliders[i]; if (nextX > c.minX && nextX < c.maxX && nextZ > c.minZ && nextZ < c.maxZ) { hit = true; break; } } }
        if (!hit) {
            distAccumMeters += Math.hypot(nextX - carGroup.position.x, nextZ - carGroup.position.z);
            if (distAccumMeters >= 1000) { distAccumMeters -= 1000; questProgress.distanceKm = (questProgress.distanceKm || 0) + 1; }
            carGroup.position.x = nextX; carGroup.position.z = nextZ;
        } else { if (Math.abs(speed) > 8) issueFine('ДТП', now); speed = -speed * 0.35; }

        pitchAngle += (targetPitch - pitchAngle) * Math.min(1, dt * 7);
        carGroup.rotation.y = heading; chassisPivot.rotation.z = -steerAngle * (speed / effMaxSpd) * (tune.sportSusp ? 0.055 : 0.115); chassisPivot.rotation.x = pitchAngle;
        steeringGroup.rotation.z = -steerAngle * 2.6;
        wheels.forEach((w, idx) => { w.rotation.x += speed * dt * 2.2; if (idx < 2) w.rotation.y = steerAngle * 0.5; });

        const kmh = Math.round(Math.abs(speed) * 3.6);
        const gearTxt = !hasFuel ? 'N' : (speed < -0.2 ? 'R' : (kmh === 0 ? 'P' : 'D'));
        document.getElementById('speed-val').textContent = kmh;
        const gEl = document.getElementById('gear-val'); if (gEl) gEl.textContent = gearTxt;
        if (camMode === 1) update3DCockpitCluster(kmh, gearTxt, Math.ceil(fuel));

        gasStations.forEach(gs => {
            if (Math.hypot(carGroup.position.x - gs.x, carGroup.position.z - (gs.z + 8.5)) < 4.6 && kmh < 8 && fuel < 99) {
                const cost = Math.round((100 - fuel) * 35 * 0.9);
                if (money >= cost) { money -= cost; fuel = 100; syncAllWalletUI(); saveGameProgress(); showToast(`БАК 100% (-${cost.toLocaleString('ru-RU')} ₽ · КЕШБЭК 10%)`, true); }
            }
        });

        tuningStations.forEach(ts => {
            if (Math.hypot(carGroup.position.x - ts.x, carGroup.position.z - (ts.z + 8.5)) < 4.8 && kmh < 4 && now - lastStoPopupTime > 8000) { lastStoPopupTime = now; openGameModal('tuning'); }
        });

        const turnPill = document.getElementById('navi-turn-pill');
        if (targetMarker.visible && !passengerAnim) {
            targetMarker.scale.setScalar(1 + Math.sin(now * 0.006) * 0.12);
            if (now - lastRouteCalcTime > 120) {
                lastRouteCalcTime = now;
                recalculateProRoute(carGroup.position.x, carGroup.position.z, targetMarker.position.x, targetMarker.position.z);
                if (fullMapModal.classList.contains('open')) drawFullMapCanvas();
            }

            let totalRouteMeters = 0;
            for (let k = 1; k < dynamicRoutePoints.length; k++) totalRouteMeters += Math.hypot(dynamicRoutePoints[k].x - dynamicRoutePoints[k - 1].x, dynamicRoutePoints[k].z - dynamicRoutePoints[k - 1].z);
            const distToM = Math.hypot(targetMarker.position.x - carGroup.position.x, targetMarker.position.z - carGroup.position.z);

            let arrowIcon = '↑ ПРЯМО', maneuverDistM = Math.round(totalRouteMeters);
            if (dynamicRoutePoints.length >= 2) {
                const wp1 = dynamicRoutePoints[1];
                const dToWp1 = Math.round(Math.hypot(wp1.x - carGroup.position.x, wp1.z - carGroup.position.z));
                let relCar = Math.atan2(wp1.x - carGroup.position.x, wp1.z - carGroup.position.z) - heading;
                while (relCar > Math.PI) relCar -= Math.PI * 2; while (relCar < -Math.PI) relCar += Math.PI * 2;
                if (Math.abs(relCar) > 2.2) { arrowIcon = '↺ РАЗВОРОТ'; maneuverDistM = dToWp1; }
                else if (relCar > 0.65) { arrowIcon = '↰ НАЛЕВО'; maneuverDistM = dToWp1; }
                else if (relCar < -0.65) { arrowIcon = '↱ НАПРАВО'; maneuverDistM = dToWp1; }
            }
            turnPill.style.display = 'block'; turnPill.textContent = `${arrowIcon} · ${maneuverDistM} М`;

            if (missionStage === 'custom' && distToM < 6.5) { showToast('ВЫ ПРИБЫЛИ · ВЫЙДИТЕ ИЗ АВТО [F]', true); window.clearCustomWaypoint(); }
            else if (missionStage === 'pickup' && distToM < 5.5 && kmh < 10) {
                missionStage = 'anim_in'; speed = 0; setNavBanner('ПОСАДКА...');
                passengerAnim = {
                    mode: 'enter', progress: 0, startX: passengerGroup.position.x, startY: 0.22, startZ: passengerGroup.position.z, endX: carGroup.position.x, endY: 0.0, endZ: carGroup.position.z,
                    onDone: () => {
                        passengerGroup.visible = false; missionStage = 'dropoff'; markerMat.color.setHex(0xfacc15);
                        targetMarker.position.set(activeOrder.dropoff.curbX, 0.08, activeOrder.dropoff.curbZ);
                        recalculateProRoute(carGroup.position.x, carGroup.position.z, activeOrder.dropoff.curbX, activeOrder.dropoff.curbZ);
                        setNavBanner(`В ПУТИ: ${activeOrder.dropoff.area.toUpperCase()}`); saveGameProgress();
                    }
                };
            } else if (missionStage === 'dropoff' && distToM < 5.5 && kmh < 10) {
                missionStage = 'anim_out'; speed = 0;
                const completedOrder = activeOrder;
                const cleanTips = tripFines === 0 ? Math.round(completedOrder.reward * 0.15) : 0;
                const grossPay = completedOrder.reward + cleanTips;
                const taxFee = autoTaxEnabled ? Math.round(grossPay * 0.04) : 0;
                const bankDeduction = bankDebt > 0 ? Math.min(bankDebt, Math.round(grossPay * 0.35)) : 0;
                const netPay = Math.max(100, grossPay - bankDeduction - taxFee);

                activeOrder = null; targetMarker.visible = false; dynamicRoutePoints = []; turnPill.style.display = 'none';
                passengerGroup.position.set(carGroup.position.x, 0, carGroup.position.z); passengerGroup.visible = true;
                passengerAnim = {
                    mode: 'exit', progress: 0, startX: carGroup.position.x, startY: 0.0, startZ: carGroup.position.z, endX: completedOrder.dropoff.pedX, endY: 0.22, endZ: completedOrder.dropoff.pedZ,
                    onDone: () => {
                        passengerGroup.visible = false; missionStage = 'none';
                        money += netPay; todayEarnings += netPay; todayTips += cleanTips; bankDebt = Math.max(0, bankDebt - bankDeduction);
                        playerXP += 90; coins += 15; questProgress.trips = (questProgress.trips || 0) + 1; questProgress.earnedMoney = (questProgress.earnedMoney || 0) + netPay;
                        addPassengerReview(completedOrder.client, tripFines); syncAllWalletUI(); saveGameProgress(); playCashSound();
                        showToast(`ВЫПОЛНЕНО: +${netPay.toLocaleString('ru-RU')} ₽ · +15 KC`, true);
                        nextOfferCountdown = 4.0; setNavBanner(isOnDuty ? 'КИКЛАУД ПРО: ПОИСК ЗАКАЗА...' : ''); renderProApp();
                    }
                };
            } else if (missionStage === 'checkpoint' && distToM < 5.8) { money += 1500; todayEarnings += 1500; playerXP += 40; coins += 5; syncAllWalletUI(); saveGameProgress(); playCashSound(); spawnNextCheckpoint(); }
        } else if (!targetMarker.visible) turnPill.style.display = 'none';

        if (camMode === 0) {
            camera.position.lerp(new THREE.Vector3(carGroup.position.x - Math.sin(heading) * 7.8, 3.4, carGroup.position.z - Math.cos(heading) * 7.8), Math.min(1, dt * 8));
            camera.lookAt(carGroup.position.x + Math.sin(heading) * 6, 1.2, carGroup.position.z + Math.cos(heading) * 6);
        } else if (camMode === 1) {
            const dX = Math.cos(heading) * 0.42 + Math.sin(heading) * 0.16, dZ = -Math.sin(heading) * 0.42 + Math.cos(heading) * 0.16;
            camera.position.set(carGroup.position.x + dX, 1.26, carGroup.position.z + dZ);
            camera.lookAt(carGroup.position.x + dX + Math.sin(heading) * 20, 0.92, carGroup.position.z + dZ + Math.cos(heading) * 20);
        } else {
            camera.position.lerp(new THREE.Vector3(carGroup.position.x - Math.sin(heading) * 14.5, 7.6, carGroup.position.z - Math.cos(heading) * 14.5), Math.min(1, dt * 7));
            camera.lookAt(carGroup.position.x, 1.0, carGroup.position.z);
        }

        // МИНИ-КАРТА
        mctx.clearRect(0, 0, 142, 142); mctx.fillStyle = '#141c27'; mctx.fillRect(0, 0, 142, 142);
        mctx.save(); mctx.translate(71, 71); mctx.rotate(heading - Math.PI);
        const scale = 0.24;
        mctx.fillStyle = '#242f3f'; mctx.fillRect(-600, -600, 1200, 1200);
        mctx.fillStyle = '#074366'; mctx.fillRect((RIVER_X - RIVER_WIDTH / 2 - carGroup.position.x) * scale, -600, RIVER_WIDTH * scale, 1200);
        if (buildingFootprints) {
            for (let b = 0; b < buildingFootprints.length; b++) {
                const fp = buildingFootprints[b];
                const bx = (fp.x - carGroup.position.x) * scale, bz = (fp.z - carGroup.position.z) * scale;
                if (Math.abs(bx) > 95 || Math.abs(bz) > 95) continue;
                mctx.fillStyle = fp.isPark ? '#165336' : '#334155';
                mctx.fillRect(bx - (fp.w * scale) / 2, bz - (fp.d * scale) / 2, fp.w * scale, fp.d * scale);
            }
        }
        if (targetMarker.visible && dynamicRoutePoints.length > 1) {
            mctx.strokeStyle = missionStage === 'pickup' ? '#22c55e' : (missionStage === 'custom' ? '#f97316' : '#facc15');
            mctx.lineWidth = 3.2; mctx.beginPath();
            dynamicRoutePoints.forEach((pt, idx) => { const rx = (pt.x - carGroup.position.x) * scale, rz = (pt.z - carGroup.position.z) * scale; if (idx === 0) mctx.moveTo(rx, rz); else mctx.lineTo(rx, rz); });
            mctx.stroke();
        }
        mctx.restore();
        mctx.save(); mctx.translate(71, 71); drawPlayerCursorIcon(mctx, cursorStyle); mctx.restore();

        renderer.render(scene, camera);
    }

    window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
    requestAnimationFrame(animate);
}
