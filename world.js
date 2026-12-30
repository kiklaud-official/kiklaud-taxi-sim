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
    ctx.fillStyle = '#181d26';
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 4000; i++) {
      const v = 20 + Math.random() * 20;
      ctx.fillStyle = `rgb(${v},${v},${v + 5})`;
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    ctx.fillStyle = '#facc15';
    ctx.fillRect(123, 0, 3, 256);
    ctx.fillRect(130, 0, 3, 256);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(10, 0, 4, 256);
    ctx.fillRect(242, 0, 4, 256);

    for (let y = 12; y < 256; y += 48) {
      ctx.fillRect(66, y, 3, 22);
      ctx.fillRect(187, y, 3, 22);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function createFacadeTexture(bgHex, winHex, litChance = 0.52) {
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
    tex.repeat.set(1, 24);
    return tex;
  }

  // --- 2. АРХИТЕКТУРА И ДОСТОПРИМЕЧАТЕЛЬНОСТИ ---
  function addBoxBuilding(scene, x, z, w, h, d, material, solid = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (solid) {
      colliders.push({ minX: x - w / 2 - 1.2, maxX: x + w / 2 + 1.2, minZ: z - d / 2 - 1.2, maxZ: z + d / 2 + 1.2 });
    }
    return mesh;
  }

  function addSpiralTower(scene, x, z, baseW, levels, mat, accentMat) {
    const stepH = 16;
    for (let i = 0; i < levels; i++) {
      const scale = 1 - i * 0.038;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(baseW * scale, stepH, baseW * scale), i % 2 === 0 ? mat : accentMat);
      tier.position.set(x, i * stepH + stepH / 2, z);
      tier.rotation.y = i * 0.14;
      tier.castShadow = true;
      scene.add(tier);
    }
    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 2.2, 42, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    spire.position.set(x, levels * stepH + 21, z);
    scene.add(spire);
    colliders.push({ minX: x - baseW / 2 - 1.5, maxX: x + baseW / 2 + 1.5, minZ: z - baseW / 2 - 1.5, maxZ: z + baseW / 2 + 1.5 });
  }

  function addTvTower(scene, x, z) {
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.3 });
    const redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(12, 22, 65, 12), concreteMat);
    base.position.set(x, 32.5, z);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 12, 160, 12), concreteMat);
    shaft.position.set(x, 145, z);
    const deck = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 13, 14, 16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.6 })
    );
    deck.position.set(x, 190, z);
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 3.0, 110, 8), redMat);
    needle.position.set(x, 280, z);

    scene.add(base, shaft, deck, needle);
    colliders.push({ minX: x - 20, maxX: x + 20, minZ: z - 20, maxZ: z + 20 });
  }

  // Вантовый мост с красной аркой (в стиле Живописного моста)
  function addCableBridge(scene, x, z, angle, width) {
    const bridgeGroup = new THREE.Group();
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(width + 6, 2.2, 170),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    deck.position.y = 1.1;

    const archMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.6 });
    const arch = new THREE.Mesh(new THREE.TorusGeometry(48, 2.2, 8, 24, Math.PI), archMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.y = 2;

    bridgeGroup.add(deck, arch);
    bridgeGroup.position.set(x, 0, z);
    bridgeGroup.rotation.y = angle;
    scene.add(bridgeGroup);
  }

  function addCoolingTower(scene, x, z) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    const lower = new THREE.Mesh(new THREE.CylinderGeometry(20, 28, 45, 16), mat);
    lower.position.set(x, 22.5, z);
    const upper = new THREE.Mesh(new THREE.CylinderGeometry(23, 20, 34, 16), mat);
    upper.position.set(x, 62, z);
    scene.add(lower, upper);
    colliders.push({ minX: x - 26, maxX: x + 26, minZ: z - 26, maxZ: z + 26 });
  }

  function addRoadSegment(scene, x1, z1, x2, z2, width, roadMat) {
    const dx = x2 - x1, dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const mat = roadMat.clone();
    mat.map = roadMat.map.clone();
    mat.map.needsUpdate = true;
    mat.map.repeat.set(1, Math.max(1, Math.round(len / 28)));

    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = angle;
    mesh.position.set((x1 + x2) / 2, 0.08, (z1 + z2) / 2);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // --- 3. ПЕШЕХОДЫ ВО ВСЕХ 5 ГОРОДАХ ---
  function spawnPedestrians(scene) {
    const shirtColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899];
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });

    DATA.districts.forEach(function (dist, dIdx) {
      for (let i = 0; i < 10; i++) {
        const ped = new THREE.Group();
        const sMat = new THREE.MeshStandardMaterial({ color: shirtColors[(i + dIdx) % shirtColors.length] });
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.34), sMat);
        body.position.y = 1.12;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), skinMat);
        head.position.y = 1.78;
        const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.24), pantsMat);
        lLeg.position.set(-0.15, 0.36, 0);
        const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.24), pantsMat);
        rLeg.position.set(0.15, 0.36, 0);
        ped.add(body, head, lLeg, rLeg);

        const px = dist.x + (Math.random() - 0.5) * 320;
        const pz = dist.z + (Math.random() - 0.5) * 320;
        ped.position.set(px, 0, pz);
        scene.add(ped);

        pedestrians.push({
          mesh: ped, lLeg, rLeg,
          homeX: dist.x, homeZ: dist.z,
          angle: Math.random() * Math.PI * 2,
          speed: 2.3 + Math.random() * 1.5
        });
      }
    });
  }

  // --- 4. СБОРКА ГИГАНТСКОГО МЕГАПОЛИСА 30 000 x 30 000 ---
  function build(scene) {
    const roadTex = createRoadTexture();
    const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78, metalness: 0.12 });

    const glassBlue = new THREE.MeshPhysicalMaterial({
      map: createFacadeTexture('#0f172a', '#38bdf8', 0.65), roughness: 0.15, metalness: 0.8, clearcoat: 1.0
    });
    const glassGold = new THREE.MeshPhysicalMaterial({
      map: createFacadeTexture('#1e293b', '#facc15', 0.55), roughness: 0.2, metalness: 0.7, clearcoat: 0.9
    });
    const panelMat = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#475569', '#fef08a', 0.45), roughness: 0.8 });
    const brickRed = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#7f1d1d', '#fde047', 0.35), roughness: 0.75 });
    const indMat = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#334155', '#94a3b8', 0.3), roughness: 0.65 });
    const cottageMat = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#78350f', '#fde047', 0.6), roughness: 0.7 });

    // Поверхность земли 32 000 x 32 000 м
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(32000, 32000),
      new THREE.MeshStandardMaterial({ color: 0x1a2634, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    // Река-Киклауд (зеркальная водная гладь шириной 140м через весь мегаполис)
    if (DATA.river) {
      const riverMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(32000, DATA.river.width),
        new THREE.MeshPhysicalMaterial({
          color: 0x0369a1, roughness: 0.1, metalness: 0.85, clearcoat: 1.0
        })
      );
      riverMesh.rotation.x = -Math.PI / 2;
      riverMesh.position.set(0, 0.03, DATA.river.z);
      scene.add(riverMesh);
    }

    // Огромные зелёные лесопарки и природные зоны вокруг городов
    const forestGroundMat = new THREE.MeshStandardMaterial({ color: 0x13331e, roughness: 0.95 });
    [
      { x: 0, z: 240, w: 420, d: 180 },
      { x: -9500, z: -8800, w: 2200, d: 2200 },
      { x: -9200, z: 9200, w: 2600, d: 2600 },
      { x: -4500, z: -4200, w: 1800, d: 1800 },
      { x: 4800, z: 4500, w: 1800, d: 1800 }
    ].forEach(p => {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), forestGroundMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(p.x, 0.02, p.z);
      scene.add(patch);
    });

    // Строим все магистрали из DATA.roads
    DATA.roads.forEach(r => addRoadSegment(scene, r.x1, r.z1, r.x2, r.z2, r.w, roadMat));

    // Вантовые мосты в местах пересечения автобанов с Рекой (z = 650)
    addCableBridge(scene, -680, 650, -0.78, 34);
    addCableBridge(scene, 680, 650, 0.78, 34);
    addCableBridge(scene, -1400, 650, 0, 28);
    addCableBridge(scene, 1400, 650, 0, 28);
    addCableBridge(scene, -9350, 650, 0, 38);
    addCableBridge(scene, 9700, 650, 0, 38);

    // Застройка вдоль вылетных трасс (придорожные кварталы каждые 1400 м, чтобы трассы не были пустыми)
    DATA.roads.slice(0, 8).forEach((r, idx) => {
      const steps = 6;
      for (let s = 1; s < steps; s++) {
        const t = s / steps;
        const bx = r.x1 + (r.x2 - r.x1) * t + (idx % 2 === 0 ? 75 : -75);
        const bz = r.z1 + (r.z2 - r.z1) * t + 75;
        if (Math.abs(bz - 650) > 160) { // Не ставим дома в реку
          addBoxBuilding(scene, bx, bz, 48, 34 + (s % 3) * 18, 42, s % 2 === 0 ? panelMat : glassBlue);
        }
      }
    });

    // === 1. КИКЛАУД-СИТИ (ЦЕНТР, 0, 0) ===
    addSpiralTower(scene, -95, -240, 42, 11, glassBlue, glassGold);
    addSpiralTower(scene, 110, -250, 46, 13, glassGold, glassBlue);
    addTvTower(scene, -320, -320);
    // Кремлёвская стена и башни
    addBoxBuilding(scene, 0, -340, 260, 18, 16, brickRed);
    addBoxBuilding(scene, -125, -340, 22, 48, 22, brickRed);
    addBoxBuilding(scene, 125, -340, 22, 48, 22, brickRed);
    // Автосалон, Агентство, Башни Сити
    addBoxBuilding(scene, 210, -110, 48, 22, 38, glassBlue);
    addBoxBuilding(scene, -210, -110, 44, 34, 36, glassGold);
    addBoxBuilding(scene, 140, 180, 42, 85, 42, glassBlue);
    addBoxBuilding(scene, -160, 110, 38, 20, 32, indMat);

    // === 2. СЕВЕРНОЕ ТУШИНО (-9500, -8800) ===
    addBoxBuilding(scene, -9650, -8950, 75, 48, 26, panelMat);
    addBoxBuilding(scene, -9350, -8980, 80, 56, 26, panelMat);
    addBoxBuilding(scene, -9680, -8650, 28, 52, 72, panelMat);
    addBoxBuilding(scene, -9300, -8600, 48, 16, 34, indMat); // Таксопарк
    const stadium = new THREE.Mesh(
      new THREE.CylinderGeometry(75, 65, 26, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide })
    );
    stadium.position.set(-9500, 13, -9150);
    scene.add(stadium);
    colliders.push({ minX: -9570, maxX: -9430, minZ: -9220, maxZ: -9080 });

    // === 3. НОВО-СТАЛЬСК (ПРОМЗОНА И ДЕПО, 9800, -8500) ===
    addBoxBuilding(scene, 9600, -8300, 65, 18, 38, indMat); // Автобусное депо
    addBoxBuilding(scene, 9950, -8350, 58, 24, 42, indMat);
    addCoolingTower(scene, 10050, -8680);
    addCoolingTower(scene, 9920, -8750);

    // === 4. ЗАГОРОДНЫЙ ПОСАД (-9200, 9200) ===
    [[-9380, 9050], [-9050, 9080], [-9360, 9380], [-9020, 9360], [-9200, 9520]].forEach(([cx, cz]) => {
      addBoxBuilding(scene, cx, cz, 32, 14, 26, cottageMat);
    });

    // === 5. АЭРОПОРТ «ВНУКОВО-КИКЛАУД» (9600, 9400) ===
    addBoxBuilding(scene, 9350, 9120, 110, 28, 48, glassBlue);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(34, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      glassBlue
    );
    dome.position.set(9350, 28, 9120);
    scene.add(dome);
    addBoxBuilding(scene, 9240, 9220, 14, 65, 14, glassGold);

    const runwayTex = createRunwayTexture();
    const runwayMat = new THREE.MeshStandardMaterial({ map: runwayTex, roughness: 0.72 });
    [9720, 9860].forEach(rx => {
      const rw = new THREE.Mesh(new THREE.PlaneGeometry(38, 650), runwayMat);
      rw.rotation.x = -Math.PI / 2;
      rw.position.set(rx, 0.09, 9450);
      scene.add(rw);
    });

    // Маркеры POI
    DATA.poi.forEach(p => {
      const group = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.CylinderGeometry(4.5, 4.5, 0.25, 24),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.8 })
      );
      ring.position.y = 0.12;
      const beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.2, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: p.color, emissiveIntensity: 0.95 })
      );
      beacon.position.y = 3.5;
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

      if (Math.hypot(nx - p.homeX, nz - p.homeZ) > 260 || checkCollision(nx, nz, 0.8)) {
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

  // --- 5. ОТРИСОВКА МИНИ-КАРТЫ И БОЛЬШОЙ КАРТЫ (МАСШТАБ 30x30 КМ) ---
  function drawMapCanvas(ctx, w, h, px, pz, pRot, target, isMini) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    const halfWorld = DATA.worldHalfSize || 15000;
    const scale = isMini ? 0.045 : (w / (halfWorld * 2));
    const cx = w / 2;
    const cy = h / 2;

    function toScreen(wx, wz) {
      if (isMini) return { x: cx + (wx - px) * scale, y: cy + (wz - pz) * scale };
      return { x: cx + wx * scale, y: cy + wz * scale };
    }

    // Река на карте
    if (DATA.river) {
      const rPt = toScreen(0, DATA.river.z);
      ctx.fillStyle = 'rgba(3, 105, 161, 0.55)';
      ctx.fillRect(0, rPt.y - Math.max(2, (DATA.river.width * scale) / 2), w, Math.max(4, DATA.river.width * scale));
    }

    // Окружности 5 городов
    DATA.districts.forEach(d => {
      const pt = toScreen(d.x, d.z);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.1)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(8, d.radius * scale), 0, Math.PI * 2);
      ctx.fill();

      if (!isMini) {
        ctx.fillStyle = '#e2e8f0';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.shortName, pt.x, pt.y - 8);
      }
    });

    // Дороги
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = isMini ? 3.5 : 2;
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
