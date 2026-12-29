window.KIKLAUD_WORLD = (function () {
  const DATA = window.KIKLAUD_DATA;
  const colliders = [];
  const poiMeshes = [];
  const pedestrians = [];

  // --- 1. ПРОЦЕДУРНЫЕ PBR-ТЕКСТУРЫ ---
  function createRoadTexture() {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1b2028';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 4000; i++) {
      const v = 22 + Math.random() * 20;
      ctx.fillStyle = `rgb(${v},${v},${v + 5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    // Двойная жёлтая сплошная и белые обочины
    ctx.fillStyle = '#facc15';
    ctx.fillRect(123, 0, 3, 256);
    ctx.fillRect(130, 0, 3, 256);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(10, 0, 4, 256);
    ctx.fillRect(242, 0, 4, 256);

    // Пунктир полос
    for (let y = 12; y < 256; y += 48) {
      ctx.fillRect(66, y, 3, 22);
      ctx.fillRect(187, y, 3, 22);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createFacadeTexture(bgHex, winHex, litChance = 0.5) {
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
        ctx.fillStyle = Math.random() < litChance ? winHex : '#0f172a';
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
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(14, 0, 6, 512);
    ctx.fillRect(236, 0, 6, 512);
    for (let y = 20; y < 512; y += 64) ctx.fillRect(124, y, 8, 36);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 14);
    return tex;
  }

  // --- 2. АРХИТЕКТУРНЫЕ СТРОИТЕЛЬНЫЕ БЛОКИ ---
  function addBoxBuilding(scene, x, z, w, h, d, material, solid = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (solid) {
      colliders.push({ minX: x - w / 2 - 0.8, maxX: x + w / 2 + 0.8, minZ: z - d / 2 - 0.8, maxZ: z + d / 2 + 0.8 });
    }
    return mesh;
  }

  // Необычное здание 1: Спиральный небоскрёб Сити (в стиле Башни Эволюция)
  function addSpiralTower(scene, x, z, baseW, levels, mat, accentMat) {
    const stepH = 12;
    for (let i = 0; i < levels; i++) {
      const scale = 1 - i * 0.04;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(baseW * scale, stepH, baseW * scale), i % 2 === 0 ? mat : accentMat);
      tier.position.set(x, i * stepH + stepH / 2, z);
      tier.rotation.y = i * 0.14;
      tier.castShadow = true;
      scene.add(tier);
    }
    // Шпиль с маяком
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.4, 1.5, 28, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    spire.position.set(x, levels * stepH + 14, z);
    scene.add(spire);
    colliders.push({ minX: x - baseW / 2 - 1, maxX: x + baseW / 2 + 1, minZ: z - baseW / 2 - 1, maxZ: z + baseW / 2 + 1 });
  }

  // Необычное здание 2: Телебашня (в стиле Останкино)
  function addTvTower(scene, x, z) {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.3 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(8, 16, 45, 12), concreteMat);
    base.position.set(x, 22.5, z);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 8, 110, 12), concreteMat);
    shaft.position.set(x, 100, z);
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(11, 9, 10, 16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.5 })
    );
    deck.position.set(x, 128, z);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 2.2, 75, 8), redMat);
    needle.position.set(x, 190, z);

    scene.add(base, shaft, deck, needle);
    colliders.push({ minX: x - 15, maxX: x + 15, minZ: z - 15, maxZ: z + 15 });
  }

  // Необычное здание 3: Градирня ТЭЦ (Ново-Стальск)
  function addCoolingTower(scene, x, z) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(14, 20, 32, 16), mat);
    lower.position.set(x, 16, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(16, 14, 24, 16), mat);
    upper.position.set(x, 44, z);
    scene.add(lower, upper);
    colliders.push({ minX: x - 19, maxX: x + 19, minZ: z - 19, maxZ: z + 19 });
  }

  function addRoadSegment(scene, x1, z1, x2, z2, width, roadMat) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const mat = roadMat.clone();
    mat.map = roadMat.map.clone();
    mat.map.needsUpdate = true;
    mat.map.repeat.set(1, Math.max(1, Math.round(len / 20)));

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = angle;
    mesh.position.set((x1 + x2) / 2, 0.05, (z1 + z2) / 2);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // --- 3. ЖИВЫЕ 3D-ПЕШЕХОДЫ НА УЛИЦАХ ---
  function spawnPedestrians(scene) {
    const shirtColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899];
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });

    DATA.districts.forEach(function (dist) {
      for (let i = 0; i < 8; i++) {
        const ped = new THREE.Group();
        const sMat = new THREE.MeshStandardMaterial({ color: shirtColors[(i + dist.x) % shirtColors.length] });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.85, 0.32), sMat);
        body.position.y = 1.1;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
        head.position.y = 1.75;
        const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.24), pantsMat);
        lLeg.position.set(-0.15, 0.35, 0);
        const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.24), pantsMat);
        rLeg.position.set(0.15, 0.35, 0);
        ped.add(body, head, lLeg, rLeg);

        const px = dist.x + (Math.random() - 0.5) * 180;
        const pz = dist.z + (Math.random() - 0.5) * 180;
        ped.position.set(px, 0, pz);
        scene.add(ped);

        pedestrians.push({
          mesh: ped, lLeg, rLeg,
          homeX: dist.x, homeZ: dist.z,
          angle: Math.random() * Math.PI * 2,
          speed: 2.2 + Math.random() * 1.4
        });
      }
    });
  }

  // --- 4. СБОРКА ВСЕГО МЕГАПОЛИСА (4200x4200) ---
  function build(scene) {
    const roadTex = createRoadTexture();
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.8 });

    const glassBlue = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#0f172a', '#38bdf8', 0.65), roughness: 0.2, metalness: 0.7 });
    const glassGold = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#1e293b', '#facc15', 0.55), roughness: 0.25, metalness: 0.6 });
    const panelMat = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#475569', '#fef08a', 0.45), roughness: 0.8 });
    const brickRed = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#7f1d1d', '#fde047', 0.35), roughness: 0.75 });
    const indMat = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#334155', '#94a3b8', 0.3), roughness: 0.65 });
    const cottageMat = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#78350f', '#fde047', 0.6), roughness: 0.7 });

    // Огромная поверхность 4400x4400
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(4400, 4400),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Парковые зоны в районах
    const grassMat = new THREE.MeshStandardMaterial({ color: 0x163820, roughness: 0.95 });
    [
      { x: 0, z: 120, w: 180, d: 90 },
      { x: -1350, z: -1250, w: 420, d: 420 },
      { x: -1300, z: 1300, w: 460, d: 460 }
    ].forEach(p => {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), grassMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(p.x, 0.02, p.z);
      scene.add(patch);
    });

    // Строим все дороги из DATA.roads
    DATA.roads.forEach(r => addRoadSegment(scene, r.x1, r.z1, r.x2, r.z2, r.w, roadMat));

    // === 1. КИКЛАУД-СИТИ (ЦЕНТР, 0, 0) ===
    addSpiralTower(scene, -45, -120, 28, 9, glassBlue, glassGold);
    addSpiralTower(scene, 55, -130, 32, 11, glassGold, glassBlue);
    addTvTower(scene, -160, -160);
    // Кремлёвская стена и башня на площади
    addBoxBuilding(scene, 0, -180, 140, 14, 12, brickRed);
    addBoxBuilding(scene, -68, -180, 16, 36, 16, brickRed);
    addBoxBuilding(scene, 68, -180, 16, 36, 16, brickRed);
    // Автосалон, Агентство, Жилые башни
    addBoxBuilding(scene, 105, -55, 34, 18, 28, glassBlue);
    addBoxBuilding(scene, -105, -55, 32, 26, 26, glassGold);
    addBoxBuilding(scene, 65, 85, 28, 58, 28, glassBlue);
    addBoxBuilding(scene, -80, 55, 26, 16, 22, indMat);

    // === 2. СЕВЕРНОЕ ТУШИНО (-1350, -1250) ===
    addBoxBuilding(scene, -1420, -1320, 48, 36, 18, panelMat);
    addBoxBuilding(scene, -1280, -1330, 52, 42, 18, panelMat);
    addBoxBuilding(scene, -1430, -1180, 20, 38, 48, panelMat);
    addBoxBuilding(scene, -1260, -1190, 34, 12, 24, indMat); // Таксопарк
    // Стадион (овальная чаша)
    const stadium = new THREE.Mesh(
      new THREE.CylinderGeometry(48, 42, 18, 20, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide })
    );
    stadium.position.set(-1350, 9, -1420);
    scene.add(stadium);
    colliders.push({ minX: -1395, maxX: -1305, minZ: -1465, maxZ: -1375 });

    // === 3. НОВО-СТАЛЬСК (ПРОМЗОНА И ДЕПО, 1350, -1200) ===
    addBoxBuilding(scene, 1260, -1140, 44, 14, 28, indMat); // Автобусное депо
    addBoxBuilding(scene, 1420, -1150, 40, 18, 30, indMat);
    addCoolingTower(scene, 1440, -1310);
    addCoolingTower(scene, 1360, -1340);

    // === 4. ЗАГОРОДНЫЙ ПОСАД (-1300, 1300) ===
    [[-1380, 1240], [-1230, 1250], [-1370, 1380], [-1220, 1370], [-1300, 1430]].forEach(([cx, cz]) => {
      addBoxBuilding(scene, cx, cz, 22, 11, 18, cottageMat);
    });

    // === 5. АЭРОПОРТ «ВНУКОВО-КИКЛАУД» (1350, 1300) ===
    addBoxBuilding(scene, 1250, 1220, 68, 20, 32, glassBlue); // Главный терминал
    // Стеклянный купол терминала
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(22, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      glassBlue
    );
    dome.position.set(1250, 20, 1220);
    scene.add(dome);
    addBoxBuilding(scene, 1200, 1260, 10, 46, 10, glassGold); // Диспетчерская вышка

    // 2 Взлётно-посадочные полосы
    const runwayTex = createRunwayTexture();
    const runwayMat = new THREE.MeshStandardMaterial({ map: runwayTex, roughness: 0.75 });
    [1390, 1460].forEach(rx => {
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(28, 340), runwayMat);
      rw.rotation.x = -Math.PI / 2;
      rw.position.set(rx, 0.06, 1320);
      scene.add(rw);
    });

    // Пассажирский лайнер у перрона
    const plane = new THREE.Group();
    const fuse = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 36, 12), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    fuse.rotation.x = Math.PI / 2; fuse.position.y = 4.5;
    const wing = new THREE.Mesh(new THREE.BoxGeometry(38, 0.5, 6), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
    wing.position.set(0, 4.2, 2);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.7, 8, 5), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
    tail.position.set(0, 8, -14);
    plane.add(fuse, wing, tail);
    plane.position.set(1335, 0, 1300);
    scene.add(plane);

    // Маркеры POI
    DATA.poi.forEach(p => {
      const group = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(3.2, 3.2, 0.2, 24),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.75 })
      );
      ring.position.y = 0.1;
      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.9, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: p.color, emissiveIntensity: 0.9 })
      );
      beacon.position.y = 2.8;
      group.add(ring, beacon);
      group.position.set(p.x, 0, p.z);
      scene.add(group);
      poiMeshes.push({ data: p, group, beacon });
    });

    spawnPedestrians(scene);
    return { colliders, poiMeshes, pedestrians };
  }

  function updatePedestrians(dt, time) {
    for (let i = 0; i < pedestrians.length; i++) {
      const p = pedestrians[i];
      const nx = p.mesh.position.x + Math.sin(p.angle) * p.speed * dt;
      const nz = p.mesh.position.z + Math.cos(p.angle) * p.speed * dt;

      if (Math.hypot(nx - p.homeX, nz - p.homeZ) > 150 || checkCollision(nx, nz, 0.8)) {
        p.angle += Math.PI * 0.65;
      } else {
        p.mesh.position.x = nx;
        p.mesh.position.z = nz;
      }
      p.mesh.rotation.y = p.angle;
      p.lLeg.rotation.x = Math.sin(time * 6 + i) * 0.55;
      p.rLeg.rotation.x = -Math.sin(time * 6 + i) * 0.55;
    }
  }

  function checkCollision(x, z, radius = 0.8) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (x + radius > c.minX && x - radius < c.maxX && z + radius > c.minZ && z - radius < c.maxZ) return true;
    }
    return false;
  }

  function getCurrentDistrict(x, z) {
    let closest = DATA.districts[0], minD = Infinity;
    for (const d of DATA.districts) {
      const dist = Math.hypot(x - d.x, z - d.z);
      if (dist < minD) { minD = dist; closest = d; }
    }
    return closest;
  }

  // --- 5. ОТРИСОВКА МИНИ-КАРТЫ И БОЛЬШОЙ КАРТЫ В ТЕЛЕФОНЕ ---
  function drawMapCanvas(ctx, w, h, px, pz, pRot, target, isMini) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    const halfWorld = DATA.worldHalfSize || 2100;
    const scale = isMini ? 0.14 : (w / (halfWorld * 2));
    const cx = w / 2;
    const cy = h / 2;

    function toScreen(wx, wz) {
      if (isMini) return { x: cx + (wx - px) * scale, y: cy + (wz - pz) * scale };
      return { x: cx + wx * scale, y: cy + wz * scale };
    }

    // Окружности 5 городов
    DATA.districts.forEach(d => {
      const pt = toScreen(d.x, d.z);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, d.radius * scale, 0, Math.PI * 2);
      ctx.fill();

      if (!isMini) {
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.shortName, pt.x, pt.y - 6);
      }
    });

    // Дороги
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = isMini ? 4 : 2.5;
    DATA.roads.forEach(r => {
      const p1 = toScreen(r.x1, r.z1);
      const p2 = toScreen(r.x2, r.z2);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    });

    // Точки POI
    DATA.poi.forEach(p => {
      const pt = toScreen(p.x, p.z);
      ctx.fillStyle = p.hex || '#38bdf8';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, isMini ? 4 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    });

    // Линия GPS до цели
    if (target && target.visible) {
      const pStart = toScreen(px, pz);
      const pEnd = toScreen(target.x, target.z);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pStart.x, pStart.y);
      ctx.lineTo(pEnd.x, pEnd.y);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(pEnd.x, pEnd.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Игрок
    const pMe = toScreen(px, pz);
    ctx.save();
    ctx.translate(pMe.x, pMe.y);
    ctx.rotate(-pRot);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  return { build, updatePedestrians, checkCollision, getCurrentDistrict, drawMapCanvas };
})();
