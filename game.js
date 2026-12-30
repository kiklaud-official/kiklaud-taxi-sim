(function () {
  var DATA = window.KIKLAUD_DATA;
  var WORLD = window.KIKLAUD_WORLD;

  var defaultState = {
    money: 15000,
    level: 1,
    xp: 0,
    karma: 0,
    fuel: 100,
    hunger: 100,
    job: 'Гражданин',
    jobId: null,
    gfxQuality: 'ultra',
    timeOfDay: 'day',
    ownedCars: ['lada_vesta'],
    activeCarId: 'lada_vesta',
    carTune: {},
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
  if (!state.carTune) state.carTune = {};
  if (!state.gfxQuality) state.gfxQuality = 'ultra';
  if (!state.timeOfDay) state.timeOfDay = 'day';
  if (typeof state.fuel !== 'number') state.fuel = 100;
  if (typeof state.hunger !== 'number') state.hunger = 100;

  function saveGame() {
    localStorage.setItem('kiklaud_rp_save', JSON.stringify(state));
    updateHUD();
  }

  // --- 1. СЦЕНА, СВЕТ, ВРЕМЯ СУТОК И НАСТРОЙКИ ГРАФИКИ ---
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

  function applyTimeOfDay(mode) {
    state.timeOfDay = mode;
    if (mode === 'sunset') {
      scene.background.setHex(0xd97742);
      scene.fog.color.setHex(0xd97742);
      hemiLight.color.setHex(0xfdba74);
      hemiLight.intensity = 0.85;
      sunLight.color.setHex(0xf97316);
      sunLight.intensity = 1.25;
    } else if (mode === 'night') {
      scene.background.setHex(0x091120);
      scene.fog.color.setHex(0x091120);
      hemiLight.color.setHex(0x38bdf8);
      hemiLight.intensity = 0.65;
      sunLight.color.setHex(0x93c5fd);
      sunLight.intensity = 0.75;
    } else {
      scene.background.setHex(0x87b5e0);
      scene.fog.color.setHex(0x87b5e0);
      hemiLight.color.setHex(0xf0f9ff);
      hemiLight.intensity = 0.92;
      sunLight.color.setHex(0xfffbeb);
      sunLight.intensity = 1.35;
    }
    saveGame();
  }
  applyTimeOfDay(state.timeOfDay);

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

  // Координаты 4 действующих АЗС вдоль вылетных трасс
  var GAS_STATIONS = [
    { name: 'АЗС «Киклауд-Нефть» Север-Запад', x: -3200, z: -2900 },
    { name: 'АЗС «Киклауд-Нефть» Восток', x: 3400, z: -2800 },
    { name: 'АЗС «Киклауд-Нефть» Юг-Запад', x: -3100, z: 3200 },
    { name: 'АЗС «Киклауд-Нефть» Аэро-Трасса', x: 3500, z: 3400 }
  ];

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

  // --- 3. АВТОМОБИЛЬ С ФАРАМИ И ТЮНИНГОМ ---
  var carState = { mesh: null, data: null, inCar: false, speed: 0, wheels: [], beams: [], lightsOn: true };

  window.toggleHeadlights = function () {
    carState.lightsOn = !carState.lightsOn;
    carState.beams.forEach(function (b) { b.visible = carState.lightsOn; });
  };

  function buildCarMesh(carData) {
    var group = new THREE.Group();
    var isBus = carData.type === 'bus';
    var isSuv = carData.type === 'suv';
    var tune = state.carTune[carData.id] || {};
    var bodyColor = tune.color !== undefined ? tune.color : carData.color;

    var w = isBus ? 2.7 : 2.1;
    var h = isBus ? 1.55 : (isSuv ? 0.98 : 0.76);
    var l = isBus ? 8.6 : 4.7;

    var paintMat = new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.16, metalness: 0.75, clearcoat: 1.0 });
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

    if (tune.stage1 && !isBus) {
      var wing = new THREE.Mesh(new THREE.BoxGeometry(w * 0.92, 0.1, 0.32), bumperMat);
      wing.position.set(0, h + 0.62, -l / 2 + 0.2);
      group.add(wing);
    }

    if (carData.type === 'taxi') {
      var taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.22, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.85 })
      );
      taxiSign.position.set(0, h + 0.42 + cabinH + 0.12, -0.15);
      group.add(taxiSign);
    }

    carState.beams = [];
    var headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1 });
    var tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.95 });
    var beamMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.14, depthWrite: false });

    [-w * 0.35, w * 0.35].forEach(function (lx) {
      var fl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), headMat);
      fl.position.set(lx, 0.82, l / 2 + 0.03);

      var beam = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 15), beamMat);
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(lx * 1.1, 0.09, l / 2 + 7.5);
      beam.visible = carState.lightsOn;
      carState.beams.push(beam);

      var rl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.1), tailMat);
      rl.position.set(lx, 0.86, -l / 2 - 0.03);
      group.add(fl, beam, rl);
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

  // --- 4. ЗАКАЗЫ И ИНТЕРЬЕР ---
  var activeOrder = { active: false, jobId: null, targetX: 0, targetZ: 0, targetName: '', pay: 0, xp: 0 };
  var orderMarker = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 5.5, 0.3, 24),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 })
  );
  orderMarker.visible = false;
  scene.add(orderMarker);

  var interiorState = { inside: false, returnX: 0, returnZ: 0 };

  window.enterInterior = function (realtyId) {
    var r = DATA.realty.find(function (x) { return x.id === realtyId; });
    if (!r) return;
    if (carState.inCar) toggleVehicle();
    interiorState.inside = true;
    interiorState.returnX = r.x;
    interiorState.returnZ = r.z + 18;
    state.hunger = 100; // Дома персонаж отдыхает и восстанавливает сытость
    saveGame();
    player.position.set(0, 2000, 4);
    closeModal();
  };

  function exitInterior() {
    interiorState.inside = false;
    player.position.set(interiorState.returnX, 0, interiorState.returnZ);
  }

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
  function completeOrderWithMinigame() {
    activeOrder.active = false;
    orderMarker.visible = false;
    navArrow.visible = false;
    document.getElementById('gps-strip').style.display = 'none';
    carState.speed = 0;

    var html = '<div class="item-card" style="flex-direction:column; align-items:flex-start;">' +
      '<h4>Пункт прибытия: ' + activeOrder.targetName + '</h4>' +
      '<p>Выполнить VIP-сервис при завершении заказа для максимальной премии?</p>' +
      '<button class="action-btn green" style="width:100%; margin-top:8px;" onclick="finishOrderPay(1.5)">Выполнить (+50% бонус)</button>' +
      '<button class="action-btn" style="width:100%; margin-top:6px;" onclick="finishOrderPay(1.0)">Стандартная сдача</button>' +
      '</div>';
    openCustomModal('Завершение рейса — Интерактив', html);
  }

  window.finishOrderPay = function (mult) {
    var totalPay = Math.round(activeOrder.pay * mult);
    state.money += totalPay;
    state.xp += activeOrder.xp;
    state.karma = (state.karma || 0) + (mult > 1 ? 4 : 1);
    state.stats.jobsDone += 1;
    if (state.xp >= state.level * 100) {
      state.xp -= state.level * 100;
      state.level += 1;
    }
    checkQuests();
    saveGame();

    var html = '<div class="item-card" style="flex-direction:column; align-items:flex-start;">' +
      '<h4 style="color:#4ade80;">+ ' + totalPay.toLocaleString() + ' ₽ и +' + activeOrder.xp + ' XP</h4>' +
      '<button class="action-btn green" style="width:100%; margin-top:8px;" onclick="startJobOrder(\'' + state.jobId + '\')">Взять следующий заказ</button>' +
      '<button class="action-btn" style="width:100%; margin-top:6px;" onclick="closeModal()">Завершить</button>' +
      '</div>';
    openCustomModal('Рейс выполнен!', html);
  };

  setInterval(function () {
    if (state.ownedRealty.length === 0) return;
    var inc = 0;
    state.ownedRealty.forEach(function (id) {
      var r = DATA.realty.find(function (x) { return x.id === id; });
      if (r) inc += r.income;
    });
    if (inc > 0) {
      state.money += inc;
      saveGame();
    }
  }, 30000);

  function checkQuests() {
    if (state.stats.jobsDone >= 1 && !state.completedQuests.includes('q1')) {
      state.completedQuests.push('q1'); state.money += 3000; state.xp += 50;
    }
    if (state.ownedCars.length >= 2 && !state.completedQuests.includes('q2')) {
      state.completedQuests.push('q2'); state.money += 5000; state.xp += 80;
    }
    if (state.ownedRealty.length >= 1 && !state.completedQuests.includes('q3')) {
      state.completedQuests.push('q3'); state.money += 10000; state.xp += 120;
    }
  }

  function openCustomModal(title, html) {
    document.getElementById('modal-title').innerText = title;
    document.getElementById('modal-body').innerHTML = html;
    document.getElementById('modal-overlay').style.display = 'flex';
  }
  window.closeModal = function () {
    document.getElementById('modal-overlay').style.display = 'none';
  };

  window.changeMinimapZoom = function (mult) {
    WORLD.setMinimapZoom(mult);
  };

  window.clearGpsTarget = function () {
    activeOrder.active = false;
    navArrow.visible = false;
    orderMarker.visible = false;
    document.getElementById('gps-strip').style.display = 'none';
  };

  window.openSettings = function () {
    var levels = [
      { id: 'low', name: 'Низкая (Максимум FPS)', desc: 'Без теней и отражений, дальность 750м.' },
      { id: 'medium', name: 'Высокая (Баланс)', desc: 'Тени, PBR-отражения, дальность 1300м.' },
      { id: 'ultra', name: 'Ультра RTX (Максимум)', desc: 'Мягкие тени 2048px, 2x сглаживание, обзор 1900м.' }
    ];
    var html = levels.map(function (l) {
      var isCur = state.gfxQuality === l.id;
      return '<div class="item-card">' +
        '<div class="item-info"><h4>' + l.name + '</h4><p>' + l.desc + '</p></div>' +
        '<button class="action-btn ' + (isCur ? 'green' : '') + '" onclick="setGfx(\'' + l.id + '\')">' +
        (isCur ? 'Активно' : 'Выбрать') + '</button></div>';
    }).join('');

    html += '<div class="item-card"><div class="item-info"><h4>Время суток в мегаполисе</h4><p>Переключение освещения мира</p></div>' +
      '<div style="display:flex; gap:4px;">' +
      '<button class="action-btn" onclick="setTod(\'day\')">☀️</button>' +
      '<button class="action-btn" onclick="setTod(\'sunset\')">🌅</button>' +
      '<button class="action-btn" onclick="setTod(\'night\')">🌃</button></div></div>';

    openCustomModal('⚙️ Настройки графики и времени', html);
  };
  window.setGfx = function (q) { applyGraphicsQuality(q); openSettings(); };
  window.setTod = function (m) { applyTimeOfDay(m); openSettings(); };

  // --- ДОСТАВКА ЕДЫ И ПОИСК АЗС ---
  window.openFoodApp = function () {
    var menu = [
      { name: 'Кофе и круассан «Киклауд»', add: 25, price: 350 },
      { name: 'Двойной Бургер-Комбо', add: 60, price: 750 },
      { name: 'Бизнес-ланч в Сити', add: 100, price: 1300 }
    ];
    var html = menu.map(function (m) {
      return '<div class="item-card"><div class="item-info"><h4>' + m.name + '</h4><p>Восстанавливает +' + m.add + '% сытости</p></div>' +
        '<button class="action-btn green" onclick="buyFood(' + m.add + ',' + m.price + ')">' + m.price + ' ₽</button></div>';
    }).join('');
    openCustomModal('🍔 Доставка еды «Вкусно — и Киклауд»', html);
  };

  window.buyFood = function (add, price) {
    if (state.money < price) return alert('Недостаточно средств!');
    state.money -= price;
    state.hunger = Math.min(100, state.hunger + add);
    saveGame();
    closeModal();
  };

  window.findNearestGas = function () {
    var pos = carState.inCar ? carState.mesh.position : player.position;
    var best = GAS_STATIONS[0], minD = Infinity;
    GAS_STATIONS.forEach(function (g) {
      var d = Math.hypot(g.x - pos.x, g.z - pos.z);
      if (d < minD) { minD = d; best = g; }
    });
    setGpsTarget(best.x, best.z, best.name);
  };

  window.refuelCar = function (cost) {
    if (state.money < cost) return alert('Недостаточно средств!');
    state.money -= cost;
    state.fuel = 100;
    saveGame();
  };

  window.openTuning = function () {
    var car = DATA.cars.find(function (c) { return c.id === state.activeCarId; }) || DATA.cars[0];
    var tune = state.carTune[car.id] || {};
    var paints = [
      { name: 'Чёрный матовый', hex: 0x0f172a },
      { name: 'Неоновый синий', hex: 0x0284c7 },
      { name: 'Алый спорт', hex: 0xdc2626 },
      { name: 'Золото Сити', hex: 0xeab308 }
    ];

    var paintBtns = paints.map(function (p) {
      return '<button class="action-btn" style="margin-top:4px; margin-right:4px;" onclick="paintCar(' + p.hex + ')">' + p.name + '</button>';
    }).join('');

    var html = '<div class="item-card" style="flex-direction:column; align-items:flex-start;">' +
      '<h4>Покраска: ' + car.name + ' (3 000 ₽)</h4><div>' + paintBtns + '</div></div>' +
      '<div class="item-card"><div class="item-info"><h4>⚡ Чип-тюнинг Stage 1 (+25% к скорости)</h4><p>Установка турбины и спойлера</p></div>' +
      '<button class="action-btn gold" ' + (tune.stage1 ? 'disabled' : '') + ' onclick="buyStage1()">' +
      (tune.stage1 ? 'Установлено' : '15 000 ₽') + '</button></div>';
    openCustomModal('🔧 Тюнинг-ателье «Киклауд Стайл»', html);
  };

  window.paintCar = function (hex) {
    if (state.money < 3000) return alert('Недостаточно средств!');
    state.money -= 3000;
    if (!state.carTune[state.activeCarId]) state.carTune[state.activeCarId] = {};
    state.carTune[state.activeCarId].color = hex;
    saveGame();
    spawnActiveCar(carState.mesh.position.x, carState.mesh.position.z, carState.mesh.rotation.y);
    openTuning();
  };

  window.buyStage1 = function () {
    if (state.money < 15000) return alert('Недостаточно средств!');
    state.money -= 15000;
    if (!state.carTune[state.activeCarId]) state.carTune[state.activeCarId] = {};
    state.carTune[state.activeCarId].stage1 = true;
    saveGame();
    spawnActiveCar(carState.mesh.position.x, carState.mesh.position.z, carState.mesh.rotation.y);
    openTuning();
  };

  // --- ПЛАНШЕТ MAJESTIC / KIKLAUD OS (СЕТКА ПРИЛОЖЕНИЙ) ---
  window.openApp = function (app) {
    if (app === 'map') {
      var poiList = DATA.poi.map(function (p) {
        return '<div class="item-card">' +
          '<div class="item-info"><h4>' + p.name + '</h4><p>Район: ' + p.district + '</p></div>' +
          '<button class="action-btn" onclick="setGpsTarget(' + p.x + ',' + p.z + ',\'' + p.name + '\')">Маршрут</button></div>';
      }).join('');

      var mapHtml = '<canvas id="bigmap-canvas" width="440" height="280"></canvas>' +
        '<p style="font-size:11px; color:#94a3b8; text-align:center;">Кликните в любую точку карты выше, чтобы проложить GPS-маршрут</p>' +
        poiList;
      openCustomModal('🗺️ Навигатор Мегаполиса 30x30 км', mapHtml);

      setTimeout(function () {
        var bigCanvas = document.getElementById('bigmap-canvas');
        if (!bigCanvas) return;
        var bCtx = bigCanvas.getContext('2d');
        var activePos = carState.inCar ? carState.mesh.position : player.position;
        var activeRot = carState.inCar ? carState.mesh.rotation.y : player.rotation.y;
        var targetObj = orderMarker.visible ? { visible: true, x: activeOrder.targetX, z: activeOrder.targetZ } : null;

        WORLD.drawMapCanvas(bCtx, bigCanvas.width, bigCanvas.height, activePos.x, activePos.z, activeRot, targetObj, false);

        bigCanvas.onclick = function (e) {
          var rect = bigCanvas.getBoundingClientRect();
          var clickX = (e.clientX - rect.left) / rect.width;
          var clickY = (e.clientY - rect.top) / rect.height;
          var half = DATA.worldHalfSize || 15000;
          var wx = Math.round((clickX - 0.5) * half * 2);
          var wz = Math.round((clickY - 0.5) * half * 2);
          setGpsTarget(wx, wz, 'Точка (' + wx + ', ' + wz + ')');
        };
      }, 30);

    } else if (app === 'phone') {
      var car = DATA.cars.find(function (c) { return c.id === state.activeCarId; }) || DATA.cars[0];
      var gridHtml =
        '<div class="os-grid">' +
          '<div class="os-app" onclick="callMyCar()"><div class="ico">🚗</div><div class="lbl">Авто</div><div class="sub">' + car.name.split(' ')[0] + '</div></div>' +
          '<div class="os-app" onclick="findNearestGas()"><div class="ico">⛽</div><div class="lbl">Найти АЗС</div><div class="sub">Бак ' + Math.round(state.fuel) + '%</div></div>' +
          '<div class="os-app" onclick="openFoodApp()"><div class="ico">🍔</div><div class="lbl">Доставка</div><div class="sub">Сытость ' + Math.round(state.hunger) + '%</div></div>' +
          '<div class="os-app" onclick="openTuning()"><div class="ico">🔧</div><div class="lbl">Тюнинг</div><div class="sub">Стайлинг</div></div>' +
          '<div class="os-app" onclick="openRealtyShop()"><div class="ico">🏢</div><div class="lbl">Жильё</div><div class="sub">' + state.ownedRealty.length + ' объ.</div></div>' +
          '<div class="os-app" onclick="openSettings()"><div class="ico">⚙️</div><div class="lbl">Графика</div><div class="sub">' + state.gfxQuality.toUpperCase() + '</div></div>' +
          '<div class="os-app" onclick="location.href=\'taxi.html\'"><div class="ico">🚕</div><div class="lbl">Такси</div><div class="sub">Симулятор</div></div>' +
          '<div class="os-app" onclick="location.href=\'airport.html\'"><div class="ico">✈️</div><div class="lbl">Аэропорт</div><div class="sub">Внуково</div></div>' +
          '<div class="os-app" onclick="location.href=\'bus.html\'"><div class="ico">🚌</div><div class="lbl">Автобусы</div><div class="sub">Депо №1</div></div>' +
        '</div>' +
        '<div class="item-card" style="margin-top:6px;">' +
          '<div class="item-info"><h4>🆘 Экстренная канистра топлива (+50%)</h4><p>Доставка бензина на трассу если кончился бак</p></div>' +
          '<button class="action-btn gold" onclick="refuelCar(2500); closeModal();">2 500 ₽</button>' +
        '</div>';
      openCustomModal('📱 Планшет Kiklaud OS', gridHtml);

    } else if (app === 'bp') {
      var bpHtml = DATA.battlePass.map(function (b) {
        var unlocked = state.level >= b.lvl;
        var claimed = state.claimedBp.includes(b.lvl);
        var disAttr = (!unlocked || claimed) ? 'disabled' : '';
        var btnText = claimed ? 'Получено' : (unlocked ? 'Забрать' : 'Нужен ' + b.lvl + ' ур.');
        return '<div class="item-card">' +
          '<div class="item-info"><h4>Уровень ' + b.lvl + ': ' + b.title + '</h4><p>Награда: ' + b.reward + '</p></div>' +
          '<button class="action-btn ' + (claimed ? '' : 'gold') + '" ' + disAttr + ' onclick="claimBp(' + b.lvl + ')">' + btnText + '</button></div>';
      }).join('');
      openCustomModal('🏆 Сезонный Battle Pass', bpHtml);
    }
  };

  window.callMyCar = function () {
    if (interiorState.inside) return alert('Сначала выйдите из квартиры на улицу!');
    if (carState.inCar) toggleVehicle();
    spawnActiveCar(player.position.x + 5, player.position.z + 4, player.rotation.y);
    closeModal();
  };

  window.setGpsTarget = function (x, z, name) {
    activeOrder.active = false;
    activeOrder.targetX = x;
    activeOrder.targetZ = z;
    activeOrder.targetName = name;
    orderMarker.position.set(x, 0.15, z);
    orderMarker.visible = true;
    navArrow.visible = true;
    closeModal();
  };

  window.claimBp = function (lvl) {
    var item = DATA.battlePass.find(function (b) { return b.lvl === lvl; });
    if (!item || state.claimedBp.includes(lvl) || state.level < lvl) return;
    state.claimedBp.push(lvl);
    state.money += item.money;
    saveGame();
    openApp('bp');
  };

  window.openCarShop = function () {
    var html = DATA.cars.map(function (c) {
      var owned = state.ownedCars.includes(c.id);
      var isSelected = state.activeCarId === c.id;
      var label = isSelected ? 'Выбрана' : (owned ? 'Взять' : 'Купить');
      return '<div class="item-card">' +
        '<div class="item-info"><h4>' + c.name + '</h4><p>' + Math.round(c.maxSpeed * 3.2) + ' км/ч • ' + c.price.toLocaleString() + ' ₽</p></div>' +
        '<button class="action-btn ' + (owned ? 'green' : '') + '" onclick="buyOrSelectCar(\'' + c.id + '\')">' + label + '</button></div>';
    }).join('');
    openCustomModal('🚘 Автосалон «Киклауд Моторс»', html);
  };

  window.buyOrSelectCar = function (carId) {
    var car = DATA.cars.find(function (c) { return c.id === carId; });
    if (!car) return;
    if (!state.ownedCars.includes(carId)) {
      if (state.money < car.price) return alert('Недостаточно средств!');
      state.money -= car.price;
      state.ownedCars.push(carId);
    }
    state.activeCarId = carId;
    checkQuests();
    saveGame();
    spawnActiveCar(player.position.x + 6, player.position.z + 5, 0);
    openCarShop();
  };

  window.openRealtyShop = function () {
    var html = DATA.realty.map(function (r) {
      var owned = state.ownedRealty.includes(r.id);
      var btnHtml = owned
        ? '<button class="action-btn green" onclick="enterInterior(\'' + r.id + '\')">Войти внутрь</button>'
        : '<button class="action-btn gold" onclick="buyRealty(\'' + r.id + '\')">Купить</button>';
      return '<div class="item-card">' +
        '<div class="item-info"><h4>' + r.name + ' (' + r.category + ')</h4><p>+' + r.income + ' ₽/30с • ' + r.price.toLocaleString() + ' ₽</p></div>' +
        btnHtml + '</div>';
    }).join('');
    openCustomModal('🏢 Недвижимость Мегаполиса', html);
  };

  window.buyRealty = function (rId) {
    var item = DATA.realty.find(function (r) { return r.id === rId; });
    if (!item || state.ownedRealty.includes(rId)) return;
    if (state.money < item.price) return alert('Недостаточно средств!');
    state.money -= item.price;
    state.ownedRealty.push(rId);
    checkQuests();
    saveGame();
    openRealtyShop();
  };

  // --- 5. УПРАВЛЕНИЕ (ПК + СЕНСОР) ---
  var keys = {};
  var touchInput = { joyX: 0, joyZ: 0, gas: false, brake: false };

  window.addEventListener('keydown', function (e) {
    keys[e.code] = true;
    if (e.code === 'KeyE') triggerInteraction();
    if (e.code === 'KeyF') toggleVehicle();
    if (e.code === 'KeyL') toggleHeadlights();
    if (e.code === 'KeyM') openApp('map');
    if (e.code === 'KeyP') openApp('phone');
  });
  window.addEventListener('keyup', function (e) { keys[e.code] = false; });

  var joyZone = document.getElementById('joystick-zone');
  var joyStick = document.getElementById('joystick-stick');
  var joyId = null;

  joyZone.addEventListener('touchstart', function (e) {
    e.preventDefault();
    joyId = e.changedTouches[0].identifier;
    moveJoy(e.changedTouches[0]);
  }, { passive: false });

  joyZone.addEventListener('touchmove', function (e) {
    e.preventDefault();
    for (var i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyId) moveJoy(e.changedTouches[i]);
    }
  }, { passive: false });

  function endJoy(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === joyId) {
        joyId = null;
        touchInput.joyX = 0;
        touchInput.joyZ = 0;
        joyStick.style.transform = 'translate(0px, 0px)';
      }
    }
  }
  joyZone.addEventListener('touchend', endJoy);
  joyZone.addEventListener('touchcancel', endJoy);

  function moveJoy(t) {
    var rect = joyZone.getBoundingClientRect();
    var maxR = rect.width / 2 - 10;
    var dx = t.clientX - (rect.left + rect.width / 2);
    var dy = t.clientY - (rect.top + rect.height / 2);
    var d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    joyStick.style.transform = 'translate(' + dx + 'px, ' + dy + 'px)';
    touchInput.joyX = dx / maxR;
    touchInput.joyZ = dy / maxR;
  }

  var btnGas = document.getElementById('btn-gas');
  btnGas.addEventListener('touchstart', function (e) { e.preventDefault(); touchInput.gas = true; });
  btnGas.addEventListener('touchend', function () { touchInput.gas = false; });

  var btnBrake = document.getElementById('btn-brake');
  btnBrake.addEventListener('touchstart', function (e) { e.preventDefault(); touchInput.brake = true; });
  btnBrake.addEventListener('touchend', function () { touchInput.brake = false; });

  window.toggleVehicle = function () {
    if (!carState.mesh || interiorState.inside) return;
    var speedoPanel = document.getElementById('speedo-panel');
    if (carState.inCar) {
      carState.inCar = false;
      carState.speed = 0;
      player.visible = true;
      player.position.set(carState.mesh.position.x - 2.6, 0, carState.mesh.position.z);
      speedoPanel.style.display = 'none';
      document.getElementById('btn-car').innerText = 'СЕСТЬ';
    } else {
      if (player.position.distanceTo(carState.mesh.position) < 5.5) {
        carState.inCar = true;
        player.visible = false;
        speedoPanel.style.display = 'block';
        document.getElementById('ui-car-name').innerText = carState.data.name;
        document.getElementById('btn-car').innerText = 'ВЫЙТИ';
      }
    }
  };

  var currentPoi = null;
  var nearGasStation = null;

  window.triggerInteraction = function () {
    if (nearGasStation) {
      refuelCar(1200);
      return;
    }
    if (!currentPoi) return;
    if (currentPoi.type === 'job') {
      var job = DATA.jobs[currentPoi.jobId];
      var specialBtn = '';
      if (currentPoi.jobId === 'taxi') {
        specialBtn = '<button class="action-btn gold" style="width:100%; margin-top:6px;" onclick="location.href=\'taxi.html\'">🚕 Запустить спец-режим «Ночное Такси»</button>';
      }
      if (currentPoi.jobId === 'pilot') {
        specialBtn = '<button class="action-btn gold" style="width:100%; margin-top:6px;" onclick="location.href=\'airport.html\'">✈️ Войти в спец-режим «Аэропорт»</button>';
      }
      if (currentPoi.jobId === 'bus') {
        specialBtn = '<button class="action-btn gold" style="width:100%; margin-top:6px;" onclick="location.href=\'bus.html\'">🚌 Войти в спец-режим «Автобусное депо»</button>';
      }
      var html = '<div class="item-card" style="flex-direction:column; align-items:flex-start;">' +
        '<h4>Профессия: ' + job.title + '</h4>' +
        '<p>' + job.desc + '</p>' +
        '<p style="color:#4ade80; font-weight:700; margin-top:4px;">Оплата: от ' + job.basePay + ' ₽ за рейс</p>' +
        '<button class="action-btn green" style="width:100%; margin-top:10px;" onclick="startJobOrder(\'' + job.id + '\')">Взять рейс по мегаполису</button>' +
        specialBtn + '</div>';
      openCustomModal(currentPoi.name, html);
    } else if (currentPoi.type === 'shop_car') {
      openCarShop();
    } else if (currentPoi.type === 'shop_realty') {
      openRealtyShop();
    }
  };

  function updateHUD() {
    document.getElementById('ui-money').innerText = state.money.toLocaleString() + ' ₽';
    document.getElementById('ui-job').innerText = state.job;
    document.getElementById('ui-lvl').innerText = state.level;
    document.getElementById('ui-xp').innerText = state.xp + '/' + (state.level * 100);
    document.getElementById('ui-hunger').innerText = Math.round(state.hunger) + '%';
    document.getElementById('ui-fuel').innerText = Math.round(state.fuel) + '%';
    var fBar = document.getElementById('fuel-bar');
    if (fBar) fBar.style.width = Math.max(0, Math.min(100, state.fuel)) + '%';

    var nextQ = DATA.quests.find(function (q) { return !state.completedQuests.includes(q.id); });
    document.getElementById('ui-quest').innerText = nextQ
      ? ('🎯 ' + nextQ.title)
      : '🎯 Все стартовые квесты выполнены!';
  }
  updateHUD();

  // --- 6. ГЛАВНЫЙ ЦИКЛ ---
  var miniCanvas = document.getElementById('minimap-canvas');
  var miniCtx = miniCanvas.getContext('2d');
  var clock = new THREE.Clock();
  var hudSyncTimer = 0;

  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(clock.getDelta(), 0.05);
    var time = clock.getElapsedTime();

    WORLD.updateWorld(dt, time);
    worldObjects.poiMeshes.forEach(function (p) {
      p.beacon.rotation.y += dt * 2;
      p.beacon.position.y = 3.5 + Math.sin(time * 3) * 0.35;
    });

    // Постепенный расход сытости
    state.hunger = Math.max(10, state.hunger - dt * 0.12);
    hudSyncTimer += dt;
    if (hudSyncTimer > 1.5) {
      hudSyncTimer = 0;
      document.getElementById('ui-hunger').innerText = Math.round(state.hunger) + '%';
      document.getElementById('ui-fuel').innerText = Math.round(state.fuel) + '%';
      var fBar = document.getElementById('fuel-bar');
      if (fBar) fBar.style.width = Math.max(0, Math.min(100, state.fuel)) + '%';
    }

    var activePos = player.position;
    var activeRot = player.rotation.y;

    if (carState.inCar && carState.mesh && !interiorState.inside) {
      activePos = carState.mesh.position;
      activeRot = carState.mesh.rotation.y;

      var gas = keys['KeyW'] || keys['ArrowUp'] || touchInput.gas || touchInput.joyZ < -0.25;
      var brake = keys['KeyS'] || keys['ArrowDown'] || touchInput.brake || touchInput.joyZ > 0.25;
      var steerInput = touchInput.joyX;
      if (keys['KeyA'] || keys['ArrowLeft']) steerInput = -1;
      if (keys['KeyD'] || keys['ArrowRight']) steerInput = 1;

      var tune = state.carTune[carState.data.id] || {};
      var hasFuel = state.fuel > 0;
      var maxSpd = (hasFuel ? carState.data.maxSpeed : 14) * (tune.stage1 ? 1.25 : 1.0);
      var accel = (hasFuel ? carState.data.accel : 8) * (tune.stage1 ? 1.25 : 1.0);

      if (gas) {
        carState.speed = Math.min(maxSpd, carState.speed + accel * dt);
        if (hasFuel) state.fuel = Math.max(0, state.fuel - dt * 0.28);
      } else if (brake) {
        carState.speed = Math.max(-maxSpd * 0.4, carState.speed - accel * 1.4 * dt);
      } else {
        carState.speed *= Math.pow(0.28, dt);
        if (Math.abs(carState.speed) < 0.2) carState.speed = 0;
      }

      if (Math.abs(carState.speed) > 0.5) {
        var dir = carState.speed > 0 ? 1 : -1;
        carState.mesh.rotation.y -= steerInput * 2.1 * dt * dir;
      }

      var nextX = carState.mesh.position.x + Math.sin(carState.mesh.rotation.y) * carState.speed * dt;
      var nextZ = carState.mesh.position.z + Math.cos(carState.mesh.rotation.y) * carState.speed * dt;
      var half = DATA.worldHalfSize || 15000;

      if (Math.abs(nextX) < half && Math.abs(nextZ) < half && !WORLD.checkCollision(nextX, nextZ, 1.6)) {
        carState.mesh.position.x = nextX;
        carState.mesh.position.z = nextZ;
      } else {
        carState.speed = -carState.speed * 0.35;
      }

      carState.wheels.forEach(function (w) { w.rotation.x += carState.speed * dt * 1.8; });
      var speedKmh = Math.round(Math.abs(carState.speed) * 3.2);
      document.getElementById('speed-val').innerText = speedKmh;

      if (worldObjects.speedCameras) {
        for (var sc = 0; sc < worldObjects.speedCameras.length; sc++) {
          var cam = worldObjects.speedCameras[sc];
          if (cam.cooldown > 0) cam.cooldown -= dt;
          if (cam.cooldown <= 0 && Math.hypot(activePos.x - cam.x, activePos.z - cam.z) < 22 && speedKmh > cam.limitKmh) {
            cam.cooldown = 15;
            if (state.money >= 1500) {
              state.money -= 1500;
              saveGame();
            }
            document.getElementById('ui-quest').innerText = '📸 Штраф 1 500 ₽ за превышение (' + speedKmh + ' км/ч при лимите 130)!';
          }
        }
      }
    } else {
      var sprint = (keys['ShiftLeft'] || touchInput.gas) && state.hunger > 15;
      var walkSpeed = sprint ? 14 : 7;
      var mx = touchInput.joyX, mz = touchInput.joyZ;
      if (keys['KeyW'] || keys['ArrowUp']) mz -= 1;
      if (keys['KeyS'] || keys['ArrowDown']) mz += 1;
      if (keys['KeyA'] || keys['ArrowLeft']) mx -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) mx += 1;

      var len = Math.hypot(mx, mz);
      if (len > 0.08) {
        mx /= Math.max(len, 1);
        mz /= Math.max(len, 1);
        player.rotation.y = Math.atan2(mx, mz);
        var nx = player.position.x + mx * walkSpeed * dt;
        var nz = player.position.z + mz * walkSpeed * dt;

        if (interiorState.inside) {
          if (Math.abs(nx) < 10.5 && Math.abs(nz) < 8.5) {
            player.position.x = nx;
            player.position.z = nz;
          }
          if (Math.hypot(player.position.x, player.position.z - 7.5) < 2.0) {
            exitInterior();
          }
        } else {
          var half = DATA.worldHalfSize || 15000;
          if (Math.abs(nx) < half && Math.abs(nz) < half && !WORLD.checkCollision(nx, nz, 0.6)) {
            player.position.x = nx;
            player.position.z = nz;
          }
        }
        var swing = Math.sin(time * walkSpeed * 1.5) * 0.65;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.8;
        rightArm.rotation.x = swing * 0.8;
      } else {
        leftLeg.rotation.x = 0; rightLeg.rotation.x = 0;
        leftArm.rotation.x = 0; rightArm.rotation.x = 0;
      }
    }

    sunLight.position.set(activePos.x + 180, activePos.y + 340, activePos.z + 140);
    sunLight.target.position.copy(activePos);
    sunLight.target.updateMatrixWorld();

    if (carState.mesh && !interiorState.inside) {
      var dCar = player.position.distanceTo(carState.mesh.position);
      var btnCar = document.getElementById('btn-car');
      if (carState.inCar || dCar < 5.5) {
        btnCar.style.display = 'flex';
        btnCar.innerText = carState.inCar ? 'ВЫЙТИ' : 'СЕСТЬ';
      } else {
        btnCar.style.display = 'none';
      }
    }

    // Проверка близости к АЗС и POI
    currentPoi = null;
    nearGasStation = null;
    if (!interiorState.inside) {
      for (var g = 0; g < GAS_STATIONS.length; g++) {
        if (Math.hypot(activePos.x - GAS_STATIONS[g].x, activePos.z - GAS_STATIONS[g].z) < 16) {
          nearGasStation = GAS_STATIONS[g];
          break;
        }
      }
      if (!nearGasStation) {
        for (var j = 0; j < DATA.poi.length; j++) {
          var p = DATA.poi[j];
          if (Math.hypot(activePos.x - p.x, activePos.z - p.z) < 6.5) {
            currentPoi = p;
            break;
          }
        }
      }
    }

    var banner = document.getElementById('interact-banner');
    if (nearGasStation) {
      banner.style.display = 'block';
      banner.innerText = '⛽ Нажмите E: Заправить полный бак (1 200 ₽)';
    } else if (currentPoi) {
      banner.style.display = 'block';
      banner.innerText = 'Нажмите E: ' + currentPoi.name;
    } else {
      banner.style.display = 'none';
    }

    var gpsStrip = document.getElementById('gps-strip');
    if (navArrow.visible && !interiorState.inside) {
      navArrow.position.set(activePos.x, carState.inCar ? 3.5 : 3.0, activePos.z);
      navArrow.lookAt(activeOrder.targetX, navArrow.position.y, activeOrder.targetZ);

      var gpsDist = Math.round(Math.hypot(activePos.x - activeOrder.targetX, activePos.z - activeOrder.targetZ));
      gpsStrip.style.display = 'block';
      document.getElementById('ui-gps-name').innerText = activeOrder.targetName || 'Цель маршрута';
      document.getElementById('ui-gps-dist').innerText = gpsDist >= 1000
        ? ((gpsDist / 1000).toFixed(1) + ' км')
        : (gpsDist + ' м');

      if (gpsDist < 7.5) {
        if (activeOrder.active) completeOrderWithMinigame();
        else clearGpsTarget();
      }
    } else {
      gpsStrip.style.display = 'none';
    }

    if (interiorState.inside) {
      document.getElementById('ui-district').innerText = '🏠 Личные апартаменты (Подойдите к красному кольцу для выхода)';
    } else {
      var district = WORLD.getCurrentDistrict(activePos.x, activePos.z);
      document.getElementById('ui-district').innerText = '📍 ' + district.name;
      document.getElementById('ui-coords').innerText = 'X: ' + Math.round(activePos.x) + ' • Z: ' + Math.round(activePos.z);
      var targetObj = orderMarker.visible ? { visible: true, x: activeOrder.targetX, z: activeOrder.targetZ } : null;
      WORLD.drawMapCanvas(miniCtx, miniCanvas.width, miniCanvas.height, activePos.x, activePos.z, activeRot, targetObj, true);
    }

    var camDist = interiorState.inside ? 7.5 : (carState.inCar ? 14 : 10);
    var camHeight = interiorState.inside ? (activePos.y + 4.2) : (carState.inCar ? 6.8 : 6.0);
    var targetCam;
    if (carState.inCar && carState.mesh && !interiorState.inside) {
      var backX = activePos.x - Math.sin(carState.mesh.rotation.y) * camDist;
      var backZ = activePos.z - Math.cos(carState.mesh.rotation.y) * camDist;
      targetCam = new THREE.Vector3(backX, camHeight, backZ);
    } else {
      targetCam = new THREE.Vector3(activePos.x, camHeight, activePos.z + camDist);
    }
    camera.position.lerp(targetCam, 0.12);
    camera.lookAt(activePos.x, activePos.y + 1.5, activePos.z);

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener('resize', function () {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();
