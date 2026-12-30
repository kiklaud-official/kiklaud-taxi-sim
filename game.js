(function () {
  var DATA = window.KIKLAUD_DATA;
  var WORLD = window.KIKLAUD_WORLD;

  var defaultState = {
    money: 15000,
    level: 1,
    xp: 0,
    karma: 0,
    job: 'Гражданин',
    jobId: null,
    gfxQuality: 'ultra',
    ownedCars: ['lada_vesta'],
    activeCarId: 'lada_vesta',
    ownedRealty: [],
    completedQuests: [],
    claimedBp: [],
    stats: { jobsDone: 0 }
  };

  var state = Object.assign({}, defaultState, JSON.parse(localStorage.getItem('kiklaud_rp_save') || '{}'));
  if (!Array.isArray(state.ownedCars)) state.ownedCars = ['lada_vesta'];
  if (!Array.isArray(state.ownedRealty)) state.ownedRealty = [];
  if (!Array.isArray(state.completedQuests)) state.completedQuests = [];
  if (!Array.isArray(state.claimedBp)) state.claimedBp = [];
  if (!state.stats) state.stats = { jobsDone: 0 };
  if (!state.gfxQuality) state.gfxQuality = 'ultra';

  function saveGame() {
    localStorage.setItem('kiklaud_rp_save', JSON.stringify(state));
    updateHUD();
  }

  // --- 1. СЦЕНА, СВЕТ И НАСТРОЙКИ КАЧЕСТВА ГРАФИКИ ---
  var scene = new THREE.Scene();
  scene.background = new THREE.Color(0x87b5e0);
  scene.fog = new THREE.FogExp2(0x87b5e0, 0.00038);

  var camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.3, 1800);
  var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  document.body.appendChild(renderer.domElement);

  var hemiLight = new THREE.HemisphereLight(0xf0f9ff, 0x1e293b, 0.92);
  scene.add(hemiLight);

  var sunLight = new THREE.DirectionalLight(0xfffbeb, 1.35);
  sunLight.position.set(220, 380, 160);
  sunLight.shadow.mapSize.set(2048, 2048);
  var d = 240;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  var pmrem = new THREE.PMREMGenerator(renderer);
  var envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x93c5fd);
  var envTex = pmrem.fromScene(envScene).texture;

  function applyGraphicsQuality(q) {
    state.gfxQuality = q;
    if (q === 'low') {
      renderer.setPixelRatio(1.0);
      renderer.shadowMap.enabled = false;
      camera.far = 750;
      scene.environment = null;
    } else if (q === 'medium') {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      sunLight.castShadow = true;
      camera.far = 1300;
      scene.environment = envTex;
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sunLight.castShadow = true;
      camera.far = 1900;
      scene.environment = envTex;
    }
    camera.updateProjectionMatrix();
    saveGame();
  }
  applyGraphicsQuality(state.gfxQuality);

  var worldObjects = WORLD.build(scene);

  // --- 2. ПЕРСОНАЖ И 3D-НАВИГАТОР ---
  var player = new THREE.Group();
  var jacketMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 });
  var skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 });
  var pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });

  var torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 0.36), jacketMat);
  torso.position.y = 1.18;
  torso.castShadow = true;

  var head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
  head.position.y = 1.85;
  head.castShadow = true;

  var hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), new THREE.MeshStandardMaterial({ color: 0x1e1b18 }));
  hair.position.y = 2.04;

  function makeLimb(w, h, d, mat, yOffset) {
    var pivot = new THREE.Group();
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.y = yOffset;
    mesh.castShadow = true;
    pivot.add(mesh);
    return pivot;
  }

  var leftLeg = makeLimb(0.25, 0.74, 0.28, pantsMat, -0.37);
  leftLeg.position.set(-0.18, 0.74, 0);
  var rightLeg = makeLimb(0.25, 0.74, 0.28, pantsMat, -0.37);
  rightLeg.position.set(0.18, 0.74, 0);
  var leftArm = makeLimb(0.2, 0.72, 0.22, jacketMat, -0.34);
  leftArm.position.set(-0.46, 1.56, 0);
  var rightArm = makeLimb(0.2, 0.72, 0.22, jacketMat, -0.34);
  rightArm.position.set(0.46, 1.56, 0);

  player.add(torso, head, hair, leftLeg, rightLeg, leftArm, rightArm);
  player.position.set(0, 0, 35);
  scene.add(player);

  var navArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.6, 1.5, 4),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.85 })
  );
  navArrow.rotation.x = Math.PI / 2;
  navArrow.visible = false;
  scene.add(navArrow);

  // --- 3. МНОГОСОСТАВНОЙ АВТОМОБИЛЬ ---
  var carState = { mesh: null, data: null, inCar: false, speed: 0, wheels: [] };

  function buildCarMesh(carData) {
    var group = new THREE.Group();
    var isBus = carData.type === 'bus';
    var isSuv = carData.type === 'suv';

    var w = isBus ? 2.7 : 2.1;
    var h = isBus ? 1.55 : (isSuv ? 0.98 : 0.76);
    var l = isBus ? 8.6 : 4.7;

    var paintMat = new THREE.MeshPhysicalMaterial({ color: carData.color, roughness: 0.16, metalness: 0.75, clearcoat: 1.0 });
    var glassMat = new THREE.MeshPhysicalMaterial({ color: 0x090d16, roughness: 0.06, metalness: 0.92, clearcoat: 1.0 });
    var bumperMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
    var rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 });

    var chassis = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), paintMat);
    chassis.position.y = h / 2 + 0.42;
    chassis.castShadow = true;
    group.add(chassis);

    var fBumper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.34, 0.25), bumperMat);
    fBumper.position.set(0, 0.52, l / 2 + 0.05);
    var rBumper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.34, 0.25), bumperMat);
    rBumper.position.set(0, 0.52, -l / 2 - 0.05);
    group.add(fBumper, rBumper);

    var cabinH = isBus ? 1.35 : 0.66;
    var cabinL = isBus ? l * 0.92 : l * 0.54;
    var cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, cabinH, cabinL), glassMat);
    cabin.position.set(0, h + 0.42 + cabinH / 2 - 0.05, isBus ? 0 : -0.18);
    cabin.castShadow = true;
    group.add(cabin);

    var roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.1, cabinL * 0.95), paintMat);
    roof.position.set(0, h + 0.42 + cabinH - 0.02, isBus ? 0 : -0.18);
    group.add(roof);

    if (carData.type === 'taxi') {
      var taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.22, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.85 })
      );
      taxiSign.position.set(0, h + 0.42 + cabinH + 0.12, -0.15);
      group.add(taxiSign);
    }

    var headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1 });
    var tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.95 });
    [-w * 0.35, w * 0.35].forEach(function (lx) {
      var fl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), headMat);
      fl.position.set(lx, 0.82, l / 2 + 0.03);
      var rl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.1), tailMat);
      rl.position.set(lx, 0.86, -l / 2 - 0.03);
      group.add(fl, rl);
    });

    carState.wheels = [];
    var tireGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.3, 14);
    tireGeo.rotateZ(Math.PI / 2);
    var rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.32, 10);
    rimGeo.rotateZ(Math.PI / 2);
    var zOffset = isBus ? 2.8 : 1.45;
    [[-w / 2 - 0.04, zOffset], [w / 2 + 0.04, zOffset], [-w / 2 - 0.04, -zOffset], [w / 2 + 0.04, -zOffset]].forEach(function (p) {
      var wGroup = new THREE.Group();
      wGroup.add(new THREE.Mesh(tireGeo, bumperMat), new THREE.Mesh(rimGeo, rimMat));
      wGroup.position.set(p[0], 0.44, p[1]);
      group.add(wGroup);
      carState.wheels.push(wGroup);
    });

    return group;
  }

  function spawnActiveCar(x, z, rotY) {
    if (carState.mesh) scene.remove(carState.mesh);
    var carData = DATA.cars.find(function (c) { return c.id === state.activeCarId; }) || DATA.cars[0];
    carState.data = carData;
    carState.mesh = buildCarMesh(carData);
    carState.mesh.position.set(x, 0, z);
    carState.mesh.rotation.y = rotY || 0;
    carState.speed = 0;
    scene.add(carState.mesh);
  }
  spawnActiveCar(10, 35, 0);

  // --- 4. ЗАКАЗЫ И МИНИ-ИГРА ---
  var activeOrder = { active: false, jobId: null, targetX: 0, targetZ: 0, targetName: '', pay: 0, xp: 0 };
  var orderMarker = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 5.5, 0.3, 24),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 })
  );
  orderMarker.visible = false;
  scene.add(orderMarker);

  function startJobOrder(jobId) {
    var job = DATA.jobs[jobId];
    if (!job) return;
    state.job = job.title;
    state.jobId = jobId;

    var curPos = carState.inCar ? carState.mesh.position : player.position;
    var candidates = DATA.districts.filter(function (d) { return Math.hypot(d.x - curPos.x, d.z - curPos.z) > 1500; });
    var dest = candidates[Math.floor(Math.random() * candidates.length)] || DATA.districts[0];

    activeOrder.active = true;
    activeOrder.jobId = jobId;
    activeOrder.targetX = dest.x + (Math.random() * 160 - 80);
    activeOrder.targetZ = dest.z + (Math.random() * 160 - 80);
    activeOrder.targetName = dest.name;
    activeOrder.pay = job.basePay + Math.floor(Math.random() * 2500);
    activeOrder.xp = job.xp;

    orderMarker.position.set(activeOrder.targetX, 0.15, activeOrder.targetZ);
    orderMarker.visible = true;
    navArrow.visible = true;

    saveGame();
    closeModal();
  }
  window.startJobOrder = startJobOrder;
