window.KIKLAUD_WORLD = (function () {
  const colliders = []; // Коробки столкновений для зданий
  const poiMeshes = []; // Визуальные маркеры точек взаимодействия

  // --- 1. ПРОЦЕДУРНЫЕ ТЕКСТУРЫ (БЕЗ ВНЕШНИХ КАРТИНОК И ЛАГОВ) ---
  function createRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1e2229';
    ctx.fillRect(0, 0, 256, 256);

    // Зернистость асфальта
    for (let i = 0; i < 4500; i++) {
      const v = 24 + Math.random() * 22;
      ctx.fillStyle = `rgb(${v},${v},${v + 4})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    // Двойная сплошная по центру и разметка по краям
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(123, 0, 3, 256);
    ctx.fillRect(130, 0, 3, 256);
    ctx.fillRect(12, 0, 4, 256);
    ctx.fillRect(240, 0, 4, 256);

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createFacadeTexture(bgHex, winHex, litChance = 0.45) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 256, 256);

    const cols = 6, rows = 8;
    const padX = 8, padY = 6;
    const w = (256 - padX * (cols + 1)) / cols;
    const h = (256 - padY * (rows + 1)) / rows;

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        const isLit = Math.random() < litChance;
        ctx.fillStyle = isLit ? winHex : '#0f172a';
        ctx.fillRect(padX + col * (w + padX), padY + r * (h + padY), w, h);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createRunwayTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#181b20';
    ctx.fillRect(0, 0, 256, 512);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(16, 0, 6, 512);
    ctx.fillRect(234, 0, 6, 512);
    // Осевая прерывистая линия ВПП
    for (let y = 20; y < 512; y += 64) {
      ctx.fillRect(124, y, 8, 36);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 6);
    return tex;
  }

  // --- 2. ВСПОМОГАТЕЛЬНЫЕ ФУНКЦИИ СТРОИТЕЛЬСТВА ---
  function addBuilding(scene, x, z, w, h, d, material, addCollider = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (addCollider) {
      colliders.push({
        minX: x - w / 2 - 0.6,
        maxX: x + w / 2 + 0.6,
        minZ: z - d / 2 - 0.6,
        maxZ: z + d / 2 + 0.6
      });
    }
    return mesh;
  }

  function addRoadSegment(scene, x1, z1, x2, z2, width, roadMat) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);

    const mat = roadMat.clone();
    mat.map = roadMat.map.clone();
    mat.map.needsUpdate = true;
    mat.map.repeat.set(1, Math.max(1, Math.round(len / 18)));

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = angle;
    mesh.position.set((x1 + x2) / 2, 0.04, (z1 + z2) / 2);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  function addTree(scene, x, z) {
    const group = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.35, 2.2, 6),
      new THREE.MeshStandardMaterial({ color: 0x452715, roughness: 0.9 })
    );
    trunk.position.y = 1.1;
    const crown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.7, 0),
      new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 })
    );
    crown.position.y = 3.1;
    crown.castShadow = true;
    group.add(trunk, crown);
    group.position.set(x, 0, z);
    scene.add(group);
  }

  // --- 3. СБОРКА ВСЕГО МИРА KIKLAUD RP ---
  function build(scene) {
    const roadTex = createRoadTexture();
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.82, metalness: 0.08 });

    // Материалы зданий под разные районы Москвы
    const skyscraperMat = new THREE.MeshStandardMaterial({
      map: createFacadeTexture('#1e293b', '#38bdf8', 0.6),
      roughness: 0.25, metalness: 0.65
    });
    const panelHouseMat = new THREE.MeshStandardMaterial({
      map: createFacadeTexture('#64748b', '#fef08a', 0.4),
      roughness: 0.78
    });
    const industrialMat = new THREE.MeshStandardMaterial({
      map: createFacadeTexture('#334155', '#94a3b8', 0.3),
      roughness: 0.65, metalness: 0.3
    });
    const cottageMat = new THREE.MeshStandardMaterial({
      map: createFacadeTexture('#7c2d12', '#fde047', 0.5),
      roughness: 0.75
    });

    // Основная земля (асфальт/бетон города)
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(750, 750),
      new THREE.MeshStandardMaterial({ color: 0x28313b, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Зелёные парковые зоны в районах
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x1e3f20, roughness: 0.95 });
    [
      { x: 0, z: 52, w: 70, d: 28 },      // Сквер у Сити
      { x: -180, z: -150, w: 130, d: 130 }, // Зелёный массив Тушино
      { x: -170, z: 170, w: 145, d: 145 }   // Загородный Посад
    ].forEach(p => {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), grassMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(p.x, 0.02, p.z);
      patch.receiveShadow = true;
      scene.add(patch);
    });

    // --- ВЫЛЕТНЫЕ МАГИСТРАЛИ И КОЛЬЦЕВАЯ (МКАД-КИКЛАУД) ---
    const W = 16; // Ширина 4-полосной трассы
    // Радиальные шоссе из Центра в 4 города
    addRoadSegment(scene, 0, 0, -180, -150, W, roadMat); // Шоссе в Северное Тушино
    addRoadSegment(scene, 0, 0, 180, -140, W, roadMat);  // Шоссе в Ново-Стальск (Депо)
    addRoadSegment(scene, 0, 0, -170, 170, W, roadMat);  // Шоссе в Загородный Посад
    addRoadSegment(scene, 0, 0, 180, 170, W, roadMat);   // Аэроэкспресс-шоссе в Аэропорт

    // Внешняя кольцевая дорога между городами
    addRoadSegment(scene, -180, -150, 180, -140, W, roadMat);
    addRoadSegment(scene, 180, -140, 180, 170, W, roadMat);
    addRoadSegment(scene, 180, 170, -170, 170, W, roadMat);
    addRoadSegment(scene, -170, 170, -180, -150, W, roadMat);

    // --- РАЙОН 1: КИКЛАУД-СИТИ (ДЕЛОВОЙ ЦЕНТР, x:0, z:0) ---
    // Небоскрёбы в стиле Москва-Сити вокруг центральной площади
    addBuilding(scene, -24, -46, 16, 48, 16, skyscraperMat); // Башня Офисов
    addBuilding(scene, 24, -48, 18, 62, 18, skyscraperMat);  // Главная Башня Корпорации
    addBuilding(scene, 48, -22, 22, 14, 18, skyscraperMat);  // Автосалон Киклауд Моторс
    addBuilding(scene, -48, -22, 18, 22, 16, skyscraperMat); // Агентство недвижимости
    addBuilding(scene, 22, 36, 16, 36, 16, skyscraperMat);   // Жилой небоскрёб Сити
    addBuilding(scene, -36, 26, 18, 12, 16, industrialMat);  // Логистический хаб курьеров

    // --- РАЙОН 2: СЕВЕРНОЕ ТУШИНО (ЖИЛОЙ МАССИВ И ТАКСОПАРК, x:-180, z:-150) ---
    addBuilding(scene, -205, -170, 26, 24, 12, panelHouseMat); // Панелька 1
    addBuilding(scene, -155, -180, 28, 28, 12, panelHouseMat); // Панелька 2
    addBuilding(scene, -210, -125, 14, 24, 26, panelHouseMat); // Панелька 3
    addBuilding(scene, -145, -120, 20, 8, 14, industrialMat);  // Здание Таксопарка «Столичный»

    // --- РАЙОН 3: НОВО-СТАЛЬСК (АВТОБУСНОЕ ДЕПО И ПРОМЗОНА, x:180, z:-140) ---
    addBuilding(scene, 150, -105, 24, 9, 16, industrialMat);   // Ангар Автобусного депо №1
    addBuilding(scene, 205, -110, 22, 11, 18, industrialMat);  // Ремонтный бокс
    addBuilding(scene, 195, -170, 30, 16, 20, industrialMat);  // Логистический терминал

    // --- РАЙОН 4: ЗАГОРОДНЫЙ ПОСАД (ПРИГОРОД, x:-170, z:170) ---
    addBuilding(scene, -195, 150, 12, 7, 10, cottageMat);
    addBuilding(scene, -150, 155, 14, 8, 11, cottageMat);
    addBuilding(scene, -190, 195, 13, 7, 12, cottageMat);
    addBuilding(scene, -145, 195, 15, 9, 12, cottageMat);

    // --- РАЙОН 5: АЭРОПОРТ «ВНУКОВО-КИКЛАУД» (x:180, z:170) ---
    // Здание пассажирского терминала
    addBuilding(scene, 152, 138, 34, 13, 18, skyscraperMat);
    // Диспетчерская вышка
    addBuilding(scene, 132, 152, 6, 28, 6, skyscraperMat);

    // Взлётно-посадочная полоса (ВПП)
    const runway = new THREE.Mesh(
      new THREE.PlaneGeometry(22, 130),
      new THREE.MeshStandardMaterial({ map: createRunwayTexture(), roughness: 0.75 })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(205, 0.05, 175);
    runway.receiveShadow = true;
    scene.add(runway);

    // Статичный пассажирский лайнер у перрона
    const planeGroup = new THREE.Group();
    const fuselage = new THREE.Mesh(
      new THREE.CylinderGeometry(2.2, 2.2, 24, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.4 })
    );
    fuselage.rotation.x = Math.PI / 2;
    fuselage.position.y = 3.2;
    const wings = new THREE.Mesh(
      new THREE.BoxGeometry(26, 0.4, 4.5),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 })
    );
    wings.position.set(0, 3.0, 1);
    const tail = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 5.5, 3.5),
      new THREE.MeshStandardMaterial({ color: 0x0284c7 })
    );
    tail.position.set(0, 5.8, -10);
    planeGroup.add(fuselage, wings, tail);
    planeGroup.position.set(178, 0, 175);
    scene.add(planeGroup);

    // --- ДЕРЕВЬЯ В ПАРКАХ И ДВОРАХ ---
    const treeCoords = [
      [-12, 48], [12, 48], [-18, 56], [18, 56],
      [-175, -145], [-190, -145], [-170, -165],
      [-170, 170], [-165, 180], [-180, 182]
    ];
    treeCoords.forEach(([tx, tz]) => addTree(scene, tx, tz));

    // --- МАРКЕРЫ ТОЧЕК ВЗАИМОДЕЙСТВИЯ (POI) ---
    window.KIKLAUD_DATA.poi.forEach(p => {
      const markerGroup = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(2.1, 2.1, 0.16, 24),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.65 })
      );
      ring.position.y = 0.08;

      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.65, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: p.color, emissiveIntensity: 0.8 })
      );
      beacon.position.y = 2.2;

      markerGroup.add(ring, beacon);
      markerGroup.position.set(p.x, 0, p.z);
      scene.add(markerGroup);
      poiMeshes.push({ data: p, group: markerGroup, beacon });
    });

    return { colliders, poiMeshes };
  }

  // Проверка столкновений со зданиями
  function checkCollision(x, z, radius = 0.8) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  // Определение текущего района по координатам
  function getCurrentDistrict(x, z) {
    let closest = window.KIKLAUD_DATA.districts[0];
    let minD = Infinity;
    for (const d of window.KIKLAUD_DATA.districts) {
      const dist = Math.hypot(x - d.x, z - d.z);
      if (dist < minD) {
        minD = dist;
        closest = d;
      }
    }
    return closest;
  }

  return { build, checkCollision, getCurrentDistrict };
})();
