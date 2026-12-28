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
            ['https:/', 'cloudflare.com', 'ajax', 'libs', 'three.js', 'r128', 'three.min.js'].join('/'),
            ['https:/', 'cdn.jsdelivr.net', 'npm', 'three@0.128.0', 'build', 'three.min.js'].join('/'),
            ['https:/', 'unpkg.com', 'three@0.128.0', 'build', 'three.min.js'].join('/')
        ];
        for (let i = 0; i < mirrors.length; i++) {
            try {
                await loadThreeScript(mirrors[i]);
                if (typeof THREE !== 'undefined') break;
            } catch (e) {}
        }
    }
    if (typeof THREE !== 'undefined' && typeof buildCityEnvironment === 'function') {
        initGameLoop();
    }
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
        const c = document.createElement('canvas');
        c.width = 32; c.height = 256;
        const ctx = c.getContext('2d');
        const g = ctx.createLinearGradient(0, 0, 0, 256);
        g.addColorStop(0, topHex); g.addColorStop(0.55, midHex); g.addColorStop(1, botHex);
        ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 256);
        return new THREE.CanvasTexture(c);
    }

    const skyPresets = [
        { top: '#1e3a8a', mid: '#60a5fa', bot: '#fde68a', fog: 0x93c5fd, sunCol: 0xfff7ed, sunInt: 2.0, hemiInt: 1.2 },   // 0: День
        { top: '#0f172a', mid: '#334155', bot: '#ea580c', fog: 0x475569, sunCol: 0xfdba74, sunInt: 1.55, hemiInt: 0.88 }, // 1: Вечер / Закат
        { top: '#020617', mid: '#0f172a', bot: '#1e293b', fog: 0x091124, sunCol: 0x7dd3fc, sunInt: 0.72, hemiInt: 0.55 }, // 2: Ночь
        { top: '#1e1b4b', mid: '#4f46e5', bot: '#fb923c', fog: 0x64748b, sunCol: 0xfed7aa, sunInt: 1.45, hemiInt: 0.85 }  // 3: Рассвет
    ];

    scene.background = new THREE.Color(skyPresets[0].fog);
    const skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(2800, 18, 12),
        new THREE.MeshBasicMaterial({ map: createSkyTexture(skyPresets[0].top, skyPresets[0].mid, skyPresets[0].bot), side: THREE.BackSide, depthWrite: false, fog: false })
    );
    scene.add(skyDome);
    scene.fog = new THREE.FogExp2(skyPresets[0].fog, 0.00075);

    const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.2, 2900);

    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, skyPresets[0].hemiInt);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(skyPresets[0].sunCol, skyPresets[0].sunInt);
    dirLight.position.set(180, 260, 140);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    const d = 160;
    dirLight.shadow.camera.left = -d; dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d; dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // АВТОМАТИЧЕСКИЕ ИГРОВЫЕ ЧАСЫ (СТАРТ В 08:00 УТРА, 1 ИГРОВОЙ ЧАС = 45 СЕК РЕАЛЬНОГО ВРЕМЕНИ)
    let gameMinutes = 8 * 60;
    let lastSkyPhase = -1;

    function updateAutoTimeOfDay(dt) {
        gameMinutes = (gameMinutes + dt * (60 / 45)) % 1440;
        const hrs = Math.floor(gameMinutes / 60);
        const mins = Math.floor(gameMinutes % 60);
        const clockEl = document.getElementById('hud-clock');
        if (clockEl) clockEl.textContent = String(hrs).padStart(2, '0') + ':' + String(mins).padStart(2, '0');

        let phaseIdx = 0; // День (08:00 - 17:59)
        if (hrs >= 18 && hrs < 21) phaseIdx = 1;      // Вечер (18:00 - 20:59)
        else if (hrs >= 21 || hrs < 5) phaseIdx = 2;  // Ночь (21:00 - 04:59)
        else if (hrs >= 5 && hrs < 8) phaseIdx = 3;   // Рассвет (05:00 - 07:59)

        if (phaseIdx !== lastSkyPhase) {
            lastSkyPhase = phaseIdx;
            const sp = skyPresets[phaseIdx];
            skyDome.material.map = createSkyTexture(sp.top, sp.mid, sp.bot);
            skyDome.material.needsUpdate = true;
            scene.background.setHex(sp.fog);
            scene.fog.color.setHex(sp.fog);
            dirLight.color.setHex(sp.sunCol);
            dirLight.intensity = sp.sunInt;
            hemiLight.intensity = sp.hemiInt;
        }
    }

    const world = buildCityEnvironment(scene, renderer);
    const { BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_GX, RIVER_X, RIVER_WIDTH, BRIDGE_GZ_LIST, HIGHWAY_Z, taxiBaseCenter, carsharingCenter, salonCenter, estateCenter, gasStations, tuningStations, estateMarkers, roadWorks, colliders, roadNodes, trafficLights, buildingFootprints } = world;

    function createSideCheckersTexture() {
        const c = document.createElement('canvas'); c.width = 256; c.height = 64;
        const ctx = c.getContext('2d');
        ctx.clearRect(0, 0, 256, 64);
        const sq = 12;
        for (let col = 0; col < 12; col++) {
            for (let row = 0; row < 3; row++) {
                ctx.fillStyle = (col + row) % 2 === 0 ? '#0f172a' : 'rgba(255,255,255,0.85)';
                ctx.fillRect(10 + col * sq, 14 + row * sq, sq, sq);
            }
        }
        ctx.fillStyle = '#0f172a'; ctx.font = '900 28px Arial';
        ctx.fillText('TAXI', 162, 42);
        return new THREE.CanvasTexture(c);
    }

    function createRoofSignTexture() {
        const c = document.createElement('canvas'); c.width = 256; c.height = 64;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 256, 64);
        ctx.strokeStyle = '#0f172a'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, 250, 58);
        ctx.fillStyle = '#0f172a'; ctx.font = '900 36px Arial'; ctx.textAlign = 'center';
        ctx.fillText('TAXI', 128, 45);
        return new THREE.CanvasTexture(c);
    }

    function createHeadlightGlowTexture() {
        const c = document.createElement('canvas'); c.width = 128; c.height = 128;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
        g.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
        g.addColorStop(0.28, 'rgba(186, 230, 253, 0.72)');
        g.addColorStop(0.65, 'rgba(56, 189, 248, 0.22)');
        g.addColorStop(1, 'rgba(56, 189, 248, 0.0)');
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

    const coreShape = new THREE.Shape();
    coreShape.moveTo(-1.35, 0.28); coreShape.lineTo(-1.35, 0.96);
    coreShape.lineTo(1.15, 0.96); coreShape.lineTo(1.15, 0.28); coreShape.closePath();
    CAR_GEOS.core = new THREE.ExtrudeGeometry(coreShape, { depth: 1.88, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.11, bevelThickness: 0.11 });
    CAR_GEOS.core.translate(0, 0, -0.94); CAR_GEOS.core.rotateY(-Math.PI / 2);

    const hoodShape = new THREE.Shape();
    hoodShape.moveTo(1.05, 0.56); hoodShape.lineTo(1.05, 0.96);
    hoodShape.quadraticCurveTo(1.75, 0.92, 2.34, 0.68); hoodShape.lineTo(2.34, 0.54); hoodShape.closePath();
    CAR_GEOS.hood = new THREE.ExtrudeGeometry(hoodShape, { depth: 1.78, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.09, bevelThickness: 0.09 });
    CAR_GEOS.hood.translate(0, 0, -0.89); CAR_GEOS.hood.rotateY(-Math.PI / 2);

    const fBumperShape = new THREE.Shape();
    fBumperShape.moveTo(2.18, 0.25); fBumperShape.lineTo(2.18, 0.68);
    fBumperShape.quadraticCurveTo(2.48, 0.58, 2.42, 0.25); fBumperShape.closePath();
    CAR_GEOS.fBumper = new THREE.ExtrudeGeometry(fBumperShape, { depth: 1.92, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.10, bevelThickness: 0.10 });
    CAR_GEOS.fBumper.translate(0, 0, -0.96); CAR_GEOS.fBumper.rotateY(-Math.PI / 2);

    const trunkShape = new THREE.Shape();
    trunkShape.moveTo(-2.36, 0.56); trunkShape.quadraticCurveTo(-2.34, 0.98, -1.68, 0.99);
    trunkShape.lineTo(-1.25, 0.97); trunkShape.lineTo(-1.25, 0.56); trunkShape.closePath();
    CAR_GEOS.trunk = new THREE.ExtrudeGeometry(trunkShape, { depth: 1.82, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.09, bevelThickness: 0.09 });
    CAR_GEOS.trunk.translate(0, 0, -0.91); CAR_GEOS.trunk.rotateY(-Math.PI / 2);

    const rBumperShape = new THREE.Shape();
    rBumperShape.moveTo(-2.40, 0.25); rBumperShape.lineTo(-2.42, 0.64);
    rBumperShape.lineTo(-2.12, 0.64); rBumperShape.lineTo(-2.12, 0.25); rBumperShape.closePath();
    CAR_GEOS.rBumper = new THREE.ExtrudeGeometry(rBumperShape, { depth: 1.92, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.10, bevelThickness: 0.10 });
    CAR_GEOS.rBumper.translate(0, 0, -0.96); CAR_GEOS.rBumper.rotateY(-Math.PI / 2);

    const sedanCabinShape = new THREE.Shape();
    sedanCabinShape.moveTo(-1.72, 0.94); sedanCabinShape.quadraticCurveTo(-1.26, 1.44, -0.58, 1.48);
    sedanCabinShape.lineTo(0.26, 1.48); sedanCabinShape.quadraticCurveTo(0.84, 1.24, 1.24, 0.94); sedanCabinShape.closePath();
    CAR_GEOS.sedanCabin = new THREE.ExtrudeGeometry(sedanCabinShape, { depth: 1.56, bevelEnabled: true, bevelSegments: 4, steps: 1, bevelSize: 0.08, bevelThickness: 0.08 });
    CAR_GEOS.sedanCabin.translate(0, 0, -0.78); CAR_GEOS.sedanCabin.rotateY(-Math.PI / 2);

    const suvLowerShape = new THREE.Shape();
    suvLowerShape.moveTo(-2.22, 0.36); suvLowerShape.lineTo(-2.26, 1.15);
    suvLowerShape.lineTo(1.10, 1.15); suvLowerShape.lineTo(2.26, 1.05); suvLowerShape.lineTo(2.30, 0.36); suvLowerShape.closePath();
    CAR_GEOS.suvLower = new THREE.ExtrudeGeometry(suvLowerShape, { depth: 1.98, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.08, bevelThickness: 0.08 });
    CAR_GEOS.suvLower.translate(0, 0, -0.99); CAR_GEOS.suvLower.rotateY(-Math.PI / 2);

    const suvCabinShape = new THREE.Shape();
    suvCabinShape.moveTo(-2.14, 1.12); suvCabinShape.lineTo(-2.08, 1.88);
    suvCabinShape.lineTo(0.62, 1.88); suvCabinShape.lineTo(1.12, 1.12); suvCabinShape.closePath();
    CAR_GEOS.suvCabin = new THREE.ExtrudeGeometry(suvCabinShape, { depth: 1.78, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.05, bevelThickness: 0.05 });
    CAR_GEOS.suvCabin.translate(0, 0, -0.89); CAR_GEOS.suvCabin.rotateY(-Math.PI / 2);

    const exteriorBodyGroup = new THREE.Group();
    chassisPivot.add(exteriorBodyGroup);

    const coreBody = new THREE.Mesh(CAR_GEOS.core, bodyMat); coreBody.castShadow = true;
    const hoodMesh = new THREE.Mesh(CAR_GEOS.hood, bodyMat); hoodMesh.castShadow = true;
    const hoodPowerDome = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 1.05), bodyMat);
    hoodPowerDome.position.set(0, 0.92, 1.62); hoodPowerDome.rotation.x = 0.14;

    const frontBumperMesh = new THREE.Mesh(CAR_GEOS.fBumper, bodyMat);
    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.06, 0.26), trimMat); frontLip.position.set(0, 0.24, 2.42);
    const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.14, 0.08), trimMat); lowerIntake.position.set(0, 0.34, 2.46);

    const trunkMesh = new THREE.Mesh(CAR_GEOS.trunk, bodyMat);
    const rearBumperMesh = new THREE.Mesh(CAR_GEOS.rBumper, bodyMat);
    const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.15, 0.16), trimMat); rearDiffuser.position.set(0, 0.29, -2.46);
    [-0.74, -0.56, 0.56, 0.74].forEach(ex => {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.22, 10).rotateX(Math.PI / 2), chromeMat);
        pipe.position.set(ex, 0.27, -2.51); exteriorBodyGroup.add(pipe);
    });

    [-0.99, 0.99].forEach(fx => {
        const fFender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 1.15), bodyMat); fFender.position.set(fx, 0.68, 1.42);
        const rFender = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 1.25), bodyMat); rFender.position.set(fx, 0.72, -1.42);
        const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.09, 2.10), trimMat); sideSkirt.position.set(fx * 1.06, 0.25, 0);

        [0.28, -0.58].forEach(hz => {
            const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.18), chromeMat);
            handle.position.set(fx * 1.07, 0.86, hz); exteriorBodyGroup.add(handle);
        });

        const mirrorGroup = new THREE.Group();
        mirrorGroup.position.set(fx * 1.05, 1.02, 0.84);
        const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 0.06), trimMat); stalk.position.x = fx > 0 ? 0.05 : -0.05;
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.13), bodyMat); housing.position.x = fx > 0 ? 0.12 : -0.12;
        const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.09), chromeMat);
        mirrorGlass.position.set(fx > 0 ? 0.12 : -0.12, 0, -0.068); mirrorGlass.rotation.y = Math.PI;
        mirrorGroup.add(stalk, housing, mirrorGlass);

        exteriorBodyGroup.add(fFender, rFender, sideSkirt, mirrorGroup);
    });

    const cabinGlass = new THREE.Mesh(CAR_GEOS.sedanCabin, glassMat);
    const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.05, 1.15), bodyMat); roofPanel.position.set(0, 1.54, -0.22);
    const suvChassisMesh = new THREE.Mesh(CAR_GEOS.suvLower, bodyMat); suvChassisMesh.visible = false;

    exteriorBodyGroup.add(coreBody, hoodMesh, hoodPowerDome, frontBumperMesh, frontLip, lowerIntake, trunkMesh, rearBumperMesh, rearDiffuser, cabinGlass, roofPanel, suvChassisMesh);

    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const drlMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const brakeLightMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
    const leftTurnMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });
    const rightTurnMat = new THREE.MeshBasicMaterial({ color: 0x451a03 });

    [-0.72, 0.72].forEach(lx => {
        const housing = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.16, 0.14), trimMat);
        housing.position.set(lx, 0.65, 2.41); housing.rotation.y = lx > 0 ? 0.16 : -0.16;

        [-0.11, 0.11].forEach(subX => {
            const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 12).rotateX(Math.PI / 2), headLightMat);
            lens.position.set(lx + subX, 0.66, 2.47); exteriorBodyGroup.add(lens);
        });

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
            bodyMat.color.setHex(0xfacc15);
            bodyMat.metalness = 0.94;
            bodyMat.roughness = 0.10;
        } else {
            bodyMat.color.setHex(car.color);
            bodyMat.metalness = car.id === 'vaz2107' ? 0.35 : 0.72;
            bodyMat.roughness = car.id === 'vaz2107' ? 0.42 : 0.16;
        }
        const isSuv = car.bodyType === 'suv';
        const isCoupe = car.bodyType === 'coupe';

        coreBody.visible = !isSuv; hoodMesh.visible = !isSuv; hoodPowerDome.visible = !isSuv;
        frontBumperMesh.visible = !isSuv; trunkMesh.visible = !isSuv; rearBumperMesh.visible = !isSuv;
        suvChassisMesh.visible = isSuv;
        cabinGlass.geometry = isSuv ? CAR_GEOS.suvCabin : CAR_GEOS.sedanCabin;
        chassisPivot.scale.set(isSuv ? 1.05 : 1.0, isCoupe ? 0.90 : (isSuv ? 1.04 : 1.0), isCoupe ? 1.03 : 0.98);
        roofPanel.position.set(0, isSuv ? 1.92 : 1.54, isSuv ? -0.72 : -0.22);
        roofPanel.scale.set(isSuv ? 1.15 : 1.0, 1, isSuv ? 2.2 : 1.0);

        const isLuxury = car.tariff === 'Бизнес' || car.tariff === 'Премиум';
        sideDecals.forEach(d => { d.visible = !isLuxury; });
        taxiSign.visible = !isLuxury;
        taxiSign.position.set(0, isSuv ? 2.02 : 1.65, -0.18);

        const tune = getCarTuning(car.id);
        spoilerGroup.visible = !!tune.spoiler && !isSuv;
        neonMesh.visible = !!tune.neon;
        glassMat.opacity = tune.tint ? 0.88 : 0.65;

        if (isSuv) {
            const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 16).rotateX(Math.PI / 2), trimMat); spareTire.position.set(0, 1.05, -2.36);
            const spareCover = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.26, 16).rotateX(Math.PI / 2), chromeMat); spareCover.position.set(0, 1.05, -2.37);
            const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.12), chromeMat); bullBar.position.set(0, 0.62, 2.38);
            brandKitGroup.add(spareTire, spareCover, bullBar);
        } else if (car.grill === 'bmw') {
            [-0.24, 0.24].forEach(kx => {
                const rim = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.26, 0.08), chromeMat); rim.position.set(kx, 0.58, 2.46);
                const core = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.21, 0.09), trimMat); core.position.set(kx, 0.58, 2.465);
                brandKitGroup.add(rim, core);
                for (let sl = -0.12; sl <= 0.12; sl += 0.06) {
                    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.20, 0.095), chromeMat);
                    slat.position.set(kx + sl, 0.58, 2.468); brandKitGroup.add(slat);
                }
            });
        } else {
            const frame = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.27, 0.08), chromeMat); frame.position.set(0, 0.58, 2.46);
            const core = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.22, 0.09), trimMat); core.position.set(0, 0.58, 2.465);
            brandKitGroup.add(frame, core);
            for (let sy = -0.07; sy <= 0.07; sy += 0.045) {
                const bar = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.014, 0.095), chromeMat);
                bar.position.set(0, 0.58 + sy, 2.468); brandKitGroup.add(bar);
            }
            const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 14).rotateX(Math.PI / 2), chromeMat);
            emblem.position.set(0, 0.58, 2.515); brandKitGroup.add(emblem);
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

    const cockpitGroup = new THREE.Group();
    const dashBase = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.16, 0.42), trimMat); dashBase.position.set(0, 0.80, 0.86);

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

    const clusterHood = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.10, 0.14), leatherMat); clusterHood.position.set(0.42, 0.93, 0.78);
    const digitalCluster = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.085), new THREE.MeshBasicMaterial({ map: clusterTex }));
    digitalCluster.position.set(0.42, 0.93, 0.708); digitalCluster.rotation.y = Math.PI;

    const steeringGroup = new THREE.Group();
    steeringGroup.position.set(0.42, 0.91, 0.56); steeringGroup.rotation.x = -0.34;
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.018, 10, 24), trimMat);
    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.035, 12).rotateX(Math.PI / 2), leatherMat);
    const spokeH = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.025, 0.018), trimMat);
    steeringGroup.add(wheelRim, wheelHub, spokeH);

    cockpitGroup.add(dashBase, clusterHood, digitalCluster, steeringGroup);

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

    [
        [-1.02, 0.42, 1.42],
        [1.02, 0.42, 1.42],
        [-1.02, 0.42, -1.42],
        [1.02, 0.42, -1.42]
    ].forEach(pos => {
        const arch = new THREE.Mesh(wheelWellGeo, wheelWellMat);
        arch.position.set(pos[0] * 0.96, pos[1], pos[2]);
        carGroup.add(arch);

        const rotor = new THREE.Mesh(rotorGeo, rotorMat);
        rotor.position.set(pos[0] * 0.92, pos[1], pos[2]);
        const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.11), caliperMat);
        caliper.position.set(pos[0] * 0.92, pos[1] + 0.13, pos[2] + (pos[2] > 0 ? -0.13 : 0.13));
        carGroup.add(rotor, caliper);

        const wGroup = new THREE.Group();
        const tire = new THREE.Mesh(tireGeo, tireMat);
        const rimBarrel = new THREE.Mesh(rimBarrelGeo, trimMat);
        const outerLip = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.015, 8, 20).rotateY(Math.PI / 2), chromeMat);
        outerLip.position.x = pos[0] > 0 ? 0.15 : -0.15;
        const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.33, 12).rotateZ(Math.PI / 2), chromeMat);
        wGroup.add(tire, rimBarrel, outerLip, centerCap);

        for (let sp = 0; sp < 5; sp++) {
            const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.54), chromeMat);
            spoke.rotation.x = (sp * Math.PI) / 5;
            wGroup.add(spoke);
        }
        wGroup.position.set(pos[0], pos[1], pos[2]);
        carGroup.add(wGroup);
        wheels.push(wGroup);
    });
// --- END GAME PART 1 ---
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

    const PASSENGERS_DB = [
        { name: "Алексей",   shirt: 0x3b82f6, pants: 0x1e293b, hair: 0x271c19, hat: false },
        { name: "Мария",     shirt: 0xec4899, pants: 0x0f172a, hair: 0x78350f, hat: false },
        { name: "Дмитрий",   shirt: 0x10b981, pants: 0x334155, hair: 0x111827, hat: true  },
        { name: "Елена",     shirt: 0xf59e0b, pants: 0x1e293b, hair: 0xfde047, hat: false },
        { name: "Артём",     shirt: 0x6366f1, pants: 0x0f172a, hair: 0x451a03, hat: true  },
        { name: "София",     shirt: 0xef4444, pants: 0x1e293b, hair: 0x090d16, hat: false },
        { name: "Максим",    shirt: 0x0ea5e9, pants: 0x334155, hair: 0x57534e, hat: false },
        { name: "Виктория",  shirt: 0xa855f7, pants: 0x0f172a, hair: 0x92400e, hat: false }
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
        if (isSuvModel) {
            tGroup.add(new THREE.Mesh(CAR_GEOS.suvLower, tMat), new THREE.Mesh(CAR_GEOS.suvCabin, glassMat));
        } else {
            tGroup.add(new THREE.Mesh(CAR_GEOS.core, tMat), new THREE.Mesh(CAR_GEOS.hood, tMat), new THREE.Mesh(CAR_GEOS.trunk, tMat), new THREE.Mesh(CAR_GEOS.fBumper, tMat), new THREE.Mesh(CAR_GEOS.rBumper, tMat), new THREE.Mesh(CAR_GEOS.sedanCabin, glassMat));
        }
        const tBrakeMat = new THREE.MeshBasicMaterial({ color: 0x7f1d1d });
        const tTail = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.14, 0.08), tBrakeMat); tTail.position.set(0, 0.78, -2.44);
        tGroup.add(tTail);
        const tWheels = [];
        [
            [-0.98, 0.42, 1.40], [0.98, 0.42, 1.40],
            [-0.98, 0.42, -1.40], [0.98, 0.42, -1.40]
        ].forEach(wp => {
            const wg = new THREE.Group();
            wg.add(new THREE.Mesh(tireGeo, tireMat), new THREE.Mesh(rimBarrelGeo, chromeMat));
            wg.position.set(wp[0], wp[1], wp[2]);
            tGroup.add(wg); tWheels.push(wg);
        });
        tGroup.scale.set(0.96, 0.96, 0.96);
        return { tGroup, tBrakeMat, tWheels };
    }

    for (let i = 0; i < 36; i++) {
        const { tGroup, tBrakeMat, tWheels } = createTrafficCarMesh(tColors[i % tColors.length], i % 4 === 0);
        const axis = i % 2 === 0 ? 'x' : 'z';
        const dir = i % 4 < 2 ? 1 : -1;
        let roadIndex = ((i % 35) - 17) * BLOCK_SIZE + BLOCK_SIZE / 2;
        if (axis === 'x') {
            const bGz = BRIDGE_GZ_LIST[i % BRIDGE_GZ_LIST.length];
            roadIndex = bGz * BLOCK_SIZE + BLOCK_SIZE / 2;
            tGroup.position.set(-1000 + ((i * 131) % 2000), 0, roadIndex + dir * 3.6);
            tGroup.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
            if (Math.abs(roadIndex - RIVER_X) < RIVER_WIDTH) roadIndex = (RIVER_GX - 2) * BLOCK_SIZE + BLOCK_SIZE / 2;
            tGroup.position.set(roadIndex - dir * 3.6, 0, -1000 + ((i * 149) % 2000));
            tGroup.rotation.y = dir > 0 ? 0 : Math.PI;
        }
        scene.add(tGroup);
        trafficCars.push({ mesh: tGroup, brakeMat: tBrakeMat, wheels: tWheels, axis, dir, roadIndex, baseSpd: (roadIndex === HIGHWAY_Z ? 18 : 13) + (i % 4), curSpd: 13 });
    }

    const pedShirtColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0xa855f7, 0xec4899, 0x06b6d4, 0xf8fafc];
    for (let p = 0; p < 44; p++) {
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
        const carLimit = Math.min(trafficCars.length, Math.ceil(trafficCount * 0.4));
        const pedLimit = Math.min(pedestrians.length, Math.max(0, trafficCount - carLimit));
        trafficCars.forEach((t, idx) => { t.mesh.visible = idx < carLimit; });
        pedestrians.forEach((p, idx) => { p.mesh.visible = trafficCount > 0 && idx < pedLimit; });
        const sel = document.getElementById('traffic-density-select');
        if (sel) sel.value = String(trafficCount);
        saveGameProgress();
    };
    window.setTrafficDensity(trafficCount);

    // A* НАВИГАТОР ПО ДОРОГАМ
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
        while (openSet.length > 0 && safety < 2800) {
            safety++;
            openSet.sort((a, b) => a.f - b.f);
            const cur = openSet.shift();
            const curKey = cur.gx + ',' + cur.gz;
            if (cur.gx === endNode.gx && cur.gz === endNode.gz) { foundKey = curKey; break; }

            const neighbors = [
                { gx: cur.gx + 1, gz: cur.gz }, { gx: cur.gx - 1, gz: cur.gz },
                { gx: cur.gx, gz: cur.gz + 1 }, { gx: cur.gx, gz: cur.gz - 1 }
            ];
            for (let i = 0; i < neighbors.length; i++) {
                const nb = neighbors[i];
                if (nb.gx < -GRID_RADIUS || nb.gx >= GRID_RADIUS || nb.gz < -GRID_RADIUS || nb.gz >= GRID_RADIUS) continue;
                const crossesRiver = (cur.gx === RIVER_GX - 1 && nb.gx === RIVER_GX) || (cur.gx === RIVER_GX && nb.gx === RIVER_GX - 1);
                if (crossesRiver && !BRIDGE_GZ_LIST.includes(cur.gz)) continue;

                const nbKey = nb.gx + ',' + nb.gz;
                const tentG = cur.g + 1;
                if (gScore[nbKey] === undefined || tentG < gScore[nbKey]) {
                    cameFrom[nbKey] = curKey;
                    gScore[nbKey] = tentG;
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
        missionStage = 'custom';
        targetMarker.visible = true;
        markerMat.color.setHex(0xf97316);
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

    window.routeToTaxiBase = function() {
        closeFullMap();
        setCustomWaypoint(taxiBaseCenter.spawnX, taxiBaseCenter.spawnZ + 14.0, taxiBaseCenter.name);
        showToast('МАРШРУТ: БАЗА ТАКСОПАРКА KIKLAUD', true);
    };

    window.routeToCarsharingBuilding = function() {
        closeFullMap();
        setCustomWaypoint(carsharingCenter.x, carsharingCenter.z + 16.0, carsharingCenter.name);
        showToast('МАРШРУТ: КАРШЕРИНГ KIKLAUD DRIVE', true);
    };

    window.routeToSalonBuilding = function() {
        closeFullMap();
        setCustomWaypoint(salonCenter.x, salonCenter.z + 18.0, salonCenter.name);
        showToast('МАРШРУТ: АВТОСАЛОН KIKLAUD MOTORS', true);
    };

    window.routeToNearestEstateCenter = function() {
        closeFullMap();
        setCustomWaypoint(estateCenter.x, estateCenter.z + 18.0, estateCenter.name);
        showToast('МАРШРУТ: АГЕНТСТВО НЕДВИЖИМОСТИ KIKLAUD ESTATE', true);
    };

    window.routeToNearestGas = function() {
        let nearest = gasStations[0], bestDist = Infinity;
        gasStations.forEach(gs => { const d = Math.hypot(gs.x - carGroup.position.x, gs.z - carGroup.position.z); if (d < bestDist) { bestDist = d; nearest = gs; } });
        closeFullMap();
        setCustomWaypoint(nearest.x, nearest.z + 8.5, nearest.name);
        showToast(`МАРШРУТ: ${nearest.name}`, true);
    };

    window.routeToNearestTuning = function() {
        let nearest = tuningStations[0], bestDist = Infinity;
        tuningStations.forEach(ts => { const d = Math.hypot(ts.x - carGroup.position.x, ts.z - carGroup.position.z); if (d < bestDist) { bestDist = d; nearest = ts; } });
        closeFullMap();
        setCustomWaypoint(nearest.x, nearest.z + 8.5, nearest.name);
        showToast(`МАРШРУТ: ${nearest.name}`, true);
    };

    window.routeToEstate = function(id) {
        const est = ESTATE_DB.find(e => e.id === id);
        if (!est) return;
        closeGameModal();
        setCustomWaypoint(est.gx * BLOCK_SIZE, est.gz * BLOCK_SIZE + 25.0, est.name);
        showToast(`МАРШРУТ ДО ОБЪЕКТА: ${est.name}`, true);
    };

    function createSingleOrder() {
        if (!roadNodes || roadNodes.length === 0) return null;
        const curCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
        const rankMap = { 'Эконом-': 0, 'Эконом': 1, 'Комфорт': 2, 'Комфорт+': 3, 'Бизнес': 4, 'Премиум': 5 };
        const curRank = rankMap[curCar.tariff] || 0;
        const allowedTariffs = ['Эконом'];
        if (curRank >= 2) allowedTariffs.push('Комфорт');
        if (curRank >= 4) allowedTariffs.push('Бизнес');
        if (curRank >= 5) allowedTariffs.push('Премиум');

        const validNodes = roadNodes.filter(n => Math.abs(n.curbX - RIVER_X) > RIVER_WIDTH / 2 + 4);
        let nearNodes = validNodes.filter(n => Math.hypot(n.curbX - carGroup.position.x, n.curbZ - carGroup.position.z) < 620);
        if (nearNodes.length === 0) nearNodes = validNodes;
        const pNode = nearNodes[Math.floor(Math.random() * nearNodes.length)];

        let dNode;
        do { dNode = validNodes[Math.floor(Math.random() * validNodes.length)]; }
        while (Math.hypot(dNode.curbX - pNode.curbX, dNode.curbZ - pNode.curbZ) < 280);

        const distMeters = Math.round(Math.hypot(dNode.curbX - pNode.curbX, dNode.curbZ - pNode.curbZ));
        const pickupMeters = Math.round(Math.hypot(pNode.curbX - carGroup.position.x, pNode.curbZ - carGroup.position.z));
        const tariff = allowedTariffs[Math.floor(Math.random() * allowedTariffs.length)];

        // Старый ВАЗ-2107 (Эконом-) получает урезанную ставку 0.65x
        const carPenalty = curRank === 0 ? 0.65 : 1.0;
        const vipBonus = kcShopOwned.includes('vip_tax') ? 1.25 : 1.0;
        const mult = tariff === 'Премиум' ? 3.2 : (tariff === 'Бизнес' ? 2.2 : (tariff === 'Комфорт' ? 1.5 : 1.0));
        const reward = Math.round((250 + distMeters * 0.55) * mult * carPenalty * vipBonus);
        const pProfile = PASSENGERS_DB[Math.floor(Math.random() * PASSENGERS_DB.length)];

        return {
            client: pProfile.name, profile: pProfile, tariff: curRank === 0 ? 'Эконом (Старое авто)' : tariff,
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
        isOnDuty = !isOnDuty;
        incomingOffer = null;
        if (isOnDuty) {
            showToast('ВЫ ВЫШЛИ НА ЛИНИЮ · ИЩЕМ ЗАКАЗЫ У ТРОТУАРОВ...', true);
            setNavBanner('КИКЛАУД ПРО: ПОИСК ЗАКАЗОВ НА ЛИНИИ...');
            nextOfferCountdown = 3.0;
        } else {
            showToast('ВЫ УШЛИ С ЛИНИИ');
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
        setNavBanner(`ПОДАЧА К ТРОТУАРУ (${activeOrder.pickupDist} М): ${activeOrder.client.toUpperCase()}`);
        isPhoneOpen = false; document.getElementById('driver-phone').classList.remove('open');
        saveGameProgress(); renderProApp();
    };

    window.declineIncomingOffer = function() {
        incomingOffer = null;
        nextOfferCountdown = 4.0;
        if (isOnDuty) setNavBanner('КИКЛАУД ПРО: ПОИСК СЛЕДУЮЩЕГО ЗАКАЗА...');
        renderProApp();
    };

    let nextOfferCountdown = 3.0;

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

    let radioAudio = null, activeRadioIdx = -1;
    const RADIO_STATIONS = [
        { name: 'Kiklaud Synthwave FM', url: 'https://nightride.fm', genre: 'Ночной драйв · Synthwave' },
        { name: 'Lo-Fi Chill & Taxi',   url: 'https://nightride.fm', genre: 'Спокойный ритм · Lo-Fi' },
        { name: 'Phonk & Street Drift', url: 'https://nightride.fm', genre: 'Бас и скорость · Electronic' },
        { name: 'Record Deep House',    url: 'https://hostingradio.ru', genre: 'Клубный вайб · Deep' }
    ];

    window.playRadioStation = function(idx) {
        if (!radioAudio) { radioAudio = new Audio(); radioAudio.crossOrigin = 'anonymous'; radioAudio.volume = 0.45; }
        if (activeRadioIdx === idx) {
            radioAudio.pause(); activeRadioIdx = -1;
            document.getElementById('radio-status-lbl').textContent = 'ВЫКЛ';
            renderRadioApp(); return;
        }
        activeRadioIdx = idx;
        radioAudio.src = RADIO_STATIONS[idx].url;
        radioAudio.play().catch(() => { showToast('НАЖМИТЕ ЕЩЁ РАЗ ДЛЯ ЗАПУСКА ЭФИРА'); });
        document.getElementById('radio-status-lbl').textContent = 'В ЭФИРЕ';
        renderRadioApp();
    };

    window.saveMusicLinks = function() {
        const yEl = document.getElementById('ym-link-input'), sEl = document.getElementById('sp-link-input');
        if (yEl && yEl.value.trim()) yandexMusicUrl = yEl.value.trim();
        if (sEl && sEl.value.trim()) spotifyMusicUrl = sEl.value.trim();
        saveGameProgress();
        showToast('ССЫЛКИ НА ПЛЕЙЛИСТЫ ПРИВЯЗАНЫ!', true);
    };

    function renderRadioApp() {
        const box = document.getElementById('radio-sec-body');
        if (!box) return;
        box.innerHTML = `
            <div style="font-size:11px; font-weight:900; color:#f472b6; margin-bottom:6px;">ВСТРОЕННЫЕ РАДИОСТАНЦИИ АВТО:</div>
            ${RADIO_STATIONS.map((st, idx) => `
                <div class="job-item" style="border-color:${activeRadioIdx === idx ? '#ec4899' : 'rgba(255,255,255,0.1)'};">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div><strong style="font-size:13px;">${st.name}</strong><div style="font-size:10px; color:#94a3b8;">${st.genre}</div></div>
                        <button class="fmap-btn" style="background:${activeRadioIdx === idx ? '#ef4444' : '#ec4899'}; border:none;" onclick="playRadioStation(${idx})">
                            ${activeRadioIdx === idx ? '■ СТОП' : '▶ ЭФИР'}
                        </button>
                    </div>
                </div>
            `).join('')}
            <div class="job-item" style="margin-top:10px; border-color:#facc15;">
                <div style="font-weight:900; font-size:12px; color:#facc15; margin-bottom:4px;">ЯНДЕКС МУЗЫКА И SPOTIFY</div>
                <input type="text" class="cpm-input" id="ym-link-input" style="width:100%; margin-bottom:5px; font-size:11px;" value="${yandexMusicUrl}">
                <a href="${yandexMusicUrl}" target="_blank" style="display:block; text-align:center; background:#facc15; color:#090d16; font-weight:900; font-size:11px; padding:7px; border-radius:8px; text-decoration:none; margin-bottom:8px;">ОТКРЫТЬ ЯНДЕКС МУЗЫКУ ↗</a>
                <input type="text" class="cpm-input" id="sp-link-input" style="width:100%; margin-bottom:5px; font-size:11px;" value="${spotifyMusicUrl}">
                <a href="${spotifyMusicUrl}" target="_blank" style="display:block; text-align:center; background:#1db954; color:#052e16; font-weight:900; font-size:11px; padding:7px; border-radius:8px; text-decoration:none; margin-bottom:6px;">ОТКРЫТЬ SPOTIFY ↗</a>
                <button class="bank-btn" onclick="saveMusicLinks()">Сохранить привязку</button>
            </div>
        `;
    }

    window.goPhoneHome = function() {
        document.getElementById('phone-home-screen').style.display = 'flex';
        document.getElementById('app-view-pro').style.display = 'none';
        document.getElementById('app-view-bank').style.display = 'none';
        document.getElementById('app-view-radio').style.display = 'none';
        updatePhoneHomeWidget();
    };

    window.openPhoneApp = function(app, subTab) {
        document.getElementById('phone-home-screen').style.display = 'none';
        document.getElementById('app-view-pro').style.display = app === 'pro' ? 'flex' : 'none';
        document.getElementById('app-view-bank').style.display = app === 'bank' ? 'flex' : 'none';
        document.getElementById('app-view-radio').style.display = app === 'radio' ? 'flex' : 'none';
        if (app === 'bank') renderBankApp();
        else if (app === 'radio') renderRadioApp();
        else { renderProApp(); if (subTab) window.switchProTab(subTab); }
    };

    function updatePhoneHomeWidget() {
        const elName = document.getElementById('phone-home-driver');
        if (elName) elName.textContent = driverName;
        const elMoney = document.getElementById('phone-home-money');
        if (elMoney) elMoney.textContent = money.toLocaleString('ru-RU') + ' ₽';
        const elCoins = document.getElementById('phone-home-coins');
        if (elCoins) elCoins.textContent = coins + ' KC';
    }

    window.takeBankLoan = function(amount) {
        if (completedTrips < 3) { showToast('КРЕДИТ ДОСТУПЕН ПОСЛЕ 3 ВЫПОЛНЕННЫХ ЗАКАЗОВ'); return; }
        if (bankDebt > 0) { showToast('СНАЧАЛА ПОГАСИТЕ ТЕКУЩИЙ ДОЛГ ПЕРЕД БАНКОМ'); return; }
        const totalWithInterest = Math.round(amount * 1.25);
        money += amount; bankDebt += totalWithInterest;
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`КРЕДИТ ОДОБРЕН: +${amount.toLocaleString('ru-RU')} ₽ (ВОЗВРАТ ${totalWithInterest.toLocaleString('ru-RU')} ₽)`, true);
        renderBankApp(); updatePhoneHomeWidget();
    };

    window.buyCarInstallment = function(carId) {
        if (completedTrips < 5) { showToast('АВТОКРЕДИТ ДОСТУПЕН ПОСЛЕ 5 ПОЕЗДОК В ТАКСИ'); return; }
        if (bankDebt > 0) { showToast('СНАЧАЛА ЗАКРОЙТЕ ТЕКУЩИЙ ДОЛГ В БАНКЕ'); return; }
        const car = CARS_DB.find(c => c.id === carId && !c.kcOnly);
        if (!car || car.owned) return;
        const downPayment = Math.round(car.price * 0.30);
        if (money < downPayment) { showToast(`НУЖЕН ПЕРВЫЙ ВЗНОС 30% (${downPayment.toLocaleString('ru-RU')} ₽)`); return; }
        money -= downPayment;
        bankDebt += Math.round((car.price - downPayment) * 1.18);
        car.owned = true; rentedCarId = null; activeCarId = car.id;
        showcaseIdx = CARS_DB.findIndex(c => c.id === car.id);
        applyBrandBodyKit(car);
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`${car.name} ОФОРМЛЕН В АВТОКРЕДИТ!`, true);
        renderBankApp(); updatePhoneHomeWidget();
    };

    window.repayBankDebt = function(amount) {
        if (bankDebt <= 0) return;
        const pay = Math.min(bankDebt, Math.min(money, amount));
        if (pay <= 0) { showToast('НЕДОСТАТОЧНО СРЕДСТВ НА БАЛАНСЕ'); return; }
        money -= pay; bankDebt -= pay;
        syncAllWalletUI(); saveGameProgress();
        showToast(`ПОГАШЕНО ${pay.toLocaleString('ru-RU')} ₽ · ОСТАТОК ДОЛГА: ${bankDebt.toLocaleString('ru-RU')} ₽`, true);
        renderBankApp(); updatePhoneHomeWidget();
    };

    function renderBankApp() {
        const box = document.getElementById('bank-sec-body');
        if (!box) return;
        const lockedCars = CARS_DB.filter(c => !c.owned && !c.kcOnly);
        box.innerHTML = `
            <div class="job-item" style="border-color:#10b981;">
                <div style="font-size:11px; color:#94a3b8;">ТЕКУЩИЙ БАЛАНС · ПОЕЗДОК: ${completedTrips}</div>
                <div style="font-size:20px; font-weight:900; color:#4ade80;">${money.toLocaleString('ru-RU')} ₽</div>
                <div style="font-size:12px; color:${bankDebt > 0 ? '#f87171' : '#94a3b8'}; margin-top:4px; font-weight:800;">Задолженность: ${bankDebt.toLocaleString('ru-RU')} ₽</div>
                ${bankDebt > 0 ? `<button class="bank-btn" onclick="repayBankDebt(50000)">Погасить 50 000 ₽</button>` : ''}
            </div>
            <div class="job-item">
                <div style="font-weight:900; font-size:13px; color:#10b981;">ПОТРЕБИТЕЛЬСКИЙ КРЕДИТ ПОД 25%</div>
                <div style="display:flex; gap:6px;">
                    <button class="bank-btn" onclick="takeBankLoan(100000)">+100 000 ₽</button>
                    <button class="bank-btn" onclick="takeBankLoan(500000)">+500 000 ₽</button>
                </div>
            </div>
            ${lockedCars.map(c => `
                <div class="job-item">
                    <strong>${c.name}</strong> <span style="color:#facc15; font-size:11px;">[${c.tariff}]</span>
                    <div style="font-size:11px; color:#94a3b8;">Цена: ${c.price.toLocaleString('ru-RU')} ₽ · Взнос 30%: ${Math.round(c.price * 0.3).toLocaleString('ru-RU')} ₽</div>
                    <button class="bank-btn" onclick="buyCarInstallment('${c.id}')">Оформить автокредит</button>
                </div>
            `).join('')}
        `;
    }
// --- END GAME PART 2 ---
    // --- 8. BATTLE PASS, МАГАЗИН ЗА МОНЕТЫ KC, КАРШЕРИНГ, НЕДВИЖИМОСТЬ И АВТОСАЛОН ---
    window.buyBattlePassPremium = function() {
        if (bpPremium) return;
        const costCoins = 250;
        if (coins < costCoins) { showToast(`НУЖНО ${costCoins} KC ДЛЯ PREMIUM PASS`); return; }
        coins -= costCoins; bpPremium = true;
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast('PREMIUM BATTLE PASS АКТИВИРОВАН!', true);
        renderBattlePass();
    };

    window.buyKcExclusive = function(itemId) {
        if (kcShopOwned.includes(itemId)) return;
        const item = KC_SHOP_DB.find(x => x.id === itemId);
        if (!item) return;
        if (coins < item.cost) { showToast(`НЕДОСТАТОЧНО МОНЕТ (НУЖНО ${item.cost} KC)`); return; }
        coins -= item.cost;
        kcShopOwned.push(itemId);
        if (itemId === 'jesko') {
            const jCar = CARS_DB.find(c => c.id === 'jesko');
            if (jCar) { jCar.owned = true; rentedCarId = null; activeCarId = 'jesko'; }
        }
        const curCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
        applyBrandBodyKit(curCar);
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`КУПЛЕНО ЗА МОНЕТЫ: ${item.name}!`, true);
        renderBattlePass();
    };

    window.claimBpReward = function(lvlNum, isPrem) {
        const lvl = Number(lvlNum);
        const lvlInfo = getPlayerLevelInfo();
        if (lvlInfo.lvl < lvl) { showToast(`НАБЕРИТЕ БОЛЬШЕ ОПЫТА В ПОЕЗДКАХ ДЛЯ ЭТОГО ЭТАПА`); return; }
        if (isPrem && !bpPremium) { showToast('ТРЕБУЕТСЯ PREMIUM BATTLE PASS'); return; }
        const list = isPrem ? bpClaimedPrem : bpClaimedFree;
        if (list.includes(lvl)) { showToast('ЭТА НАГРАДА УЖЕ ПОЛУЧЕНА'); return; }

        const item = BATTLEPASS_DB.find(b => b.lvl === lvl);
        if (!item) return;
        const rType = isPrem ? item.premType : item.freeType;
        const rVal = isPrem ? item.premVal : item.freeVal;

        if (rType === 'money') money += Number(rVal);
        else if (rType === 'coins') coins += Number(rVal);
        else if (rType === 'tune') {
            const tune = getCarTuning(activeCarId);
            tune[rVal] = true;
            const curCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
            applyBrandBodyKit(curCar);
        } else if (rType === 'car') {
            const car = CARS_DB.find(c => c.id === rVal);
            if (car) { car.owned = true; rentedCarId = null; activeCarId = car.id; applyBrandBodyKit(car); }
        }

        list.push(lvl);
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`НАГРАДА ПОЛУЧЕНА: ${isPrem ? item.premLabel : item.freeLabel}!`, true);
        renderBattlePass();
    };

    function renderBattlePass() {
        const box = document.getElementById('msec-battlepass');
        if (!box) return;
        const lvlInfo = getPlayerLevelInfo();
        box.innerHTML = `
            <div class="job-item" style="border-color:#c084fc; background:linear-gradient(135deg,rgba(88,28,135,0.45),rgba(30,27,75,0.65));">
                <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                    <div>
                        <div style="font-size:12px; color:#e879f9; font-weight:900;">ЭКСКЛЮЗИВНЫЙ МАГАЗИН ЗА МОНЕТЫ KC</div>
                        <div style="font-size:11px; color:#cbd5e1;">Ваши монеты: <strong style="color:#c084fc;">${coins} KC</strong></div>
                    </div>
                </div>
                ${KC_SHOP_DB.map(ex => {
                    const has = kcShopOwned.includes(ex.id);
                    return `
                        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; background:rgba(15,23,42,0.75); padding:8px; border-radius:8px; margin-bottom:6px; border:1px solid ${has ? '#22c55e' : 'rgba(255,255,255,0.12)'};">
                            <div>
                                <strong style="font-size:12px; color:#facc15;">${ex.name}</strong>
                                <div style="font-size:10px; color:#94a3b8;">${ex.desc}</div>
                            </div>
                            <button type="button" class="fmap-btn" style="background:${has ? '#166534' : '#9333ea'}; border:none; white-space:nowrap;" onclick="buyKcExclusive('${ex.id}')">
                                ${has ? 'КУПЛЕНО ✓' : ex.cost + ' KC'}
                            </button>
                        </div>
                    `;
                }).join('')}
            </div>

            <div class="job-item" style="border-color:#a855f7;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <div style="font-size:11px; color:#c084fc; font-weight:900;">СЕЗОН 1 · ЭТАП ${lvlInfo.lvl} / 15</div>
                        <div style="font-size:11px; color:#e2e8f0; margin-top:2px;">Прогресс этапа: ${lvlInfo.curLvlXp} / ${lvlInfo.xpPerLvl} XP</div>
                    </div>
                    ${bpPremium
                        ? '<span style="background:#facc15; color:#090d16; padding:5px 10px; border-radius:8px; font-weight:900; font-size:11px;">PREMIUM ★</span>'
                        : '<button class="job-btn" style="width:auto; margin:0; padding:8px 12px;" onclick="buyBattlePassPremium()">Premium (250 KC)</button>'}
                </div>
            </div>
            ${BATTLEPASS_DB.map(b => {
                const unlocked = lvlInfo.lvl >= b.lvl;
                const freeGot = bpClaimedFree.includes(b.lvl);
                const premGot = bpClaimedPrem.includes(b.lvl);
                return `
                    <div class="job-item" style="opacity:${unlocked ? '1' : '0.68'};">
                        <div style="font-size:11px; font-weight:900; color:#facc15; margin-bottom:6px;">ЭТАП ${b.lvl}</div>
                        <div style="display:flex; gap:8px;">
                            <div style="flex:1; background:rgba(15,23,42,0.75); padding:8px; border-radius:8px; border:1px solid rgba(255,255,255,0.12);">
                                <div style="font-size:9px; color:#94a3b8;">БЕСПЛАТНО</div>
                                <div style="font-weight:900; font-size:12px; margin:2px 0;">${b.freeLabel}</div>
                                <button type="button" class="fmap-btn" style="width:100%; margin-top:4px; background:${freeGot ? '#334155' : (unlocked ? '#22c55e' : '#1e293b')};" onclick="claimBpReward(${b.lvl}, false)">
                                    ${freeGot ? 'ПОЛУЧЕНО ✓' : (unlocked ? 'ЗАБРАТЬ' : 'ЗАКРЫТО')}
                                </button>
                            </div>
                            <div style="flex:1; background:rgba(88,28,135,0.38); padding:8px; border-radius:8px; border:1px solid rgba(168,85,247,0.45);">
                                <div style="font-size:9px; color:#e879f9;">PREMIUM ★</div>
                                <div style="font-weight:900; font-size:12px; margin:2px 0;">${b.premLabel}</div>
                                <button type="button" class="fmap-btn" style="width:100%; margin-top:4px; background:${premGot ? '#334155' : (unlocked && bpPremium ? '#facc15' : '#1e293b')}; color:${unlocked && bpPremium && !premGot ? '#090d16' : '#fff'};" onclick="claimBpReward(${b.lvl}, true)">
                                    ${premGot ? 'ПОЛУЧЕНО ✓' : (unlocked && bpPremium ? 'ЗАБРАТЬ' : 'PREMIUM')}
                                </button>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        `;
    }

    // КАРШЕРИНГ «KIKLAUD DRIVE» (ОТКРЫВАЕТСЯ ТОЛЬКО ПРИ ЗАЕЗДЕ В ЗДАНИЕ КАРШЕРИНГА)
    window.rentCarsharingCar = function(carId) {
        const car = CARS_DB.find(c => c.id === carId && c.rentPerMin > 0);
        if (!car) return;
        if (money < car.rentPerMin) { showToast(`НУЖНО МИНИМУМ ${car.rentPerMin} ₽ НА БАЛАНСЕ ДЛЯ АРЕНДЫ`); return; }
        money -= car.rentPerMin;
        rentedCarId = car.id;
        activeCarId = car.id;
        rentTimerSec = 60;
        fuel = 100;
        applyBrandBodyKit(car);
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`АРЕНДОВАНО: ${car.name} (-${car.rentPerMin} ₽/МИН · ПОЛНЫЙ БАК)`, true);
        renderCarsharingModal();
    };

    window.stopCarsharingRent = function() {
        if (!rentedCarId) return;
        rentedCarId = null;
        const ownedFirst = CARS_DB.find(c => c.owned) || CARS_DB[0];
        activeCarId = ownedFirst.id;
        applyBrandBodyKit(ownedFirst);
        syncAllWalletUI(); saveGameProgress();
        showToast('АРЕНДА КАРШЕРИНГА ЗАВЕРШЕНА · ВОЗВРАТ НА ЛИЧНОЕ АВТО');
        renderCarsharingModal();
    };

    function renderCarsharingModal() {
        const box = document.getElementById('msec-carsharing');
        if (!box) return;
        const rentList = CARS_DB.filter(c => c.rentPerMin > 0 && !c.owned && !c.kcOnly);
        box.innerHTML = `
            <div class="job-item" style="border-color:#f43f5e;">
                <div style="font-size:12px; font-weight:900; color:#fb7185;">КАРШЕРИНГ И АРЕНДА ПОД ТАКСИ «KIKLAUD DRIVE»</div>
                <div style="font-size:11px; color:#cbd5e1; margin-top:3px;">
                    Арендуйте современный автомобиль с полным баком для работы в высоких тарифах. Оплата списывается каждую минуту поездки.
                </div>
                ${rentedCarId ? `<button type="button" class="game-action-btn" style="width:100%; margin-top:8px;" onclick="stopCarsharingRent()">Завершить текущую аренду</button>` : ''}
            </div>
            ${rentList.map(c => {
                const isCur = rentedCarId === c.id;
                return `
                    <div class="opt-card ${isCur ? 'selected' : ''}" onclick="rentCarsharingCar('${c.id}')">
                        <div>
                            <strong>${c.name}</strong> <span style="font-size:11px; color:#38bdf8;">[${c.tariff}]</span>
                            <div style="font-size:11px; color:#94a3b8;">Макс. скорость: ${Math.round(c.maxSpd * 3.6)} км/ч · Полный бак включён</div>
                        </div>
                        <div style="font-weight:900; color:${isCur ? '#4ade80' : '#fb7185'}; white-space:nowrap;">
                            ${isCur ? 'АРЕНДОВАНО' : c.rentPerMin + ' ₽/мин'}
                        </div>
                    </div>
                `;
            }).join('')}
        `;
    }

    window.buyEstateItem = function(id) {
        if (ownedEstateIds.includes(id)) return;
        const item = ESTATE_DB.find(e => e.id === id);
        if (!item) return;
        if (money < item.price) { showToast(`НЕДОСТАТОЧНО СРЕДСТВ (НУЖНО ${item.price.toLocaleString('ru-RU')} ₽)`); return; }
        money -= item.price; ownedEstateIds.push(item.id); playerXP += 120;
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`ПРИОБРЕТЕНО: ${item.name}!`, true);
        renderEstateModal();
    };

    window.collectPassiveIncome = function() {
        if (pendingPassiveIncome <= 0) { showToast('ПРИБЫЛЬ ЕЩЁ НАКАПЛИВАЕТСЯ'); return; }
        const got = pendingPassiveIncome;
        money += got; pendingPassiveIncome = 0;
        syncAllWalletUI(); saveGameProgress(); playCashSound();
        showToast(`СОБРАНА ПРИБЫЛЬ С БИЗНЕСОВ: +${got.toLocaleString('ru-RU')} ₽`, true);
        renderEstateModal();
    };

    function renderEstateModal() {
        const box = document.getElementById('msec-estate');
        if (!box) return;
        let totalHourly = 0;
        ownedEstateIds.forEach(oid => { const it = ESTATE_DB.find(e => e.id === oid); if (it) totalHourly += it.income; });
        box.innerHTML = `
            <div class="job-item" style="border-color:#22c55e;">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                    <div>
                        <div style="font-size:11px; color:#94a3b8;">ОБЪЕКТОВ В СОБСТВЕННОСТИ: ${ownedEstateIds.length}</div>
                        <div style="font-size:13px; font-weight:900; color:#4ade80;">Доход: +${totalHourly.toLocaleString('ru-RU')} ₽ / мин · Накоплено: ${pendingPassiveIncome.toLocaleString('ru-RU')} ₽</div>
                    </div>
                    <button type="button" class="bank-btn" style="width:auto; margin:0; padding:8px 12px;" onclick="collectPassiveIncome()">Собрать прибыль</button>
                </div>
            </div>
            ${ESTATE_DB.map(e => {
                const owned = ownedEstateIds.includes(e.id);
                return `
                    <div class="job-item" style="border-color:${owned ? '#22c55e' : 'rgba(255,255,255,0.12)'};">
                        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                            <div>
                                <span style="font-size:10px; font-weight:900; color:${e.type === 'Бизнес' ? '#facc15' : '#38bdf8'};">[${e.type.toUpperCase()}]</span>
                                <strong>${e.name}</strong>
                                <div style="font-size:11px; color:#94a3b8;">${e.desc} · Доход: +${e.income.toLocaleString('ru-RU')} ₽/мин</div>
                            </div>
                            <div style="font-weight:900; color:${owned ? '#4ade80' : '#f59e0b'}; white-space:nowrap;">
                                ${owned ? 'В СОБСТВЕННОСТИ' : e.price.toLocaleString('ru-RU') + ' ₽'}
                            </div>
                        </div>
                        <div style="display:flex; gap:6px; margin-top:8px;">
                            <button type="button" class="fmap-btn sto" style="flex:1;" onclick="routeToEstate('${e.id}')">📍 Показать у дома</button>
                            ${owned ? '' : `<button type="button" class="bank-btn" style="flex:1; margin:0;" onclick="buyEstateItem('${e.id}')">Купить за ${e.price.toLocaleString('ru-RU')} ₽</button>`}
                        </div>
                    </div>
                `;
            }).join('')}
        `;
    }

    function syncAllWalletUI() {
        document.getElementById('hud-money').textContent = money.toLocaleString('ru-RU') + ' ₽';
        document.getElementById('title-money').textContent = money.toLocaleString('ru-RU') + ' ₽';
        document.getElementById('title-coins').textContent = coins + ' KC';
        document.getElementById('title-driver-name').textContent = driverName;
        document.getElementById('title-rating').textContent = '★ ' + driverRating.toFixed(2);
        document.getElementById('title-assets').textContent = 'Имущество: ' + ownedEstateIds.length;
    }

    window.switchProTab = function(tab) {
        document.querySelectorAll('.pro-tab').forEach(b => b.classList.remove('active'));
        document.getElementById('ptab-' + tab).classList.add('active');
        document.getElementById('pro-sec-orders').style.display = tab === 'orders' ? 'block' : 'none';
        document.getElementById('pro-sec-reviews').style.display = tab === 'reviews' ? 'block' : 'none';
        document.getElementById('pro-sec-profile').style.display = tab === 'profile' ? 'block' : 'none';
        renderProApp();
    };

    function renderProApp() {
        const ratingStr = driverRating.toFixed(2);
        document.getElementById('pro-rating-header').textContent = `★ ${ratingStr}`;
        document.getElementById('pro-debt-hint').textContent = bankDebt > 0 ? `Долг банку: ${bankDebt.toLocaleString('ru-RU')} ₽` : 'Долг банку: 0 ₽';
        document.getElementById('reviews-count').textContent = driverReviews.length;
        document.getElementById('orders-badge').textContent = incomingOffer ? '!' : (isOnDuty ? '●' : '0');

        const ordersBox = document.getElementById('pro-sec-orders');
        if (activeOrder) {
            ordersBox.innerHTML = `
                <div class="job-item" style="border-color:#facc15;">
                    <div style="font-size:11px; color:#facc15; font-weight:900;">${activeOrder.tariff.toUpperCase()} · ВЫПОЛНЕНИЕ ЗАКАЗА</div>
                    <div style="font-weight:900; font-size:15px; margin:4px 0;">${activeOrder.client}</div>
                    <div style="font-size:11px; color:#cbd5e1;">Подача к тротуару: ${activeOrder.pickup.area}</div>
                    <div style="font-size:11px; color:#facc15;">Куда: ${activeOrder.dropoff.area} (${activeOrder.dist} м)</div>
                    <div style="font-weight:900; color:#4ade80; font-size:15px; margin-top:6px;">${activeOrder.reward.toLocaleString('ru-RU')} ₽</div>
                    <button type="button" class="job-btn" style="background:#ef4444; color:#fff;" onclick="cancelOrder()">Отменить заказ</button>
                </div>`;
        } else if (incomingOffer) {
            const secLeft = Math.max(1, Math.ceil(incomingOfferTimer));
            ordersBox.innerHTML = `
                <div class="job-item" style="border-color:#22c55e; background:rgba(22, 163, 74, 0.22);">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <span style="font-size:11px; color:#4ade80; font-weight:900;">НОВЫЙ ЗАКАЗ · ${incomingOffer.tariff.toUpperCase()}</span>
                        <span style="background:#ef4444; color:#fff; padding:2px 7px; border-radius:6px; font-size:11px; font-weight:900;">${secLeft} СЕК</span>
                    </div>
                    <div style="font-weight:900; font-size:15px; margin:4px 0;">${incomingOffer.client} · Подача ${incomingOffer.pickupDist} м</div>
                    <div style="font-size:11px; color:#cbd5e1;">Откуда (тротуар): ${incomingOffer.pickup.area}</div>
                    <div style="font-size:11px; color:#facc15;">Куда: ${incomingOffer.dropoff.area} (${incomingOffer.dist} м)</div>
                    <div style="font-weight:900; color:#4ade80; font-size:16px; margin-top:6px;">+${incomingOffer.reward.toLocaleString('ru-RU')} ₽</div>
                    <div style="display:flex; gap:6px; margin-top:8px;">
                        <button type="button" class="job-btn" style="flex:2; margin:0; background:#22c55e;" onclick="acceptIncomingOffer()">ПРИНЯТЬ ЗАКАЗ</button>
                        <button type="button" class="job-btn" style="flex:1; margin:0; background:#334155; color:#fff;" onclick="declineIncomingOffer()">Пропустить</button>
                    </div>
                </div>`;
        } else {
            ordersBox.innerHTML = `
                <div class="job-item" style="text-align:center; padding:16px 10px;">
                    <div style="font-size:13px; font-weight:900; color:${isOnDuty ? '#4ade80' : '#facc15'}; margin-bottom:6px;">
                        ${isOnDuty ? '● ВЫ НА ЛИНИИ · ИЩЕМ ПАССАЖИРА...' : 'ВЫ НЕ НА ЛИНИИ'}
                    </div>
                    <div style="font-size:11px; color:#94a3b8; margin-bottom:12px;">
                        ${isOnDuty ? 'Заказ поступит автоматически через пару секунд' : 'Нажмите кнопку ниже, чтобы выйти на линию и получать заказы'}
                    </div>
                    <button type="button" class="job-btn" style="background:${isOnDuty ? '#ef4444' : '#facc15'}; color:${isOnDuty ? '#fff' : '#090d16'};" onclick="toggleDutyLine()">
                        ${isOnDuty ? 'УЙТИ С ЛИНИИ' : 'ВЫЙТИ НА ЛИНИЮ ▶'}
                    </button>
                </div>`;
        }

        const revBox = document.getElementById('pro-sec-reviews');
        revBox.innerHTML = driverReviews.map(r => `
            <div class="review-card">
                <div style="display:flex; justify-content:space-between; margin-bottom:4px;">
                    <strong>${r.author}</strong>
                    <span style="color:#facc15; font-weight:900;">${'★'.repeat(r.stars)}</span>
                </div>
                <div style="color:#e2e8f0; font-size:12px; line-height:1.35;">${r.text}</div>
                <div style="margin-top:5px;"><span style="background:rgba(250,204,21,0.16); color:#facc15; font-size:10px; padding:2px 7px; border-radius:6px; font-weight:800;">${r.tag}</span></div>
            </div>
        `).join('');

        const curCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
        document.getElementById('pro-sec-profile').innerHTML = `
            <div class="job-item">
                <div style="font-size:11px; color:#94a3b8;">ВОДИТЕЛЬ КИКЛАУД ПРО</div>
                <div style="font-size:16px; font-weight:900; margin:2px 0;">${driverName}</div>
                <div style="font-size:12px; color:#facc15; font-weight:800;">Рейтинг: ★ ${ratingStr} · Поездок: ${completedTrips}</div>
            </div>
            <div class="job-item">
                <div style="font-size:11px; color:#94a3b8;">АВТОМОБИЛЬ НА ЛИНИИ</div>
                <div style="font-size:14px; font-weight:800;">${curCar.name} ${rentedCarId ? '(КАРШЕРИНГ)' : ''}</div>
                <div style="font-size:11px; color:#38bdf8;">Тариф: ${curCar.tariff}</div>
            </div>
        `;
    }

    function addPassengerReview(clientName, finesCount) {
        const goodTexts = [
            { text: 'Идеальная поездка, подъехали прямо к тротуару!', tag: 'Точная подача' },
            { text: 'Очень плавная подвеска и аккуратное вождение без рывков.', tag: 'Плавное вождение' },
            { text: 'Отличный водитель и ухоженная машина, заслуженные 5 звёзд!', tag: 'Чистый салон' },
            { text: 'Быстро доехали по шоссе до Новограда, супер!', tag: 'Быстрая подача' }
        ];
        const badTexts = [
            { text: 'Водитель нарушил ПДД по дороге, было некомфортно.', tag: 'Нарушение ПДД' },
            { text: 'Поездка прошла с замечаниями по стилю вождения.', tag: 'Стиль вождения' }
        ];
        const stars = finesCount === 0 ? 5 : (finesCount === 1 ? 4 : 3);
        const pool = finesCount === 0 ? goodTexts : badTexts;
        const pick = pool[Math.floor(Math.random() * pool.length)];

        driverReviews.unshift({ author: clientName, stars, text: pick.text, tag: pick.tag });
        if (driverReviews.length > 20) driverReviews.pop();
        driverRating = Math.max(3.5, Math.min(5.0, (driverRating * 9 + stars) / 10));
        completedTrips++;
        saveGameProgress();
    }

    window.buyOrToggleTuning = function(type) {
        if (rentedCarId) { showToast('НЕЛЬЗЯ ТЮНИНГОВАТЬ АРЕНДОВАННОЕ АВТО КАРШЕРИНГА'); return; }
        const tune = getCarTuning(activeCarId);
        if (type === 'engine') {
            if (tune.engineStage >= 2) return;
            const cost = tune.engineStage === 0 ? 45000 : 120000;
            if (money < cost) { showToast(`НУЖНО ${cost.toLocaleString('ru-RU')} ₽ ДЛЯ ЧИП-ТЮНИНГА`); return; }
            money -= cost; tune.engineStage++;
            showToast(`УСТАНОВЛЕН STAGE ${tune.engineStage}!`, true);
        } else if (type === 'susp') {
            if (tune.sportSusp) return;
            if (money < 38000) { showToast('НУЖНО 38 000 ₽ ДЛЯ СПОРТ-ПОДВЕСКИ'); return; }
            money -= 38000; tune.sportSusp = true;
            showToast('УСТАНОВЛЕНА ПНЕВМО-ПОДВЕСКА!', true);
        } else if (type === 'spoiler') {
            if (tune.spoiler) return;
            if (money < 22000) { showToast('НУЖНО 22 000 ₽ ДЛЯ СПОЙЛЕРА'); return; }
            money -= 22000; tune.spoiler = true;
            showToast('УСТАНОВЛЕН КАРБОНОВЫЙ СПОЙЛЕР!', true);
        } else if (type === 'tint') {
            if (tune.tint) return;
            if (money < 12000) { showToast('НУЖНО 12 000 ₽ ДЛЯ ТОНИРОВКИ'); return; }
            money -= 12000; tune.tint = true;
            showToast('УСТАНОВЛЕНА ТОНИРОВКА СТЁКОЛ!', true);
        } else if (type === 'neon') {
            if (tune.neon) return;
            if (money < 28000) { showToast('НУЖНО 28 000 ₽ ДЛЯ НЕОНА'); return; }
            money -= 28000; tune.neon = true;
            showToast('УСТАНОВЛЕН НЕОН ДНИЩА!', true);
        }
        const curCar = CARS_DB.find(c => c.id === activeCarId) || CARS_DB[0];
        applyBrandBodyKit(curCar);
        syncAllWalletUI(); saveGameProgress(); playCashSound(); renderTuning();
    };

    function renderTuning() {
        const tune = getCarTuning(activeCarId);
        const engCost = tune.engineStage === 0 ? '45 000 ₽' : (tune.engineStage === 1 ? '120 000 ₽' : 'МАКС. (STAGE 2)');
        document.getElementById('tuning-list').innerHTML = `
            <div class="opt-card ${tune.engineStage > 0 ? 'selected' : ''}" onclick="buyOrToggleTuning('engine')">
                <div><strong>Чип-тюнинг двигателя (Stage ${tune.engineStage}/2)</strong><div style="font-size:11px; color:#94a3b8;">+15% к ускорению и максимальной скорости</div></div>
                <div style="font-weight:800; color:#4ade80;">${engCost}</div>
            </div>
            <div class="opt-card ${tune.sportSusp ? 'selected' : ''}" onclick="buyOrToggleTuning('susp')">
                <div><strong>Спортивная подвеска</strong><div style="font-size:11px; color:#94a3b8;">Уменьшает крен кузова и улучшает управляемость</div></div>
                <div style="font-weight:800; color:#4ade80;">${tune.sportSusp ? 'УСТАНОВЛЕНО' : '38 000 ₽'}</div>
            </div>
            <div class="opt-card ${tune.spoiler ? 'selected' : ''}" onclick="buyOrToggleTuning('spoiler')">
                <div><strong>Аэродинамический спойлер</strong><div style="font-size:11px; color:#94a3b8;">Спортивный спойлер на багажник</div></div>
                <div style="font-weight:800; color:#4ade80;">${tune.spoiler ? 'УСТАНОВЛЕНО' : '22 000 ₽'}</div>
            </div>
            <div class="opt-card ${tune.tint ? 'selected' : ''}" onclick="buyOrToggleTuning('tint')">
                <div><strong>Тонировка стёкол (95%)</strong><div style="font-size:11px; color:#94a3b8;">Тёмная тонировка салона</div></div>
                <div style="font-weight:800; color:#4ade80;">${tune.tint ? 'УСТАНОВЛЕНО' : '12 000 ₽'}</div>
            </div>
            <div class="opt-card ${tune.neon ? 'selected' : ''}" onclick="buyOrToggleTuning('neon')">
                <div><strong>Неоновая подсветка днища</strong><div style="font-size:11px; color:#94a3b8;">Яркий голубой неон под кузовом</div></div>
                <div style="font-weight:800; color:#4ade80;">${tune.neon ? 'УСТАНОВЛЕНО' : '28 000 ₽'}</div>
            </div>
        `;
    }

    let showcaseIdx = Math.max(0, CARS_DB.findIndex(c => c.id === activeCarId));
    window.updateShowcaseUI = function() {
        const c = CARS_DB[showcaseIdx];
        document.getElementById('driver-name-input').value = driverName;
        document.getElementById('hud-fuel').textContent = Math.ceil(fuel) + '%';
        document.getElementById('showcase-car-name').textContent = c.name;
        const statusTxt = c.owned ? (c.id === activeCarId ? 'ВЫБРАНО' : 'В ГАРАЖЕ') : (c.kcOnly ? 'ТОЛЬКО ЗА KC' : (c.price.toLocaleString('ru-RU') + ' ₽'));
        document.getElementById('showcase-car-meta').textContent = `${c.tariff.toUpperCase()} · ${Math.round(c.maxSpd * 3.6)} КМ/Ч · ${statusTxt}`;
        syncAllWalletUI();
        applyBrandBodyKit(c);
        if (c.owned) { rentedCarId = null; activeCarId = c.id; saveGameProgress(); renderProApp(); }
    };

    window.cycleShowcaseCar = function(dir) { showcaseIdx = (showcaseIdx + dir + CARS_DB.length) % CARS_DB.length; window.updateShowcaseUI(); };
    window.updateShowcaseUI();
    window.toggleFpsCounter(showFps);

    window.togglePhone = function() {
        isPhoneOpen = !isPhoneOpen;
        document.getElementById('driver-phone').classList.toggle('open', isPhoneOpen);
        if (isPhoneOpen) {
            if (incomingOffer) window.openPhoneApp('pro');
            else window.goPhoneHome();
        }
    };

    window.cancelOrder = function() {
        activeOrder = null; missionStage = 'none'; targetMarker.visible = false; passengerGroup.visible = false;
        dynamicRoutePoints = []; document.getElementById('navi-turn-pill').style.display = 'none';
        setNavBanner(isOnDuty ? 'КИКЛАУД ПРО: ПОИСК ЗАКАЗОВ НА ЛИНИИ...' : '');
        saveGameProgress(); renderProApp();
    };

    // ОТКРЫТИЕ МЕНЮ ИЛИ ИНТЕРФЕЙСА КОНКРЕТНОГО ЗДАНИЯ НА КАРТЕ
    window.openGameModal = function(tab) {
        document.getElementById('main-modal').classList.add('open');
        const isBuildingUI = (tab === 'carsharing' || tab === 'estate' || tab === 'garage' || tab === 'tuning');
        document.getElementById('main-menu-tabs').style.display = isBuildingUI ? 'none' : 'flex';
        const titles = {
            carsharing: 'КАРШЕРИНГ «KIKLAUD DRIVE»',
            estate: 'АГЕНТСТВО «KIKLAUD ESTATE»',
            garage: 'АВТОСАЛОН «KIKLAUD MOTORS»',
            tuning: 'СТО ТЮНИНГ-АТЕЛЬЕ'
        };
        document.getElementById('modal-main-title').textContent = titles[tab] || 'KIKLAUD RP';
        switchModalTab(tab || 'modes');
    };
    window.closeGameModal = function() { document.getElementById('main-modal').classList.remove('open'); };
    window.switchModalTab = function(tab) {
        document.querySelectorAll('.m-sec').forEach(el => el.style.display = 'none');
        document.getElementById('msec-' + tab).style.display = 'block';
        document.querySelectorAll('.t-btn').forEach(b => b.classList.remove('active'));
        const tabBtn = document.getElementById('mtab-' + tab);
        if (tabBtn) tabBtn.classList.add('active');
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
        if (keepSavedRoute && (activeOrder || savedWaypoint)) {
            if (activeOrder) {
                targetMarker.visible = true;
                markerMat.color.setHex(missionStage === 'dropoff' ? 0xfacc15 : 0x22c55e);
                const pt = missionStage === 'dropoff' ? activeOrder.dropoff : activeOrder.pickup;
                targetMarker.position.set(pt.curbX, 0.08, pt.curbZ);
                recalculateProRoute(carGroup.position.x, carGroup.position.z, pt.curbX, pt.curbZ);
            } else if (savedWaypoint) {
                setCustomWaypoint(savedWaypoint.x, savedWaypoint.z, savedWaypoint.label);
            }
            closeGameModal(); return;
        }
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
        setNavBanner('ЧЕКПОИНТ ОТМЕЧЕН НА НАВИГАТОРЕ (+1 500 ₽ · +40 XP)');
    }

    function renderGarage() {
        const salonCars = CARS_DB.filter(c => !c.kcOnly);
        document.getElementById('cars-list').innerHTML = salonCars.map(c => `
            <div class="opt-card ${c.id === activeCarId && !rentedCarId ? 'selected' : ''}" onclick="selectOrBuyCar('${c.id}')">
                <div>
                    <strong>${c.name}</strong> <span style="font-size:11px; color:#38bdf8;">[${c.tariff}]</span>
                    <div style="font-size:11px; color:#94a3b8;">Макс. скорость: ${Math.round(c.maxSpd * 3.6)} км/ч</div>
                </div>
                <div style="font-weight:800; color:${c.owned ? '#4ade80' : '#f59e0b'}; white-space:nowrap;">
                    ${c.id === activeCarId && !rentedCarId ? 'ВЫБРАНО' : (c.owned ? 'В ГАРАЖЕ' : c.price.toLocaleString('ru-RU') + ' ₽')}
                </div>
            </div>
        `).join('');
    }

    window.selectOrBuyCar = function(id) {
        const car = CARS_DB.find(c => c.id === id);
        if (!car) return;
        if (!car.owned) {
            if (money < car.price) { showToast(`НЕДОСТАТОЧНО СРЕДСТВ (НУЖНО ${car.price.toLocaleString('ru-RU')} ₽)`); return; }
            money -= car.price; car.owned = true; syncAllWalletUI(); playCashSound();
        }
        rentedCarId = null;
        activeCarId = id; showcaseIdx = CARS_DB.findIndex(c => c.id === id);
        applyBrandBodyKit(car); saveGameProgress(); renderGarage(); renderProApp();
    };

    window.applyGraphicsPreset = function(preset) {
        currentGfxPreset = preset;
        document.querySelectorAll('#msec-settings .opt-card').forEach(b => b.classList.toggle('selected', b.dataset.preset === preset));
        const dpr = window.devicePixelRatio || 1;
        if (preset === 'ultra') { renderer.setPixelRatio(Math.min(dpr, 2)); renderer.shadowMap.enabled = true; camera.far = 2900; scene.fog.density = 0.00075; }
        else if (preset === 'high') { renderer.setPixelRatio(Math.min(dpr, 1.5)); renderer.shadowMap.enabled = true; camera.far = 2200; scene.fog.density = 0.00095; }
        else if (preset === 'medium') { renderer.setPixelRatio(1.0); renderer.shadowMap.enabled = false; camera.far = 1600; scene.fog.density = 0.0013; }
        else { renderer.setPixelRatio(0.75); renderer.shadowMap.enabled = false; camera.far = 1200; scene.fog.density = 0.0018; }
        camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); saveGameProgress();
    };
    applyGraphicsPreset(currentGfxPreset);

    let steerInputVal = 0;
    window.changeSteerType = function(t) {
        currentSteerType = t;
        document.getElementById('buttons-steer').style.display = t === 'buttons' ? 'flex' : 'none';
        document.getElementById('wheel-ctrl').style.display = t === 'wheel' ? 'block' : 'none';
        const sel = document.getElementById('steer-type-select');
        if (sel) sel.value = t;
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
        el.addEventListener('pointerup', () => set(false));
        el.addEventListener('pointerleave', () => set(false));
        el.addEventListener('pointercancel', () => set(false));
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
        exteriorBodyGroup.visible = (camMode !== 1);
    };

    const fullMapModal = document.getElementById('fullmap-modal');
    const fullMapCanvas = document.getElementById('fullmap-canvas');
    const fmCtx = fullMapCanvas.getContext('2d');

    window.openFullMap = function() {
        fullMapModal.classList.add('open');
        const rect = fullMapCanvas.parentElement.getBoundingClientRect();
        fullMapCanvas.width = Math.max(300, Math.floor(rect.width));
        fullMapCanvas.height = Math.max(300, Math.floor(rect.height));
        drawFullMapCanvas();
    };
    window.closeFullMap = function() { fullMapModal.classList.remove('open'); };

    function drawFullMapCanvas() {
        if (!fullMapModal.classList.contains('open')) return;
        const W = fullMapCanvas.width, H = fullMapCanvas.height, cx = W / 2, cy = H / 2;
        const scale = Math.min(W, H) / (HALF_CITY * 2.05);

        fmCtx.clearRect(0, 0, W, H);
        fmCtx.fillStyle = '#0f1622'; fmCtx.fillRect(0, 0, W, H);

        fmCtx.strokeStyle = '#293548'; fmCtx.lineWidth = Math.max(1.5, 10 * scale);
        for (let g = -GRID_RADIUS; g < GRID_RADIUS; g++) {
            const rPos = (g * BLOCK_SIZE + BLOCK_SIZE / 2) * scale;
            fmCtx.beginPath(); fmCtx.moveTo(cx + rPos, cy - HALF_CITY * scale); fmCtx.lineTo(cx + rPos, cy + HALF_CITY * scale); fmCtx.stroke();
            fmCtx.beginPath(); fmCtx.moveTo(cx - HALF_CITY * scale, cy + rPos); fmCtx.lineTo(cx + HALF_CITY * scale, cy + rPos); fmCtx.stroke();
        }

        fmCtx.strokeStyle = '#64748b'; fmCtx.lineWidth = Math.max(3, 16 * scale);
        fmCtx.beginPath(); fmCtx.moveTo(cx - HALF_CITY * scale, cy + HIGHWAY_Z * scale); fmCtx.lineTo(cx + HALF_CITY * scale, cy + HIGHWAY_Z * scale); fmCtx.stroke();

        fmCtx.fillStyle = '#074366';
        fmCtx.fillRect(cx + (RIVER_X - RIVER_WIDTH / 2) * scale, cy - HALF_CITY * scale, RIVER_WIDTH * scale, HALF_CITY * 2 * scale);

        if (buildingFootprints) {
            for (let b = 0; b < buildingFootprints.length; b++) {
                const fp = buildingFootprints[b];
                fmCtx.fillStyle = fp.isPark ? '#166534' : '#334155';
                fmCtx.fillRect(cx + (fp.x - fp.w / 2) * scale, cy + (fp.z - fp.d / 2) * scale, fp.w * scale, fp.d * scale);
            }
        }

        fmCtx.fillStyle = 'rgba(248, 250, 252, 0.9)';
        fmCtx.font = '900 9px Arial';
        fmCtx.textAlign = 'center';
        const districtLabels = [
            { name: 'KIKLAUD CITY',      x: -40,  z: 10 },
            { name: 'EMERALD PARK',      x: -540, z: -780 },
            { name: 'NEON HILLS',        x: 120,  z: -780 },
            { name: 'SKYLINE RIDGE',     x: 280,  z: -320 },
            { name: 'VORTEX INDUSTRIAL', x: 260,  z: 480 },
            { name: 'SUNSET HEIGHTS',    x: -140, z: 860 },
            { name: 'OAKWOOD VILLAS',    x: -880, z: 680 },
            { name: 'CHROME VALLEY',     x: -880, z: 120 },
            { name: 'OLD BRICKYARD',     x: -880, z: -480 },
            { name: 'CRYSTAL BAY',       x: 340,  z: -60 },
            { name: 'NOVOGRAD CENTER',   x: 780,  z: 20 },
            { name: 'CYBER DOCKS',       x: 780,  z: 680 },
            { name: 'PINE CREEK',        x: 1060, z: -560 },
            { name: 'NORTH HORIZON',     x: 780,  z: -860 },
            { name: 'AMBER QUARTERS',    x: 1060, z: 420 }
        ];
        districtLabels.forEach(dl => {
            fmCtx.fillText(dl.name, cx + dl.x * scale, cy + dl.z * scale);
        });

        fmCtx.fillStyle = '#eab308';
        fmCtx.beginPath(); fmCtx.arc(cx + taxiBaseCenter.x * scale, cy + taxiBaseCenter.z * scale, 6.5, 0, Math.PI * 2); fmCtx.fill();
        fmCtx.fillStyle = '#f43f5e';
        fmCtx.beginPath(); fmCtx.arc(cx + carsharingCenter.x * scale, cy + carsharingCenter.z * scale, 6.5, 0, Math.PI * 2); fmCtx.fill();
        fmCtx.fillStyle = '#a855f7';
        fmCtx.beginPath(); fmCtx.arc(cx + salonCenter.x * scale, cy + salonCenter.z * scale, 6.5, 0, Math.PI * 2); fmCtx.fill();
        fmCtx.fillStyle = '#22c55e';
        fmCtx.beginPath(); fmCtx.arc(cx + estateCenter.x * scale, cy + estateCenter.z * scale, 6.5, 0, Math.PI * 2); fmCtx.fill();

        gasStations.forEach(gs => { const gx = cx + gs.x * scale, gz = cy + gs.z * scale; fmCtx.fillStyle = '#f97316'; fmCtx.beginPath(); fmCtx.arc(gx, gz, 5.0, 0, Math.PI * 2); fmCtx.fill(); });
        tuningStations.forEach(ts => { const tx = cx + ts.x * scale, tz = cy + ts.z * scale; fmCtx.fillStyle = '#0284c7'; fmCtx.beginPath(); fmCtx.arc(tx, tz, 5.0, 0, Math.PI * 2); fmCtx.fill(); });
        estateMarkers.forEach(em => { const ex = cx + em.x * scale, ez = cy + em.z * scale; fmCtx.fillStyle = '#facc15'; fmCtx.beginPath(); fmCtx.arc(ex, ez, 4.0, 0, Math.PI * 2); fmCtx.fill(); });

        if (targetMarker.visible && dynamicRoutePoints.length > 1) {
            const routeCol = missionStage === 'pickup' ? '#22c55e' : (missionStage === 'custom' ? '#f97316' : '#facc15');
            fmCtx.lineCap = 'round'; fmCtx.lineJoin = 'round';
            fmCtx.strokeStyle = '#ffffff'; fmCtx.lineWidth = 6;
            fmCtx.beginPath();
            dynamicRoutePoints.forEach((pt, idx) => { const rx = cx + pt.x * scale, rz = cy + pt.z * scale; if (idx === 0) fmCtx.moveTo(rx, rz); else fmCtx.lineTo(rx, rz); });
            fmCtx.stroke();

            fmCtx.strokeStyle = routeCol; fmCtx.lineWidth = 3.8;
            fmCtx.beginPath();
            dynamicRoutePoints.forEach((pt, idx) => { const rx = cx + pt.x * scale, rz = cy + pt.z * scale; if (idx === 0) fmCtx.moveTo(rx, rz); else fmCtx.lineTo(rx, rz); });
            fmCtx.stroke();
        }

        const px = cx + carGroup.position.x * scale, pz = cy + carGroup.position.z * scale;
        fmCtx.save(); fmCtx.translate(px, pz); fmCtx.rotate(-heading + Math.PI);
        fmCtx.fillStyle = '#38bdf8'; fmCtx.beginPath(); fmCtx.moveTo(0, -9); fmCtx.lineTo(6, 7); fmCtx.lineTo(0, 3); fmCtx.lineTo(-6, 7); fmCtx.closePath(); fmCtx.fill();
        fmCtx.restore();
    }

    fullMapCanvas.addEventListener('pointerdown', e => {
        const rect = fullMapCanvas.getBoundingClientRect();
        const W = fullMapCanvas.width, H = fullMapCanvas.height;
        const scale = Math.min(W, H) / (HALF_CITY * 2.05);
        const worldX = (e.clientX - rect.left - W / 2) / scale, worldZ = (e.clientY - rect.top - H / 2) / scale;
        const snapped = snapToNearestRoad(worldX, worldZ);
        setCustomWaypoint(snapped.x, snapped.z, 'Точка на карте');
        showToast('МАРШРУТ ПОСТРОЕН ПО ДОРОГАМ', true);
    });

    // --- 9. ГЛАВНЫЙ ЦИКЛ ---
    let speed = 0, heading = 0, steerAngle = 0, pitchAngle = 0;
    const mapCanvas = document.getElementById('minimap');
    const mctx = mapCanvas.getContext('2d');
    let lastTime = performance.now(), frames = 0, fpsAcc = 0, prevBlinkOn = false;
    let passiveTimer = 0, lastStoPopupTime = 0, lastEstatePopupTime = 0, lastSalonPopupTime = 0, lastCsPopupTime = 0;

    function issueFine(reason, now) {
        if (now - lastFineTime < 4500) return;
        lastFineTime = now; tripFines++;
        money = Math.max(0, money - 1500);
        syncAllWalletUI(); saveGameProgress();
        showToast(`ШТРАФ ПДД (${reason.toUpperCase()}): -1 500 ₽`);
    }

    function animateHumanStep(humanGroup, phaseVal, isMoving) {
        const ud = humanGroup.userData;
        if (!ud || !ud.leftLegPivot) return;
        if (!isMoving) { ud.leftLegPivot.rotation.x = 0; ud.rightLegPivot.rotation.x = 0; ud.leftArmPivot.rotation.x = 0; ud.rightArmPivot.rotation.x = 0; return; }
        const swing = Math.sin(phaseVal) * 0.55;
        ud.leftLegPivot.rotation.x = swing; ud.rightLegPivot.rotation.x = -swing;
        ud.leftArmPivot.rotation.x = -swing * 0.75; ud.rightArmPivot.rotation.x = swing * 0.75;
    }

    function animate(now) {
        requestAnimationFrame(animate);
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        // Автоматическая смена времени суток и игровых часов
        updateAutoTimeOfDay(dt);

        if (showFps) {
            frames++; fpsAcc += dt;
            if (fpsAcc >= 0.5) { document.getElementById('hud-fps').textContent = Math.round(frames / fpsAcc); frames = 0; fpsAcc = 0; }
        }

        const targetLift = isPhoneOpen ? 1 : 0;
        phoneLiftProgress += (targetLift - phoneLiftProgress) * Math.min(1, dt * 10);
        driverHandGroup.position.y = 0.72 + phoneLiftProgress * 0.42;
        driverHandGroup.position.z = 0.44 + phoneLiftProgress * 0.14;
        driverHandGroup.visible = phoneLiftProgress > 0.04;

        const blinkOn = Math.floor(now / 380) % 2 === 0;
        if (blinkerState !== 'none' && blinkOn !== prevBlinkOn) playRelayClick();
        prevBlinkOn = blinkOn;
        leftTurnMat.color.setHex((blinkOn && (blinkerState === 'left' || blinkerState === 'hazard')) ? 0xf59e0b : 0x451a03);
        rightTurnMat.color.setHex((blinkOn && (blinkerState === 'right' || blinkerState === 'hazard')) ? 0xf59e0b : 0x451a03);

        const cycleTime = (now / 1000) % 12;
        trafficLights.forEach((tl, idx) => {
            const localT = (cycleTime + (idx % 2) * 6) % 12;
            let state = 'green';
            if (localT < 5) state = 'green';
            else if (localT < 6.5) state = 'yellow';
            else if (localT < 11) state = 'red';
            else state = 'yellow';
            tl.state = state;
            tl.redMat.color.setHex(state === 'red' ? 0xef4444 : 0x450a0a);
            tl.yelMat.color.setHex(state === 'yellow' ? 0xfacc15 : 0x422006);
            tl.grnMat.color.setHex(state === 'green' ? 0x22c55e : 0x052e16);
        });

        const carLimit = Math.min(trafficCars.length, Math.ceil(trafficCount * 0.4));
        const pedLimit = Math.min(pedestrians.length, Math.max(0, trafficCount - carLimit));

        if (trafficCount > 0) {
            for (let i = 0; i < carLimit; i++) {
                const tc = trafficCars[i];
                let targetSpd = tc.baseSpd;
                if (tc.axis === 'z' && Math.abs(tc.mesh.position.x - RIVER_X) < RIVER_WIDTH / 2 + 2) tc.mesh.position.x = RIVER_X - BLOCK_SIZE / 2 - tc.dir * 3.6;
                const dxP = carGroup.position.x - tc.mesh.position.x, dzP = carGroup.position.z - tc.mesh.position.z;
                if (tc.axis === 'x' && Math.abs(dzP) < 3.4 && dxP * tc.dir > 0 && dxP * tc.dir < 17) targetSpd = 0;
                if (tc.axis === 'z' && Math.abs(dxP) < 3.4 && dzP * tc.dir > 0 && dzP * tc.dir < 17) targetSpd = 0;

                for (let w = 0; w < roadWorks.length; w++) {
                    const rw = roadWorks[w];
                    if (Math.hypot(rw.x - tc.mesh.position.x, rw.z - tc.mesh.position.z) < 12) {
                        tc.dir *= -1;
                        if (tc.axis === 'x') { tc.mesh.position.z = tc.roadIndex + tc.dir * 3.6; tc.mesh.rotation.y = tc.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
                        else { tc.mesh.position.x = tc.roadIndex - tc.dir * 3.6; tc.mesh.rotation.y = tc.dir > 0 ? 0 : Math.PI; }
                        break;
                    }
                }

                tc.curSpd += (targetSpd - tc.curSpd) * Math.min(1, dt * 5);
                tc.brakeMat.color.setHex(tc.curSpd < tc.baseSpd * 0.5 ? 0xef4444 : 0x7f1d1d);
                tc.mesh.position[tc.axis] += tc.dir * tc.curSpd * dt;
                if (tc.wheels) tc.wheels.forEach(w => { w.rotation.x += tc.curSpd * dt * 2.2; });
                if (Math.abs(tc.mesh.position[tc.axis]) > HALF_CITY - 22) {
                    tc.dir *= -1;
                    if (tc.axis === 'x') { tc.mesh.position.z = tc.roadIndex + tc.dir * 3.6; tc.mesh.rotation.y = tc.dir > 0 ? Math.PI / 2 : -Math.PI / 2; }
                    else { tc.mesh.position.x = tc.roadIndex - tc.dir * 3.6; tc.mesh.rotation.y = tc.dir > 0 ? 0 : Math.PI; }
                }
            }
            for (let pIdx = 0; pIdx < pedLimit; pIdx++) {
                const p = pedestrians[pIdx];
                p.mesh.position[p.axis] += p.dir * p.spd * dt; p.phase += dt * 7.5;
                animateHumanStep(p.mesh, p.phase, true);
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

        // Поминутное списание аренды каршеринга
        if (rentedCarId) {
            rentTimerSec -= dt;
            if (rentTimerSec <= 0) {
                rentTimerSec = 60;
                const rCar = CARS_DB.find(c => c.id === rentedCarId);
                const fee = rCar ? rCar.rentPerMin : 500;
                if (money >= fee) {
                    money -= fee;
                    syncAllWalletUI(); saveGameProgress();
                    showToast(`КАРШЕРИНГ: СПИСАНА АРЕНДА -${fee} ₽/МИН`);
                } else {
                    showToast('НЕДОСТАТОЧНО СРЕДСТВ ДЛЯ ПРОДЛЕНИЯ КАРШЕРИНГА!');
                    window.stopCarsharingRent();
                }
            }
        }

        if (isOnDuty && !activeOrder) {
            if (!incomingOffer) {
                nextOfferCountdown -= dt;
                if (nextOfferCountdown <= 0) {
                    incomingOffer = createSingleOrder();
                    incomingOfferTimer = 15.0;
                    playOrderPing();
                    isPhoneOpen = true;
                    document.getElementById('driver-phone').classList.add('open');
                    window.openPhoneApp('pro');
                }
            } else {
                incomingOfferTimer -= dt;
                if (incomingOfferTimer <= 0) {
                    incomingOffer = null;
                    nextOfferCountdown = 4.0;
                    showToast('ВЫ ПРОПУСТИЛИ ВХОДЯЩИЙ ЗАКАЗ');
                    renderProApp();
                } else if (isPhoneOpen) {
                    renderProApp();
                }
            }
        }

        if (ownedEstateIds.length > 0) {
            passiveTimer += dt;
            if (passiveTimer >= 60) {
                passiveTimer = 0;
                let inc = 0;
                ownedEstateIds.forEach(oid => { const it = ESTATE_DB.find(e => e.id === oid); if (it) inc += it.income; });
                pendingPassiveIncome += inc;
                saveGameProgress();
                showToast(`БИЗНЕС ПРИНЁС ПРИБЫЛЬ: +${inc.toLocaleString('ru-RU')} ₽`, true);
            }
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
        const ecoMult = kcShopOwned.includes('eco_chip') ? 0.35 : 1.0;
        const fuelBurn = (baseSpec.fuelRate || 1.0) * ecoMult;

        const hasFuel = fuel > 0.05;
        const towBtn = document.getElementById('tow-truck-btn');
        let targetPitch = 0;

        if (!hasFuel) {
            fuel = 0; speed *= Math.pow(0.05, dt);
            if (Math.abs(speed) < 0.2) speed = 0;
            towBtn.style.display = 'block';
        } else {
            towBtn.style.display = 'none';
            if (input.gas && !passengerAnim) {
                speed += effAccel * dt; fuel = Math.max(0, fuel - dt * 0.36 * fuelBurn);
                if (speed < effMaxSpd * 0.9) targetPitch = -0.025;
            } else if (input.brake && !passengerAnim) {
                speed -= 38 * dt;
                if (speed > 1) targetPitch = 0.032;
                if (speed < 0) fuel = Math.max(0, fuel - dt * 0.2 * fuelBurn);
            } else speed *= Math.pow(0.24, dt);
        }

        brakeLightMat.color.setHex(input.brake ? 0xef4444 : 0x991b1b);
        document.getElementById('hud-fuel').textContent = Math.ceil(fuel) + '%';

        const rpmRatio = hasFuel ? Math.min(1, Math.abs(speed) / effMaxSpd) : 0;
        document.getElementById('rpm-fill').style.width = (hasFuel ? (12 + rpmRatio * 88) : 0) + '%';

        if (engineOsc && engineGain && soundEnabled) {
            if (audioCtx.state === 'suspended') audioCtx.resume();
            if (!hasFuel) engineGain.gain.setTargetAtTime(0.0, audioCtx.currentTime, 0.05);
            else {
                engineOsc.frequency.setTargetAtTime(46 + rpmRatio * 98 + (input.gas ? 14 : 0), audioCtx.currentTime, 0.06);
                engineGain.gain.setTargetAtTime(0.035 + rpmRatio * 0.045, audioCtx.currentTime, 0.06);
            }
        }

        speed = Math.max(-15, Math.min(effMaxSpd, speed));
        if (Math.abs(speed) < 0.05 && (!hasFuel || (!input.gas && !input.brake))) speed = 0;

        const btnSteer = (input.left ? 1 : 0) - (input.right ? 1 : 0);
        const rawSteer = btnSteer !== 0 ? btnSteer : steerInputVal;
        steerAngle += (rawSteer * 0.55 - steerAngle) * Math.min(1, dt * (tune.sportSusp ? 12 : 9));

        if (Math.abs(speed) > 0.2) {
            heading += steerAngle * (tune.sportSusp ? 2.6 : 2.3) * dt * (speed >= 0 ? 1 : -1) * Math.min(1, Math.abs(speed) / 8);
        }

        const nextX = carGroup.position.x + Math.sin(heading) * speed * dt;
        const nextZ = carGroup.position.z + Math.cos(heading) * speed * dt;

        let inRiver = false;
        if (Math.abs(nextX - RIVER_X) < RIVER_WIDTH / 2 - 1.2) {
            let onBridge = false;
            for (let b = 0; b < BRIDGE_GZ_LIST.length; b++) {
                const bz = BRIDGE_GZ_LIST[b] * BLOCK_SIZE + BLOCK_SIZE / 2;
                if (Math.abs(nextZ - bz) < 8.2) { onBridge = true; break; }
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
        else { if (Math.abs(speed) > 8) issueFine('ДТП', now); speed = -speed * 0.35; }

        pitchAngle += (targetPitch - pitchAngle) * Math.min(1, dt * 7);
        carGroup.rotation.y = heading;
        chassisPivot.rotation.z = -steerAngle * (speed / effMaxSpd) * (tune.sportSusp ? 0.055 : 0.115);
        chassisPivot.rotation.x = pitchAngle;
        steeringGroup.rotation.z = -steerAngle * 2.6;
        wheels.forEach((w, idx) => { w.rotation.x += speed * dt * 2.2; if (idx < 2) w.rotation.y = steerAngle * 0.5; });

        const kmh = Math.round(Math.abs(speed) * 3.6);
        const gearTxt = !hasFuel ? 'N' : (speed < -0.2 ? 'R' : (kmh === 0 ? 'P' : 'D'));
        document.getElementById('speed-val').textContent = kmh;
        document.getElementById('gear-val').textContent = gearTxt;
        if (camMode === 1) update3DCockpitCluster(kmh, gearTxt, Math.ceil(fuel));

        // ТРИГГЕРЫ ВХОДА В ЗДАНИЯ НА КАРТЕ (АЗС, СТО, КАРШЕРИНГ, АВТОСАЛОН, НЕДВИЖИМОСТЬ)
        gasStations.forEach(gs => {
            if (Math.hypot(carGroup.position.x - gs.x, carGroup.position.z - (gs.z + 8.5)) < 4.6 && kmh < 8 && fuel < 99) {
                const cost = Math.round((100 - fuel) * 35);
                if (money >= cost) {
                    money -= cost; fuel = 100; syncAllWalletUI(); saveGameProgress();
                    showToast(`БАК ЗАПРАВЛЕН ДО 100% (-${cost.toLocaleString('ru-RU')} ₽)`, true);
                }
            }
        });

        tuningStations.forEach(ts => {
            if (Math.hypot(carGroup.position.x - ts.x, carGroup.position.z - (ts.z + 8.5)) < 4.8 && kmh < 4 && now - lastStoPopupTime > 8000) {
                lastStoPopupTime = now;
                openGameModal('tuning');
            }
        });

        if (Math.hypot(carGroup.position.x - carsharingCenter.x, carGroup.position.z - (carsharingCenter.z + 16.0)) < 5.5 && kmh < 5 && now - lastCsPopupTime > 8000) {
            lastCsPopupTime = now;
            openGameModal('carsharing');
        }

        if (Math.hypot(carGroup.position.x - salonCenter.x, carGroup.position.z - (salonCenter.z + 18.0)) < 5.5 && kmh < 5 && now - lastSalonPopupTime > 8000) {
            lastSalonPopupTime = now;
            openGameModal('garage');
        }

        if (Math.hypot(carGroup.position.x - estateCenter.x, carGroup.position.z - (estateCenter.z + 18.0)) < 5.5 && kmh < 5 && now - lastEstatePopupTime > 8000) {
            lastEstatePopupTime = now;
            openGameModal('estate');
        }

        estateMarkers.forEach(em => {
            if (Math.hypot(carGroup.position.x - em.x, carGroup.position.z - em.z) < 4.5 && kmh < 4 && now - lastEstatePopupTime > 9000) {
                lastEstatePopupTime = now;
                openGameModal('estate');
            }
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
            for (let k = 1; k < dynamicRoutePoints.length; k++) {
                totalRouteMeters += Math.hypot(dynamicRoutePoints[k].x - dynamicRoutePoints[k - 1].x, dynamicRoutePoints[k].z - dynamicRoutePoints[k - 1].z);
            }
            const metersLeft = Math.round(totalRouteMeters);
            const distToM = Math.hypot(targetMarker.position.x - carGroup.position.x, targetMarker.position.z - carGroup.position.z);

            let arrowIcon = '↑ ПРЯМО';
            let maneuverDistM = metersLeft;

            if (dynamicRoutePoints.length >= 2) {
                const wp1 = dynamicRoutePoints[1];
                const dToWp1 = Math.round(Math.hypot(wp1.x - carGroup.position.x, wp1.z - carGroup.position.z));
                const angToWp1 = Math.atan2(wp1.x - carGroup.position.x, wp1.z - carGroup.position.z);
                let relCar = angToWp1 - heading;
                while (relCar > Math.PI) relCar -= Math.PI * 2;
                while (relCar < -Math.PI) relCar += Math.PI * 2;

                if (Math.abs(relCar) > 2.2) { arrowIcon = '↺ РАЗВОРОТ'; maneuverDistM = dToWp1; }
                else if (relCar > 0.65) { arrowIcon = '↰ НАЛЕВО'; maneuverDistM = dToWp1; }
                else if (relCar < -0.65) { arrowIcon = '↱ НАПРАВО'; maneuverDistM = dToWp1; }
                else if (dynamicRoutePoints.length >= 3) {
                    const wp2 = dynamicRoutePoints[2];
                    const angNextSeg = Math.atan2(wp2.x - wp1.x, wp2.z - wp1.z);
                    let turnAng = angNextSeg - angToWp1;
                    while (turnAng > Math.PI) turnAng -= Math.PI * 2;
                    while (turnAng < -Math.PI) turnAng += Math.PI * 2;
                    if (dToWp1 < 120 && Math.abs(turnAng) > 0.5) {
                        arrowIcon = turnAng > 0 ? '↰ НАЛЕВО' : '↱ НАПРАВО';
                        maneuverDistM = dToWp1;
                    }
                }
            }

            turnPill.style.display = 'block';
            turnPill.textContent = `${arrowIcon} · ${maneuverDistM} М`;

            if (missionStage === 'custom' && distToM < 6.0) {
                showToast('ВЫ ПРИБЫЛИ В ТОЧКУ НАЗНАЧЕНИЯ!', true);
                window.clearCustomWaypoint();
            } else if (missionStage === 'pickup' && distToM < 5.5 && kmh < 10) {
                missionStage = 'anim_in'; speed = 0; setNavBanner('ПОСАДКА ПАССАЖИРА С ТРОТУАРА...');
                passengerAnim = {
                    mode: 'enter', progress: 0,
                    startX: passengerGroup.position.x, startY: 0.22, startZ: passengerGroup.position.z,
                    endX: carGroup.position.x, endY: 0.0, endZ: carGroup.position.z,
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
                const bankDeduction = bankDebt > 0 ? Math.min(bankDebt, Math.round(grossPay * 0.35)) : 0;
                const netPay = grossPay - bankDeduction;

                activeOrder = null; targetMarker.visible = false; dynamicRoutePoints = []; turnPill.style.display = 'none';
                passengerGroup.position.set(carGroup.position.x, 0, carGroup.position.z); passengerGroup.visible = true;
                setNavBanner('ВЫСАДКА ПАССАЖИРА НА ТРОТУАР...');

                passengerAnim = {
                    mode: 'exit', progress: 0,
                    startX: carGroup.position.x, startY: 0.0, startZ: carGroup.position.z,
                    endX: completedOrder.dropoff.pedX, endY: 0.22, endZ: completedOrder.dropoff.pedZ,
                    onDone: () => {
                        passengerGroup.visible = false; missionStage = 'none';
                        money += netPay; bankDebt = Math.max(0, bankDebt - bankDeduction);
                        playerXP += 90; coins += 15;
                        addPassengerReview(completedOrder.client, tripFines);
                        syncAllWalletUI(); saveGameProgress(); playCashSound();
                        showToast(`ЗАКАЗ ВЫПОЛНЕН: +${netPay.toLocaleString('ru-RU')} ₽ · +15 KC`, true);
                        nextOfferCountdown = 4.0;
                        setNavBanner(isOnDuty ? 'КИКЛАУД ПРО: ПОИСК НОВОГО ЗАКАЗА...' : '');
                        renderProApp();
                    }
                };
            } else if (missionStage === 'checkpoint' && distToM < 5.8) {
                money += 1500; playerXP += 40; coins += 5;
                syncAllWalletUI(); saveGameProgress(); playCashSound(); spawnNextCheckpoint();
            }
        } else if (!targetMarker.visible) turnPill.style.display = 'none';

        if (camMode === 0) {
            const idealX = carGroup.position.x - Math.sin(heading) * 7.8;
            const idealZ = carGroup.position.z - Math.cos(heading) * 7.8;
            camera.position.lerp(new THREE.Vector3(idealX, 3.4, idealZ), Math.min(1, dt * 8));
            camera.lookAt(carGroup.position.x + Math.sin(heading) * 6, 1.2, carGroup.position.z + Math.cos(heading) * 6);
        } else if (camMode === 1) {
            const dX = Math.cos(heading) * 0.42 + Math.sin(heading) * 0.16;
            const dZ = -Math.sin(heading) * 0.42 + Math.cos(heading) * 0.16;
            const lookX = carGroup.position.x + dX + Math.sin(heading) * 20;
            const lookZ = carGroup.position.z + dZ + Math.cos(heading) * 20;
            camera.position.set(carGroup.position.x + dX, 1.26, carGroup.position.z + dZ);
            camera.lookAt(lookX, 0.96, lookZ);
        } else {
            const idealX = carGroup.position.x - Math.sin(heading) * 14.5;
            const idealZ = carGroup.position.z - Math.cos(heading) * 14.5;
            camera.position.lerp(new THREE.Vector3(idealX, 7.6, idealZ), Math.min(1, dt * 7));
            camera.lookAt(carGroup.position.x, 1.0, carGroup.position.z);
        }

        // МИНИ-КАРТА
        mctx.clearRect(0, 0, 132, 132);
        mctx.fillStyle = '#121820'; mctx.fillRect(0, 0, 132, 132);
        mctx.save(); mctx.translate(66, 66); mctx.rotate(heading - Math.PI);
        const scale = 0.24;
        mctx.fillStyle = '#26303d'; mctx.fillRect(-600, -600, 1200, 1200);
        mctx.fillStyle = '#074366'; mctx.fillRect((RIVER_X - RIVER_WIDTH / 2 - carGroup.position.x) * scale, -600, RIVER_WIDTH * scale, 1200);

        if (buildingFootprints) {
            for (let b = 0; b < buildingFootprints.length; b++) {
                const fp = buildingFootprints[b];
                const bx = (fp.x - carGroup.position.x) * scale, bz = (fp.z - carGroup.position.z) * scale;
                if (Math.abs(bx) > 95 || Math.abs(bz) > 95) continue;
                mctx.fillStyle = fp.isPark ? '#166534' : '#334155';
                mctx.fillRect(bx - (fp.w * scale) / 2, bz - (fp.d * scale) / 2, fp.w * scale, fp.d * scale);
            }
        }

        mctx.strokeStyle = '#64748b'; mctx.lineWidth = 4.2;
        mctx.beginPath(); mctx.moveTo(-600, (HIGHWAY_Z - carGroup.position.z) * scale); mctx.lineTo(600, (HIGHWAY_Z - carGroup.position.z) * scale); mctx.stroke();

        mctx.fillStyle = '#eab308';
        mctx.beginPath(); mctx.arc((taxiBaseCenter.x - carGroup.position.x) * scale, (taxiBaseCenter.z - carGroup.position.z) * scale, 4.0, 0, Math.PI * 2); mctx.fill();
        mctx.fillStyle = '#f43f5e';
        mctx.beginPath(); mctx.arc((carsharingCenter.x - carGroup.position.x) * scale, (carsharingCenter.z - carGroup.position.z) * scale, 4.0, 0, Math.PI * 2); mctx.fill();
        mctx.fillStyle = '#a855f7';
        mctx.beginPath(); mctx.arc((salonCenter.x - carGroup.position.x) * scale, (salonCenter.z - carGroup.position.z) * scale, 4.0, 0, Math.PI * 2); mctx.fill();
        mctx.fillStyle = '#22c55e';
        mctx.beginPath(); mctx.arc((estateCenter.x - carGroup.position.x) * scale, (estateCenter.z - carGroup.position.z) * scale, 4.0, 0, Math.PI * 2); mctx.fill();

        mctx.fillStyle = '#f97316';
        gasStations.forEach(gs => { mctx.beginPath(); mctx.arc((gs.x - carGroup.position.x) * scale, (gs.z - carGroup.position.z) * scale, 3.2, 0, Math.PI * 2); mctx.fill(); });
        mctx.fillStyle = '#38bdf8';
        tuningStations.forEach(ts => { mctx.beginPath(); mctx.arc((ts.x - carGroup.position.x) * scale, (ts.z - carGroup.position.z) * scale, 3.2, 0, Math.PI * 2); mctx.fill(); });

        if (targetMarker.visible && dynamicRoutePoints.length > 1) {
            const routeCol = missionStage === 'pickup' ? '#22c55e' : (missionStage === 'custom' ? '#f97316' : '#facc15');
            mctx.lineCap = 'round'; mctx.lineJoin = 'round';
            mctx.strokeStyle = '#ffffff'; mctx.lineWidth = 5.0;
            mctx.beginPath();
            dynamicRoutePoints.forEach((pt, idx) => { const rx = (pt.x - carGroup.position.x) * scale, rz = (pt.z - carGroup.position.z) * scale; if (idx === 0) mctx.moveTo(rx, rz); else mctx.lineTo(rx, rz); });
            mctx.stroke();

            mctx.strokeStyle = routeCol; mctx.lineWidth = 3.2;
            mctx.beginPath();
            dynamicRoutePoints.forEach((pt, idx) => { const rx = (pt.x - carGroup.position.x) * scale, rz = (pt.z - carGroup.position.z) * scale; if (idx === 0) mctx.moveTo(rx, rz); else mctx.lineTo(rx, rz); });
            mctx.stroke();

            const tx = (targetMarker.position.x - carGroup.position.x) * scale, tz = (targetMarker.position.z - carGroup.position.z) * scale;
            const clamped = Math.min(Math.hypot(tx, tz), 52), ang = Math.atan2(tz, tx);
            mctx.fillStyle = routeCol;
            mctx.beginPath(); mctx.arc(Math.cos(ang) * clamped, Math.sin(ang) * clamped, 5.0, 0, Math.PI * 2); mctx.fill();
        }
        mctx.restore();

        mctx.fillStyle = '#facc15';
        mctx.beginPath(); mctx.moveTo(66, 58); mctx.lineTo(72, 71); mctx.lineTo(66, 68); mctx.lineTo(60, 71); mctx.closePath(); mctx.fill();

        renderer.render(scene, camera);
    }

    window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
    requestAnimationFrame(animate);
}
