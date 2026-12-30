(function () {
  const DATA = window.KIKLAUD_DATA;
  const WORLD = window.KIKLAUD_WORLD;

  const defaultState = {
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

  let state = Object.assign({}, defaultState, JSON.parse(localStorage.getItem('kiklaud_rp_save') || '{}'));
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

  // --- СЦЕНА, СВЕТ И НАСТРОЙКИ КАЧЕСТВА ГРАФИКИ ---
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7da2c4);
  scene.fog = new THREE.FogExp2(0x7da2c4, 0.0011);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.3, 1500);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  document.body.appendChild(renderer.domElement);

  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.9);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
  sunLight.position.set(220, 380, 160);
  sunLight.shadow.mapSize.set(2048, 2048);
  const d = 240;
  sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0004;
  scene.add(sunLight);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x93c5fd);
  const envTex = pmrem.fromScene(envScene).texture;

  function applyGraphicsQuality(q) {
    state.gfxQuality = q;
    if (q === 'low') {
      renderer.setPixelRatio(1.0);
      renderer.shadowMap.enabled = false;
      camera.far = 650;
      scene.environment = null;
    } else if (q === 'medium') {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      sunLight.castShadow = true;
      camera.far = 1100;
      scene.environment = envTex;
    } else {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2.0));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      sunLight.castShadow = true;
      camera.far = 1650;
      scene.environment = envTex;
    }
    camera.updateProjectionMatrix();
    saveGame();
  }
  applyGraphicsQuality(state.gfxQuality);

  const worldObjects = WORLD.build(scene);

  // --- ПЕРСОНАЖ И НАВИГАТОР ---
  const player = new THREE.Group();
  const jacketMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.7 });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 0.36), jacketMat);
  torso.position.y = 1.18; torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), skinMat);
  head.position.y = 1.85; head.castShadow = true;
  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.42), new THREE.MeshStandardMaterial({ color: 0x1e1b18 }));
  hair.position.y = 2.04;

  function makeLimb(w, h, d, mat, yOffset) {
    const pivot = new THREE.Group();
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.y = yOffset; mesh.castShadow = true;
    pivot.add(mesh);
    return pivot;
  }

  const leftLeg = makeLimb(0.25, 0.74, 0.28, pantsMat, -0.37); leftLeg.position.set(-0.18, 0.74, 0);
  const rightLeg = makeLimb(0.25, 0.74, 0.28, pantsMat, -0.37); rightLeg.position.set(0.18, 0.74, 0);
  const leftArm = makeLimb(0.2, 0.72, 0.22, jacketMat, -0.34); leftArm.position.set(-0.46, 1.56, 0);
  const rightArm = makeLimb(0.2, 0.72, 0.22, jacketMat, -0.34); rightArm.position.set(0.46, 1.56, 0);

  player.add(torso, head, hair, leftLeg, rightLeg, leftArm, rightArm);
  player.position.set(0, 0, 35);
  scene.add(player);

  const navArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.6, 1.5, 4),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.85 })
  );
  navArrow.rotation.x = Math.PI / 2;
  navArrow.visible = false;
  scene.add(navArrow);

  // --- МНОГОСОСТАВНОЙ АВТОМОБИЛЬ ---
  const carState = { mesh: null, data: null, inCar: false, speed: 0, wheels: [] };

  function buildCarMesh(carData) {
    const group = new THREE.Group();
    const isBus = carData.type === 'bus';
    const isSuv = carData.type === 'suv';

    const w = isBus ? 2.7 : 2.1;
    const h = isBus ? 1.55 : (isSuv ? 0.98 : 0.76);
    const l = isBus ? 8.6 : 4.7;

    const paintMat = new THREE.MeshPhysicalMaterial({ color: carData.color, roughness: 0.16, metalness: 0.75, clearcoat: 1.0 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: 0x090d16, roughness: 0.06, metalness: 0.92, clearcoat: 1.0 });
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.9 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), paintMat);
    chassis.position.y = h / 2 + 0.42; chassis.castShadow = true;
    group.add(chassis);

    const fBumper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.34, 0.25), bumperMat);
    fBumper.position.set(0, 0.52, l / 2 + 0.05);
    const rBumper = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.34, 0.25), bumperMat);
    rBumper.position.set(0, 0.52, -l / 2 - 0.05);
    group.add(fBumper, rBumper);

    const cabinH = isBus ? 1.35 : 0.66;
    const cabinL = isBus ? l * 0.92 : l * 0.54;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, cabinH, cabinL), glassMat);
    cabin.position.set(0, h + 0.42 + cabinH / 2 - 0.05, isBus ? 0 : -0.18);
    cabin.castShadow = true;
    group.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.1, cabinL * 0.95), paintMat);
    roof.position.set(0, h + 0.42 + cabinH - 0.02, isBus ? 0 : -0.18);
    group.add(roof);

    if (carData.type === 'taxi') {
      const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.22, 0.3),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.85 })
      );
      taxiSign.position.set(0, h + 0.42 + cabinH + 0.12, -0.15);
      group.add(taxiSign);
    }

    const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1 });
    const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.95 });
    [-w * 0.35, w * 0.35].forEach(lx => {
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.1), headMat); fl.position.set(lx, 0.82, l / 2 + 0.03);
      const rl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.1), tailMat); rl.position.set(lx, 0.86, -l / 2 - 0.03);
      group.add(fl, rl);
    });

    carState.wheels = [];
    const tireGeo = new THREE.CylinderGeometry(0.44, 0.44, 0.3, 14); tireGeo.rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.32, 10); rimGeo.rotateZ(Math.PI / 2);
    const zOffset = isBus ? 2.8 : 1.45;
    [[-w / 2 - 0.04, zOffset], [w / 2 + 0.04, zOffset], [-w / 2 - 0.04, -zOffset], [w / 2 + 0.04, -zOffset]].forEach(([wx, wz]) => {
      const wGroup = new THREE.Group();
      wGroup.add(new THREE.Mesh(tireGeo, bumperMat), new THREE.Mesh(rimGeo, rimMat));
      wGroup.position.set(wx, 0.44, wz);
      group.add(wGroup);
      carState.wheels.push(wGroup);
    });

    return group;
  }

  function spawnActiveCar(x, z, rotY = 0) {
    if (carState.mesh) scene.remove(carState.mesh);
    const carData = DATA.cars.find(c => c.id === state.activeCarId) || DATA.cars[0];
    carState.data = carData;
    carState.mesh = buildCarMesh(carData);
    carState.mesh.position.set(x, 0, z);
    carState.mesh.rotation.y = rotY;
    carState.speed = 0;
    scene.add(carState.mesh);
  }
  spawnActiveCar(10, 35, 0);

  // --- ЗАКАЗЫ И МИНИ-ИГРА ---
  const activeOrder = { active: false, jobId: null, targetX: 0, targetZ: 0, targetName: '', pay: 0, xp: 0 };
  const orderMarker = new THREE.Mesh(
    new THREE.CylinderGeometry(5.5, 5.5, 0.3, 24),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.9, transparent: true, opacity: 0.85 })
  );
  orderMarker.visible = false;
  scene.add(orderMarker);

  function startJobOrder(jobId) {
    const job = DATA.jobs[jobId];
    if (!job) return;
    state.job = job.title;
    state.jobId = jobId;

    const curPos = carState.inCar ? carState.mesh.position : player.position;
    const candidates = DATA.districts.filter(d => Math.hypot(d.x - curPos.x, d.z - curPos.z) > 1500);
    const dest = candidates[Math.floor(Math.random() * candidates.length)] || DATA.districts[0];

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

  function completeOrderWithMinigame() {
    activeOrder.active = false;
    orderMarker.visible = false;
    navArrow.visible = false;
    carState.speed = 0;

    openCustomModal('Завершение рейса — Интерактив', `
      <div class="item-card" style="flex-direction:column; align-items:flex-start;">
        <h4>Пункт прибытия: \${activeOrder.targetName}</h4>
        <p>Выполнить VIP-сервис при завершении заказа для максимальной премии?</p>
        <button class="action-btn green" style="width:100%; margin-top:8px;" onclick="finishOrderPay(1.5)">Выполнить (+50% бонус)</button>
        <button class="action-btn" style="width:100%; margin-top:6px;" onclick="finishOrderPay(1.0)">Стандартная сдача</button>
      </div>
    `);
  }

  window.finishOrderPay = function (mult) {
    const totalPay = Math.round(activeOrder.pay * mult);
    state.money += totalPay;
    state.xp += activeOrder.xp;
    state.karma = (state.karma || 0) + (mult > 1 ? 4 : 1);
    state.stats.jobsDone += 1;
    if (state.xp >= state.level * 100) { state.xp -= state.level * 100; state.level += 1; }
    checkQuests();
    saveGame();
    openCustomModal('Рейс выполнен!', `
      <div class="item-card" style="flex-direction:column; align-items:flex-start;">
        <h4 style="color:#4ade80;">+ totalPay.toLocaleString() ₽ и +{activeOrder.xp} XP</h4>
        <button class="action-btn green" style="width:100%; margin-top:8px;" onclick="startJobOrder('\${state.jobId}')">Взять следующий заказ</button>
        <button class="action-btn" style="width:100%; margin-top:6px;" onclick="closeModal()">Завершить</button>
      </div>
    `);
  };
  window.startJobOrder = startJobOrder;

  setInterval(() => {
    if (state.ownedRealty.length === 0) return;
    let inc = 0;
    state.ownedRealty.forEach(id => {
      const r = DATA.realty.find(x => x.id === id);
      if (r) inc += r.income;
    });
    if (inc > 0) { state.money += inc; saveGame(); }
  }, 30000);

  function checkQuests() {
    if (state.stats.jobsDone >= 1 && !state.completedQuests.includes('q1')) { state.completedQuests.push('q1'); state.money += 3000; state.xp += 50; }
    if (state.ownedCars.length >= 2 && !state.completedQuests.includes('q2')) { state.completedQuests.push('q2'); state.money += 5000; state.xp += 80; }
    if (state.ownedRealty.length >= 1 && !state.completedQuests.includes('q3')) { state.completedQuests.push('q3'); state.money += 10000; state.xp += 120; }
  }

  // --- СМАРТФОН, КАРТА 30x30 КМ И НАСТРОЙКИ ГРАФИКИ ---
  function openCustomModal(title, html) {
    document.getElementById('modal-title').innerText = title;
    document.getElementById('modal-body').innerHTML = html;
    document.getElementById('modal-overlay').style.display = 'flex';
  }
  window.closeModal = function () { document.getElementById('modal-overlay').style.display = 'none'; };

  window.openSettings = function () {
    const levels = [
      { id: 'low', name: 'Низкая (Максимум FPS)', desc: 'Без теней и отражений, дальность 650м.' },
      { id: 'medium', name: 'Высокая (Баланс)', desc: 'Тени, PBR-отражения, дальность 1100м.' },
      { id: 'ultra', name: 'Ультра RTX (Максимум)', desc: 'Мягкие тени 2048px, 2× сглаживание, обзор 1650м.' }
    ];
    const html = levels.map(l => {
      const isCur = state.gfxQuality === l.id;
      return `
        <div class="item-card">
          <div class="item-info">
            <h4>\${l.name}</h4>
            <p>\${l.desc}</p>
          </div>
          <button class="action-btn isCur ? 'green' : ''" onclick="setGfx('{l.id}')">
            \${isCur ? 'Активно' : 'Выбрать'}
          </button>
        </div>
      `;
    }).join('');
    openCustomModal('⚙️ Настройки графики', html);
  };
  window.setGfx = function (q) { applyGraphicsQuality(q); openSettings(); };

  window.openApp = function (app) {
    if (app === 'map') {
      let poiList = DATA.poi.map(p => `
        <div class="item-card">
          <div class="item-info">
            <h4>\${p.name}</h4>
            <p>Район: \${p.district}</p>
          </div>
          <button class="action-btn" onclick="setGpsTarget(\${p.x}, p.z, '{p.name}')">Маршрут</button>
        </div>
      `).join('');

      openCustomModal('🗺️ Карта Мегаполиса 30×30 км', `
        <canvas id="bigmap-canvas" width="400" height="250"></canvas>
        <p style="font-size:11px; color:#94a3b8; text-align:center;">Нажмите в любую точку карты для прокладки GPS</p>
        \${poiList}
      `);

      setTimeout(() => {
        const bigCanvas = document.getElementById('bigmap-canvas');
        if (!bigCanvas) return;
        const bCtx = bigCanvas.getContext('2d');
        const activePos = carState.inCar ? carState.mesh.position : player.position;
        const activeRot = carState.inCar ? carState.mesh.rotation.y : player.rotation.y;
        const targetObj = orderMarker.visible ? { visible: true, x: activeOrder.targetX, z: activeOrder.targetZ } : null;

        WORLD.drawMapCanvas(bCtx, bigCanvas.width, bigCanvas.height, activePos.x, activePos.z, activeRot, targetObj, false);

        bigCanvas.onclick = function (e) {
          const rect = bigCanvas.getBoundingClientRect();
          const clickX = (e.clientX - rect.left) / rect.width;
          const clickY = (e.clientY - rect.top) / rect.height;
          const half = DATA.worldHalfSize || 15000;
          const wx = Math.round((clickX - 0.5) * half * 2);
          const wz = Math.round((clickY - 0.5) * half * 2);
          setGpsTarget(wx, wz, `Точка (wx, {wz})`);
        };
      }, 30);

    } else if (app === 'phone') {
      const car = DATA.cars.find(c => c.id === state.activeCarId) || DATA.cars[0];
      openCustomModal('📱 Смартфон Kiklaud OS', `
        <div class="item-card">
          <div class="item-info">
            <h4>🚗 Вызов авто: \${car.name}</h4>
            <p>Доставить вашу машину к текущей позиции</p>
          </div>
          <button class="action-btn green" onclick="callMyCar()">Вызвать</button>
        </div>
        <div class="item-card">
          <div class="item-info">
            <h4>⚙️ Качество графики (\${state.gfxQuality.toUpperCase()})</h4>
            <p>Настройка теней, дальности и отражений RTX</p>
          </div>
          <button class="action-btn" onclick="openSettings()">Настроить</button>
        </div>
        <div class="item-card">
          <div class="item-info">
            <h4>🚕 Режим «Ночное Такси»</h4>
            <p>Запустить симулятор такси с трафиком</p>
          </div>
          <button class="action-btn gold" onclick="location.href='taxi.html'">Запуск</button>
        </div>
        <div class="item-card">
          <div class="item-info">
            <h4>✈️ Режим «Аэропорт Внуково-Киклауд»</h4>
            <p>Работа на перроне и VIP-трансферы</p>
          </div>
          <button class="action-btn gold" onclick="location.href='airport.html'">Запуск</button>
        </div>
        <div class="item-card">
          <div class="item-info">
            <h4>🏢 Моя недвижимость (\${state.ownedRealty.length})</h4>
            <p>Пассивный доход каждые 30 секунд</p>
          </div>
          <button class="action-btn" onclick="openRealtyShop()">Открыть</button>
        </div>
      `);
    } else if (app === 'bp') {
      let html = DATA.battlePass.map(b => {
        const unlocked = state.level >= b.lvl;
        const claimed = state.claimedBp.includes(b.lvl);
        return `
          <div class="item-card">
            <div class="item-info">
              <h4>Уровень b.lvl: {b.title}</h4>
              <p>Награда: \${b.reward}</p>
            </div>
            <button class="action-btn \${claimed ? '' : 'gold'}" \({!unlocked \vert{}\vert{} claimed ? 'disabled' : ''} onclick="claimBp(\){b.lvl})">
              \${claimed ? 'Получено' : (unlocked ? 'Забрать' : 'Нужен ' + b.lvl + ' ур.')}
            </button>
          </div>
        `;
      }).join('');
      openCustomModal('🏆 Сезонный Battle Pass', html);
    }
  };

  window.callMyCar = function () {
    if (carState.inCar) toggleVehicle();
    spawnActiveCar(player.position.x + 5, player.position.z + 4, player.rotation.y);
    closeModal();
  };

  window.setGpsTarget = function (x, z, name) {
    activeOrder.active = false;
    activeOrder.targetX = x; activeOrder.targetZ = z; activeOrder.targetName = name;
    orderMarker.position.set(x, 0.15, z);
    orderMarker.visible = true;
    navArrow.visible = true;
    closeModal();
  };

  window.claimBp = function (lvl) {
    const item = DATA.battlePass.find(b => b.lvl === lvl);
    if (!item || state.claimedBp.includes(lvl) || state.level < lvl) return;
    state.claimedBp.push(lvl);
    state.money += item.money;
    saveGame();
    openApp('bp');
  };

  window.openCarShop = function () {
    let html = DATA.cars.map(c => {
      const owned = state.ownedCars.includes(c.id);
      const isSelected = state.activeCarId === c.id;
      return `
        <div class="item-card">
          <div class="item-info">
            <h4>\${c.name}</h4>
            <p>Макс. скорость: Math.round(c.maxSpeed * 3.2) км/ч • Цена: {c.price.toLocaleString()} ₽</p>
          </div>
          <button class="action-btn owned ? 'green' : ''" onclick="buyOrSelectCar('{c.id}')">
            \${isSelected ? 'Выбрана' : (owned ? 'Взять' : 'Купить')}
          </button>
        </div>
      `;
    }).join('');
    openCustomModal('🚘 Автосалон «Киклауд Моторс»', html);
  };

  window.buyOrSelectCar = function (carId) {
    const car = DATA.cars.find(c => c.id === carId);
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
    let html = DATA.realty.map(r => {
      const owned = state.ownedRealty.includes(r.id);
      return `
        <div class="item-card">
          <div class="item-info">
            <h4>r.name ({r.category})</h4>
            <p>Доход: +r.income ₽/30с • Цена: {r.price.toLocaleString()} ₽</p>
          </div>
          <button class="action-btn \${owned ? '' : 'gold'}" owned ? 'disabled' : '' onclick="buyRealty('{r.id}')">
            \${owned ? 'Куплено' : 'Купить'}
          </button>
        </div>
      `;
    }).join('');
    openCustomModal('🏢 Недвижимость Мегаполиса', html);
  };

  window.buyRealty = function (rId) {
    const item = DATA.realty.find(r => r.id === rId);
    if (!item || state.ownedRealty.includes(rId)) return;
    if (state.money < item.price) return alert('Недостаточно средств!');
    state.money -= item.price;
    state.ownedRealty.push(rId);
    checkQuests();
    saveGame();
    openRealtyShop();
  };

  // --- УПРАВЛЕНИЕ ---
  const keys = {};
  const touchInput = { joyX: 0, joyZ: 0, gas: false, brake: false };

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'KeyE') triggerInteraction();
    if (e.code === 'KeyF') toggleVehicle();
  });
  window.addEventListener('keyup', e => keys[e.code] = false);

  const joyZone = document.getElementById('joystick-zone');
  const joyStick = document.getElementById('joystick-stick');
  let joyId = null;

  joyZone.addEventListener('touchstart', e => { e.preventDefault(); joyId = e.changedTouches[0].identifier; moveJoy(e.changedTouches[0]); }, { passive: false });
  joyZone.addEventListener('touchmove', e => { e.preventDefault(); for (let t of e.changedTouches) if (t.identifier === joyId) moveJoy(t); }, { passive: false });
  const endJoy = e => {
    for (let t of e.changedTouches) {
      if (t.identifier === joyId) { joyId = null; touchInput.joyX = 0; touchInput.joyZ = 0; joyStick.style.transform = 'translate(0px, 0px)'; }
    }
  };
  joyZone.addEventListener('touchend', endJoy);
  joyZone.addEventListener('touchcancel', endJoy);

    function moveJoy(t) {
    const rect = joyZone.getBoundingClientRect();
    const maxR = rect.width / 2 - 10;
    let dx = t.clientX - (rect.left + rect.width / 2);
    let dy = t.clientY - (rect.top + rect.height / 2);
    const d = Math.hypot(dx, dy);
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
    touchInput.joyX = dx / maxR;
    touchInput.joyZ = dy / maxR;
  }

  const btnGas = document.getElementById('btn-gas');
  btnGas.addEventListener('touchstart', e => { e.preventDefault(); touchInput.gas = true; });
  btnGas.addEventListener('touchend', () => { touchInput.gas = false; });

  const btnBrake = document.getElementById('btn-brake');
  btnBrake.addEventListener('touchstart', e => { e.preventDefault(); touchInput.brake = true; });
  btnBrake.addEventListener('touchend', () => { touchInput.brake = false; });

  window.toggleVehicle = function () {
    if (!carState.mesh) return;
    if (carState.inCar) {
      carState.inCar = false;
      carState.speed = 0;
      player.visible = true;
      player.position.set(carState.mesh.position.x - 2.6, 0, carState.mesh.position.z);
      document.getElementById('speedo').style.display = 'none';
      document.getElementById('btn-car').innerText = 'СЕСТЬ';
    } else {
      if (player.position.distanceTo(carState.mesh.position) < 5.5) {
        carState.inCar = true;
        player.visible = false;
        document.getElementById('speedo').style.display = 'block';
        document.getElementById('btn-car').innerText = 'ВЫЙТИ';
      }
    }
  };

  let currentPoi = null;
  window.triggerInteraction = function () {
    if (!currentPoi) return;
    if (currentPoi.type === 'job') {
      const job = DATA.jobs[currentPoi.jobId];
      let specialBtn = '';
      if (currentPoi.jobId === 'taxi') {
        specialBtn = `<button class="action-btn gold" style="width:100%; margin-top:6px;" onclick="location.href='taxi.html'">🚕 Запустить спец-режим «Ночное Такси»</button>`;
      }
      if (currentPoi.jobId === 'pilot') {
        specialBtn = `<button class="action-btn gold" style="width:100%; margin-top:6px;" onclick="location.href='airport.html'">✈️ Войти в спец-режим «Аэропорт»</button>`;
      }

      openCustomModal(currentPoi.name, `
        <div class="item-card" style="flex-direction:column; align-items:flex-start;">
          <h4>Профессия: ${job.title}</h4>
          <p>${job.desc}</p>
          <p style="color:#4ade80; font-weight:700; margin-top:4px;">Оплата: от ${job.basePay} ₽ за рейс</p>
          <button class="action-btn green" style="width:100%; margin-top:10px;" onclick="startJobOrder('${job.id}')">Взять рейс по мегаполису</button>
          ${specialBtn}
        </div>
      `);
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
    document.getElementById('ui-xp').innerText = `${state.xp}/${state.level * 100}`;

    const nextQ = DATA.quests.find(q => !state.completedQuests.includes(q.id));
    document.getElementById('ui-quest').innerText = nextQ
      ? `🎯 ${nextQ.title}`
      : '🎯 Все стартовые квесты выполнены!';
  }
  updateHUD();

  // --- ГЛАВНЫЙ ЦИКЛ ---
  const miniCanvas = document.getElementById('minimap-canvas');
  const miniCtx = miniCanvas.getContext('2d');
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.getElapsedTime();

    WORLD.updatePedestrians(dt, time);
    worldObjects.poiMeshes.forEach(p => {
      p.beacon.rotation.y += dt * 2;
      p.beacon.position.y = 3.5 + Math.sin(time * 3) * 0.35;
    });

    let activePos = player.position;
    let activeRot = player.rotation.y;

    if (carState.inCar && carState.mesh) {
      activePos = carState.mesh.position;
      activeRot = carState.mesh.rotation.y;

      const gas = keys['KeyW'] || touchInput.gas || touchInput.joyZ < -0.25;
      const brake = keys['KeyS'] || touchInput.brake || touchInput.joyZ > 0.25;
      let steerInput = touchInput.joyX;
      if (keys['KeyA']) steerInput = -1;
      if (keys['KeyD']) steerInput = 1;

      const maxSpd = carState.data.maxSpeed;
      const accel = carState.data.accel;

      if (gas) {
        carState.speed = Math.min(maxSpd, carState.speed + accel * dt);
      } else if (brake) {
        carState.speed = Math.max(-maxSpd * 0.4, carState.speed - accel * 1.4 * dt);
      } else {
        carState.speed *= Math.pow(0.28, dt);
        if (Math.abs(carState.speed) < 0.2) carState.speed = 0;
      }

      if (Math.abs(carState.speed) > 0.5) {
        const dir = carState.speed > 0 ? 1 : -1;
        carState.mesh.rotation.y -= steerInput * 2.1 * dt * dir;
      }

      const nextX = carState.mesh.position.x + Math.sin(carState.mesh.rotation.y) * carState.speed * dt;
      const nextZ = carState.mesh.position.z + Math.cos(carState.mesh.rotation.y) * carState.speed * dt;
      const half = DATA.worldHalfSize || 15000;

      if (Math.abs(nextX) < half && Math.abs(nextZ) < half && !WORLD.checkCollision(nextX, nextZ, 1.6)) {
        carState.mesh.position.x = nextX;
        carState.mesh.position.z = nextZ;
      } else {
        carState.speed = -carState.speed * 0.35;
      }

      carState.wheels.forEach(w => { w.rotation.x += carState.speed * dt * 1.8; });
      document.getElementById('speed-val').innerText = Math.round(Math.abs(carState.speed) * 3.2);
    } else {
      const sprint = keys['ShiftLeft'] || touchInput.gas;
      const walkSpeed = sprint ? 14 : 7;
      let mx = touchInput.joyX, mz = touchInput.joyZ;
      if (keys['KeyW']) mz -= 1;
      if (keys['KeyS']) mz += 1;
      if (keys['KeyA']) mx -= 1;
      if (keys['KeyD']) mx += 1;

      const len = Math.hypot(mx, mz);
      if (len > 0.08) {
        mx /= Math.max(len, 1);
        mz /= Math.max(len, 1);
        player.rotation.y = Math.atan2(mx, mz);
        const nx = player.position.x + mx * walkSpeed * dt;
        const nz = player.position.z + mz * walkSpeed * dt;
        const half = DATA.worldHalfSize || 15000;

        if (Math.abs(nx) < half && Math.abs(nz) < half && !WORLD.checkCollision(nx, nz, 0.6)) {
          player.position.x = nx;
          player.position.z = nz;
        }
        const swing = Math.sin(time * walkSpeed * 1.5) * 0.65;
        leftLeg.rotation.x = swing;
        rightLeg.rotation.x = -swing;
        leftArm.rotation.x = -swing * 0.8;
        rightArm.rotation.x = swing * 0.8;
      } else {
        leftLeg.rotation.x = 0; rightLeg.rotation.x = 0;
        leftArm.rotation.x = 0; rightArm.rotation.x = 0;
      }
    }

    // Движение источника теней за игроком по всем 30 км
    sunLight.position.set(activePos.x + 180, 340, activePos.z + 140);
    sunLight.target.position.copy(activePos);
    sunLight.target.updateMatrixWorld();

    if (carState.mesh) {
      const dCar = player.position.distanceTo(carState.mesh.position);
      const btnCar = document.getElementById('btn-car');
      if (carState.inCar || dCar < 5.5) {
        btnCar.style.display = 'flex';
        btnCar.innerText = carState.inCar ? 'ВЫЙТИ' : 'СЕСТЬ';
      } else {
        btnCar.style.display = 'none';
      }
    }

    currentPoi = null;
    for (const p of DATA.poi) {
      if (Math.hypot(activePos.x - p.x, activePos.z - p.z) < 6.5) {
        currentPoi = p;
        break;
      }
    }
    const banner = document.getElementById('interact-banner');
    if (currentPoi) {
      banner.style.display = 'block';
      banner.innerText = `Открыть: ${currentPoi.name}`;
    } else {
      banner.style.display = 'none';
    }

    if (navArrow.visible) {
      navArrow.position.set(activePos.x, carState.inCar ? 3.5 : 3.0, activePos.z);
      navArrow.lookAt(activeOrder.targetX, navArrow.position.y, activeOrder.targetZ);

      if (Math.hypot(activePos.x - activeOrder.targetX, activePos.z - activeOrder.targetZ) < 7.0) {
        if (activeOrder.active) completeOrderWithMinigame();
        else { navArrow.visible = false; orderMarker.visible = false; }
      }
    }

    const district = WORLD.getCurrentDistrict(activePos.x, activePos.z);
    document.getElementById('ui-district').innerText = `📍 ${district.name}`;

    const targetObj = orderMarker.visible ? { visible: true, x: activeOrder.targetX, z: activeOrder.targetZ } : null;
    WORLD.drawMapCanvas(miniCtx, miniCanvas.width, miniCanvas.height, activePos.x, activePos.z, activeRot, targetObj, true);

    const camDist = carState.inCar ? 14 : 10;
    const camHeight = carState.inCar ? 6.8 : 6.0;
    let targetCam;
    if (carState.inCar && carState.mesh) {
      const backX = activePos.x - Math.sin(carState.mesh.rotation.y) * camDist;
      const backZ = activePos.z - Math.cos(carState.mesh.rotation.y) * camDist;
      targetCam = new THREE.Vector3(backX, camHeight, backZ);
    } else {
      targetCam = new THREE.Vector3(activePos.x, camHeight, activePos.z + camDist);
    }
    camera.position.lerp(targetCam, 0.12);
    camera.lookAt(activePos.x, 1.5, activePos.z);

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();
 
      
