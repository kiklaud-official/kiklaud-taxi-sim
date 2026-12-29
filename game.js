(function () {
  const DATA = window.KIKLAUD_DATA;
  const WORLD = window.KIKLAUD_WORLD;

  // --- 1. СОСТОЯНИЕ ИГРОКА И АВТОСОХРАНЕНИЕ ---
  const defaultState = {
    money: 15000,
    level: 1,
    xp: 0,
    job: 'Гражданин',
    jobId: null,
    ownedCars: ['lada_vesta'], // Стартовая Vesta уже в гараже
    activeCarId: 'lada_vesta',
    ownedRealty: [],
    completedQuests: [],
    claimedBp: [],
    stats: { jobsDone: 0 }
  };

  let state = Object.assign({}, defaultState, JSON.parse(localStorage.getItem('kiklaud_rp_save') || '{}'));
  function saveGame() {
    localStorage.setItem('kiklaud_rp_save', JSON.stringify(state));
    updateHUD();
  }

  // --- 2. НАСТРОЙКА СЦЕНЫ, КАМЕРЫ И РЕНДЕРА ---
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x7da2c4);
  scene.fog = new THREE.FogExp2(0x7da2c4, 0.0045);

  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.2, 420);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  document.body.appendChild(renderer.domElement);

  // Освещение
  const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.85);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
  sunLight.position.set(60, 110, 40);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  const d = 80;
  sunLight.shadow.camera.left = -d; sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d; sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Строим 5 городов из world.js
  const worldObjects = WORLD.build(scene);

  // --- 3. ПЕРСОНАЖ И 3D-НАВИГАТОР ---
  const player = new THREE.Group();
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.88, 0.36), new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 }));
  torso.position.y = 1.15; torso.castShadow = true;
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 0.4), new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.6 }));
  head.position.y = 1.82; head.castShadow = true;
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.75, 0.28), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  leftLeg.position.set(-0.18, 0.38, 0); leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.75, 0.28), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
  rightLeg.position.set(0.18, 0.38, 0); rightLeg.castShadow = true;
  player.add(torso, head, leftLeg, rightLeg);
  player.position.set(0, 0, 12);
  scene.add(player);

  // 3D-стрелка маршрута над игроком
  const navArrow = new THREE.Mesh(
    new THREE.ConeGeometry(0.45, 1.2, 4),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.8 })
  );
  navArrow.rotation.x = Math.PI / 2;
  navArrow.visible = false;
  scene.add(navArrow);

  // --- 4. ДЕТАЛИЗИРОВАННЫЙ 3D-АВТОМОБИЛЬ ---
  const carState = {
    mesh: null,
    data: null,
    inCar: false,
    speed: 0,
    steer: 0,
    wheels: []
  };

  function buildCarMesh(carData) {
    const group = new THREE.Group();
    const isBus = carData.type === 'bus';
    const isSuv = carData.type === 'suv';

    const w = isBus ? 2.6 : 2.05;
    const h = isBus ? 1.5 : (isSuv ? 0.95 : 0.75);
    const l = isBus ? 8.2 : 4.5;

    const paintMat = new THREE.MeshStandardMaterial({ color: carData.color, roughness: 0.22, metalness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.1, metalness: 0.9 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 });

    // Нижний кузов
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), paintMat);
    chassis.position.y = h / 2 + 0.42;
    chassis.castShadow = true;
    group.add(chassis);

    // Кабина / салон со стёклами
    const cabinH = isBus ? 1.3 : 0.68;
    const cabinL = isBus ? l * 0.92 : l * 0.56;
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, cabinH, cabinL), glassMat);
    cabin.position.set(0, h + 0.42 + cabinH / 2 - 0.05, isBus ? 0 : -0.15);
    cabin.castShadow = true;
    group.add(cabin);

    // Крыша в цвет кузова
    const roof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.1, cabinL * 0.96), paintMat);
    roof.position.set(0, h + 0.42 + cabinH - 0.02, isBus ? 0 : -0.15);
    group.add(roof);

    // Шашечки такси для K5
    if (carData.id === 'kia_k5') {
      const taxiSign = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.22, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.7 })
      );
      taxiSign.position.set(0, h + 0.42 + cabinH + 0.12, -0.1);
      group.add(taxiSign);
    }

    // Фары (передние белые, задние красные)
    const headLightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xe0f2fe, emissiveIntensity: 1 });
    const tailLightMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.9 });
    [-w * 0.34, w * 0.34].forEach(lx => {
      const fl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), headLightMat);
      fl.position.set(lx, 0.78, l / 2 + 0.02);
      const rl = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.2, 0.1), tailLightMat);
      rl.position.set(lx, 0.82, -l / 2 - 0.02);
      group.add(fl, rl);
    });

    // 4 колеса
    carState.wheels = [];
    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 14);
    wheelGeo.rotateZ(Math.PI / 2);
    const zOffset = isBus ? 2.7 : 1.38;
    [
      [-w / 2 - 0.05, zOffset], [w / 2 + 0.05, zOffset],
      [-w / 2 - 0.05, -zOffset], [w / 2 + 0.05, -zOffset]
    ].forEach(([wx, wz]) => {
      const wheel = new THREE.Mesh(wheelGeo, darkMat);
      wheel.position.set(wx, 0.42, wz);
      wheel.castShadow = true;
      group.add(wheel);
      carState.wheels.push(wheel);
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

  // Спавним стартовую машину рядом с игроком
  spawnActiveCar(6, 12, 0);

  // --- 5. СИСТЕМА РАБОЧИХ ЗАКАЗОВ И МИНИ-ИГР ---
  const activeOrder = {
    active: false,
    jobId: null,
    targetX: 0,
    targetZ: 0,
    targetName: '',
    pay: 0,
    xp: 0,
    marker: null
  };

  const orderMarker = new THREE.Mesh(
    new THREE.CylinderGeometry(3.2, 3.2, 0.25, 24),
    new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x16a34a, emissiveIntensity: 0.85, transparent: true, opacity: 0.85 })
  );
  orderMarker.visible = false;
  scene.add(orderMarker);

  function startJobOrder(jobId) {
    const job = DATA.jobs[jobId];
    if (!job) return;
    state.job = job.title;
    state.jobId = jobId;

    // Выбираем случайную точку назначения в другом районе
    const curPos = carState.inCar ? carState.mesh.position : player.position;
    const candidates = DATA.districts.filter(d => Math.hypot(d.x - curPos.x, d.z - curPos.z) > 80);
    const dest = candidates[Math.floor(Math.random() * candidates.length)] || DATA.districts[0];

    activeOrder.active = true;
    activeOrder.jobId = jobId;
    activeOrder.targetX = dest.x + (Math.random() * 24 - 12);
    activeOrder.targetZ = dest.z + (Math.random() * 24 - 12);
    activeOrder.targetName = dest.name;
    activeOrder.pay = job.basePay + Math.floor(Math.random() * 800);
    activeOrder.xp = job.xp;

    orderMarker.position.set(activeOrder.targetX, 0.12, activeOrder.targetZ);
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

    // Эксклюзивная мини-игра при завершении заказа (дает бонус к оплате)
    const scenarios = {
      taxi: { q: 'Пассажир просит включить музыку и климат-контроль. Как поступите?', a: 'Включить Lo-Fi и 21°C (+50% чаевые)', b: 'Ехать в тишине (обычная оплата)' },
      bus: { q: 'Подъезд к остановочному павильону. Выполнить плавное торможение?', a: 'Плавный подъезд к бордюру (+40% премия)', b: 'Резкая остановка (стандарт)' },
      courier: { q: 'Клиент просит бесконтактную доставку и фотоотчёт у двери.', a: 'Сделать фото в приложении (+45% бонус)', b: 'Просто оставить у двери' },
      pilot: { q: 'VIP-гость спешит на рейс! Помочь с багажом до терминала?', a: 'Проводить до стойки VIP (+60% бонус)', b: 'Высадить у входа' }
    };
    const sc = scenarios[activeOrder.jobId] || scenarios.courier;

    openCustomModal('Завершение рейса — Интерактив', `
      <div class="item-card" style="flex-direction:column; align-items:flex-start;">
        <h4>Вы прибыли в: ${activeOrder.targetName}</h4>
        <p>${sc.q}</p>
        <button class="action-btn green" style="width:100%; margin-top:8px;" onclick="finishOrderPay(1.5)">${sc.a}</button>
        <button class="action-btn" style="width:100%; margin-top:6px;" onclick="finishOrderPay(1.0)">${sc.b}</button>
      </div>
    `);
  }

  window.finishOrderPay = function (mult) {
    const totalPay = Math.round(activeOrder.pay * mult);
    state.money += totalPay;
    state.xp += activeOrder.xp;
    state.stats.jobsDone += 1;

    if (state.xp >= state.level * 100) {
      state.xp -= state.level * 100;
      state.level += 1;
    }
    checkQuests();
    saveGame();
    openCustomModal('Рейс успешно выполнен!', `
      <div class="item-card" style="flex-direction:column; align-items:flex-start;">
        <h4 style="color:#4ade80;">+ ${totalPay.toLocaleString()} ₽ и +${activeOrder.xp} XP</h4>
        <p>Хотите сразу взять следующий заказ по профессии «${state.job}»?</p>
        <button class="action-btn green" style="width:100%; margin-top:8px;" onclick="takeNextOrder()">Взять следующий заказ</button>
        <button class="action-btn" style="width:100%; margin-top:6px;" onclick="closeModal()">Завершить смену</button>
      </div>
    `);
  };

  window.takeNextOrder = function () {
    startJobOrder(state.jobId);
  };

  // --- 6. ПАССИВНЫЙ ДОХОД ОТ КВАРТИР И ОФИСОВ (КАЖДЫЕ 30 СЕК) ---
  setInterval(() => {
    if (state.ownedRealty.length === 0) return;
    let totalIncome = 0;
    state.ownedRealty.forEach(rId => {
      const item = DATA.realty.find(r => r.id === rId);
      if (item) totalIncome += item.income;
    });
    if (totalIncome > 0) {
      state.money += totalIncome;
      saveGame();
    }
  }, 30000);

  // --- 7. КВЕСТЫ, МАГАЗИНЫ, СМАРТФОН И BATTLE PASS ---
  function checkQuests() {
    if (state.stats.jobsDone >= 1 && !state.completedQuests.includes('q1')) {
      state.completedQuests.push('q1');
      state.money += 3000; state.xp += 50;
    }
    if (state.ownedCars.length >= 2 && !state.completedQuests.includes('q2')) {
      state.completedQuests.push('q2');
      state.money += 5000; state.xp += 80;
    }
    if (state.ownedRealty.length >= 1 && !state.completedQuests.includes('q3')) {
      state.completedQuests.push('q3');
      state.money += 10000; state.xp += 120;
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

  window.openApp = function (app) {
    if (app === 'phone') {
      const car = DATA.cars.find(c => c.id === state.activeCarId) || DATA.cars[0];
      let html = `
        <div class="item-card">
          <div class="item-info">
            <h4>🚗 Вызов личного авто: ${car.name}</h4>
            <p>Доставить машину прямо к вашей текущей позиции</p>
          </div>
          <button class="action-btn green" onclick="callMyCar()">Вызвать</button>
        </div>
        <div class="item-card">
          <div class="item-info">
            <h4>💼 Удалённая биржа заказов</h4>
            <p>Взять заказ курьера или такси со смартфона</p>
          </div>
          <button class="action-btn" onclick="startFromPhone()">Заказ</button>
        </div>
        <div class="item-card">
          <div class="item-info">
            <h4>🏢 Моя недвижимость (${state.ownedRealty.length})</h4>
            <p>Квартиры и офисы приносят доход каждые 30 сек</p>
          </div>
          <button class="action-btn gold" onclick="openRealtyShop()">Список</button>
        </div>
      `;
      openCustomModal('📱 Смартфон Kiklaud OS', html);
    } else if (app === 'bp') {
      let html = DATA.battlePass.map(b => {
        const unlocked = state.level >= b.lvl;
        const claimed = state.claimedBp.includes(b.lvl);
        return `
          <div class="item-card">
            <div class="item-info">
              <h4>Уровень ${b.lvl}: ${b.title}</h4>
              <p>Награда: ${b.reward}</p>
            </div>
            <button class="action-btn ${claimed ? '' : 'gold'}" ${!unlocked || claimed ? 'disabled' : ''} onclick="claimBp(${b.lvl})">
              ${claimed ? 'Получено' : (unlocked ? 'Забрать' : 'Нужен ' + b.lvl + ' ур.')}
            </button>
          </div>
        `;
      }).join('');
      openCustomModal('🏆 Сезонный Battle Pass', html);
    } else if (app === 'gps') {
      let html = DATA.poi.map(p => `
        <div class="item-card">
          <div class="item-info">
            <h4>${p.name}</h4>
            <p>Район: ${p.district}</p>
          </div>
          <button class="action-btn" onclick="setGpsTarget(${p.x}, ${p.z}, '${p.name}')">Маршрут</button>
        </div>
      `).join('');
      openCustomModal('🧭 Навигатор по 5 городам', html);
    }
  };

  window.callMyCar = function () {
    if (carState.inCar) toggleVehicle();
    spawnActiveCar(player.position.x + 3.5, player.position.z + 2, player.rotation.y);
    closeModal();
  };

  window.startFromPhone = function () {
    startJobOrder(state.jobId || 'courier');
  };

  window.setGpsTarget = function (x, z, name) {
    activeOrder.active = false;
    activeOrder.targetX = x;
    activeOrder.targetZ = z;
    activeOrder.targetName = name;
    orderMarker.position.set(x, 0.12, z);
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
            <h4>${c.name}</h4>
            <p>Макс. скорость: ${c.maxSpeed * 3} км/ч • Цена: ${c.price.toLocaleString()} ₽</p>
          </div>
          <button class="action-btn ${owned ? 'green' : ''}" onclick="buyOrSelectCar('${c.id}')">
            ${isSelected ? 'Выбрана' : (owned ? 'Взять' : 'Купить')}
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
    spawnActiveCar(player.position.x + 5, player.position.z + 4, 0);
    openCarShop();
  };

  window.openRealtyShop = function () {
    let html = DATA.realty.map(r => {
      const owned = state.ownedRealty.includes(r.id);
      return `
        <div class="item-card">
          <div class="item-info">
            <h4>${r.name} (${r.category})</h4>
            <p>Доход: +${r.income} ₽/30с • Цена: ${r.price.toLocaleString()} ₽</p>
          </div>
          <button class="action-btn ${owned ? '' : 'gold'}" ${owned ? 'disabled' : ''} onclick="buyRealty('${r.id}')">
            ${owned ? 'В собственности' : 'Купить'}
          </button>
        </div>
      `;
    }).join('');
    openCustomModal('🏢 Квартиры и Офисы Киклауд-Сити', html);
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

  // --- 8. УПРАВЛЕНИЕ (КЛАВИАТУРА + СЕНСОРНЫЙ ЭКРАН) ---
  const keys = {};
  const touchInput = { joyX: 0, joyZ: 0, gas: false, brake: false };

  window.addEventListener('keydown', e => {
    keys[e.code] = true;
    if (e.code === 'KeyE') triggerInteraction();
    if (e.code === 'KeyF') toggleVehicle();
  });
  window.addEventListener('keyup', e => keys[e.code] = false);

  // Джойстик
  const joyZone = document.getElementById('joystick-zone');
  const joyStick = document.getElementById('joystick-stick');
  let joyId = null;

  joyZone.addEventListener('touchstart', e => {
    e.preventDefault();
    joyId = e.changedTouches[0].identifier;
    moveJoy(e.changedTouches[0]);
  }, { passive: false });

  joyZone.addEventListener('touchmove', e => {
    e.preventDefault();
    for (let t of e.changedTouches) if (t.identifier === joyId) moveJoy(t);
  }, { passive: false });

  const endJoy = e => {
    for (let t of e.changedTouches) {
      if (t.identifier === joyId) {
        joyId = null; touchInput.joyX = 0; touchInput.joyZ = 0;
        joyStick.style.transform = 'translate(0px, 0px)';
      }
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
    if (d > maxR) { dx = (dx / d) * maxR; dy = (dy / d) * maxR; }
    joyStick.style.transform = `translate(${dx}px, ${dy}px)`;
    touchInput.joyX = dx / maxR;
    touchInput.joyZ = dy / maxR;
  }

  // Кнопки Газ/Бег и Тормоз
  const btnGas = document.getElementById('btn-gas');
  btnGas.addEventListener('touchstart', e => { e.preventDefault(); touchInput.gas = true; });
  btnGas.addEventListener('touchend', () => touchInput.gas = false);

  const btnBrake = document.getElementById('btn-brake');
  btnBrake.addEventListener('touchstart', e => { e.preventDefault(); touchInput.brake = true; });
  btnBrake.addEventListener('touchend', () => touchInput.brake = false);

  // Посадка / выход из авто
  window.toggleVehicle = function () {
    if (!carState.mesh) return;
    if (carState.inCar) {
      carState.inCar = false;
      carState.speed = 0;
      player.visible = true;
      player.position.set(carState.mesh.position.x - 2.2, 0, carState.mesh.position.z);
      document.getElementById('speedo').style.display = 'none';
      document.getElementById('btn-car').innerText = 'СЕСТЬ';
    } else {
      const dist = player.position.distanceTo(carState.mesh.position);
      if (dist < 4.5) {
        carState.inCar = true;
        player.visible = false;
        document.getElementById('speedo').style.display = 'block';
        document.getElementById('btn-car').innerText = 'ВЫЙТИ';
      }
    }
  };

  // Взаимодействие с POI
  let currentPoi = null;
  window.triggerInteraction = function () {
    if (!currentPoi) return;
    if (currentPoi.type === 'job') {
      const job = DATA.jobs[currentPoi.jobId];
      openCustomModal(currentPoi.name, `
        <div class="item-card" style="flex-direction:column; align-items:flex-start;">
          <h4>Профессия: ${job.title}</h4>
          <p>${job.desc}</p>
          <p style="color:#4ade80; font-weight:700; margin-top:4px;">Оплата: от ${job.basePay} ₽ за рейс</p>
          <button class="action-btn green" style="width:100%; margin-top:10px;" onclick="startJobOrder('${job.id}')">Начать рабочую смену</button>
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

  // --- 9. ГЛАВНЫЙ ИГРОВОЙ ЦИКЛ ---
  const clock = new THREE.Clock();

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.getElapsedTime();

    // Вращение маркеров POI
    worldObjects.poiMeshes.forEach(p => {
      p.beacon.rotation.y += dt * 2;
      p.beacon.position.y = 2.2 + Math.sin(time * 3) * 0.25;
    });

    let activePos = player.position;

    if (carState.inCar && carState.mesh) {
      // --- ФИЗИКА АВТОМОБИЛЯ ---
      activePos = carState.mesh.position;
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
        carState.speed *= Math.pow(0.25, dt); // Плавное замедление накатом
        if (Math.abs(carState.speed) < 0.2) carState.speed = 0;
      }

      if (Math.abs(carState.speed) > 0.5) {
        const dir = carState.speed > 0 ? 1 : -1;
        carState.mesh.rotation.y -= steerInput * 2.1 * dt * dir;
      }

      const nextX = carState.mesh.position.x + Math.sin(carState.mesh.rotation.y) * carState.speed * dt;
      const nextZ = carState.mesh.position.z + Math.cos(carState.mesh.rotation.y) * carState.speed * dt;

      if (!WORLD.checkCollision(nextX, nextZ, 1.5)) {
        carState.mesh.position.x = nextX;
        carState.mesh.position.z = nextZ;
      } else {
        carState.speed = -carState.speed * 0.35; // Отскок при ударе
      }

      // Вращение колёс
      carState.wheels.forEach(w => { w.rotation.x += carState.speed * dt * 1.8; });
      document.getElementById('speed-val').innerText = Math.round(Math.abs(carState.speed) * 3);

    } else {
      // --- ДВИЖЕНИЕ ПЕШКОМ ---
      const sprint = keys['ShiftLeft'] || touchInput.gas;
      const walkSpeed = sprint ? 11 : 6;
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
        if (!WORLD.checkCollision(nx, nz, 0.6)) {
          player.position.x = nx;
          player.position.z = nz;
        }
        leftLeg.rotation.x = Math.sin(time * walkSpeed * 1.6) * 0.65;
        rightLeg.rotation.x = -Math.sin(time * walkSpeed * 1.6) * 0.65;
      } else {
        leftLeg.rotation.x = 0;
        rightLeg.rotation.x = 0;
      }
    }

    // Проверка кнопки посадки в машину
    if (carState.mesh) {
      const dCar = player.position.distanceTo(carState.mesh.position);
      const btnCar = document.getElementById('btn-car');
      if (carState.inCar || dCar < 4.5) {
        btnCar.style.display = 'flex';
        btnCar.innerText = carState.inCar ? 'ВЫЙТИ' : 'СЕСТЬ';
      } else {
        btnCar.style.display = 'none';
      }
    }

    // Проверка точек POI рядом
    currentPoi = null;
    for (const p of DATA.poi) {
      if (Math.hypot(activePos.x - p.x, activePos.z - p.z) < 4.2) {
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

    // Обновление 3D-навигатора и проверка прибытия на заказ
    if (navArrow.visible) {
      navArrow.position.set(activePos.x, carState.inCar ? 3.2 : 2.8, activePos.z);
      navArrow.lookAt(activeOrder.targetX, navArrow.position.y, activeOrder.targetZ);

      const distToTarget = Math.hypot(activePos.x - activeOrder.targetX, activePos.z - activeOrder.targetZ);
      if (distToTarget < 4.5) {
        if (activeOrder.active) {
          completeOrderWithMinigame();
        } else {
          // Обычная GPS-метка достигнута
          navArrow.visible = false;
          orderMarker.visible = false;
        }
      }
    }

    // Определение текущего района из 5 городов
    const district = WORLD.getCurrentDistrict(activePos.x, activePos.z);
    document.getElementById('ui-district').innerText = `📍 ${district.name}`;

    // Камера от 3-го лица
    const camDist = carState.inCar ? 13 : 9.5;
    const camHeight = carState.inCar ? 6.5 : 5.8;
    let targetCam;
    if (carState.inCar && carState.mesh) {
      const backX = activePos.x - Math.sin(carState.mesh.rotation.y) * camDist;
      const backZ = activePos.z - Math.cos(carState.mesh.rotation.y) * camDist;
      targetCam = new THREE.Vector3(backX, camHeight, backZ);
    } else {
      targetCam = new THREE.Vector3(activePos.x, camHeight, activePos.z + camDist);
    }
    camera.position.lerp(targetCam, 0.12);
    camera.lookAt(activePos.x, 1.4, activePos.z);

    renderer.render(scene, camera);
  }

  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();
