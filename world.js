window.KIKLAUD_WORLD = (function () {
  var DATA = window.KIKLAUD_DATA;
  var colliders = [];
  var poiMeshes = [];
  var pedestrians = [];
  var trafficCars = [];

  // --- 1. ПРОЦЕДУРНЫЕ PBR-ТЕКСТУРЫ ---
  function createRoadTexture() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#181d26';
    ctx.fillRect(0, 0, 256, 256);

    for (var i = 0; i < 4000; i++) {
      var v = 20 + Math.random() * 20;
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 5) + ')';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    ctx.fillStyle = '#facc15';
    ctx.fillRect(123, 0, 3, 256);
    ctx.fillRect(130, 0, 3, 256);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(10, 0, 4, 256);
    ctx.fillRect(242, 0, 4, 256);

    for (var y = 12; y < 256; y += 48) {
      ctx.fillRect(66, y, 3, 22);
      ctx.fillRect(187, y, 3, 22);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function createFacadeTexture(bgHex, winHex, litChance) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 256, 256);

    var cols = 6, rows = 8;
    var padX = 8, padY = 6;
    var w = (256 - padX * (cols + 1)) / cols;
    var h = (256 - padY * (rows + 1)) / rows;

    for (var r = 0; r < rows; r++) {
      for (var col = 0; col < cols; col++) {
        ctx.fillStyle = Math.random() < (litChance || 0.52) ? winHex : '#0f172a';
        ctx.fillRect(padX + col * (w + padX), padY + r * (h + padY), w, h);
      }
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function createRunwayTexture() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#14171d';
    ctx.fillRect(0, 0, 256, 512);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(14, 0, 6, 512);
    ctx.fillRect(236, 0, 6, 512);
    for (var y = 20; y < 512; y += 64) ctx.fillRect(124, y, 8, 36);
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 24);
    return tex;
  }

  // --- 2. АРХИТЕКТУРА И ДОСТОПРИМЕЧАТЕЛЬНОСТИ ---
  function addBoxBuilding(scene, x, z, w, h, d, material, solid) {
    var mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (solid !== false) {
      colliders.push({ minX: x - w / 2 - 1.2, maxX: x + w / 2 + 1.2, minZ: z - d / 2 - 1.2, maxZ: z + d / 2 + 1.2 });
    }
    return mesh;
  }

  // АЗС на трассе со светящимся навесом
  function addGasStation(scene, x, z) {
    var group = new THREE.Group();
    var roof = new THREE.Mesh(
      new THREE.BoxGeometry(28, 1.8, 16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.45 })
    );
    roof.position.y = 7.5;
    var stripe = new THREE.Mesh(
      new THREE.BoxGeometry(28.4, 0.6, 16.4),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    stripe.position.y = 7.5;
    group.add(roof, stripe);

    [[-11, -5], [11, -5], [-11, 5], [11, 5]].forEach(function (p) {
      var col = new THREE.Mesh(new THREE.BoxGeometry(1.2, 7.5, 1.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      col.position.set(p[0], 3.75, p[1]);
      group.add(col);
    });

    var shop = new THREE.Mesh(
      new THREE.BoxGeometry(16, 5.5, 10),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    shop.position.set(0, 2.75, -14);
    group.add(shop);

    group.position.set(x, 0, z);
    scene.add(group);
    colliders.push({ minX: x - 14, maxX: x + 14, minZ: z - 19, maxZ: z - 9 });
  }

  function addSpiralTower(scene, x, z, baseW, levels, mat, accentMat) {
    var stepH = 16;
    for (var i = 0; i < levels; i++) {
      var scale = 1 - i * 0.038;
      var tier = new THREE.Mesh(new THREE.BoxGeometry(baseW * scale, stepH, baseW * scale), i % 2 === 0 ? mat : accentMat);
      tier.position.set(x, i * stepH + stepH / 2, z);
      tier.rotation.y = i * 0.14;
      tier.castShadow = true;
      scene.add(tier);
    }
    var spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 2.2, 42, 8),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    spire.position.set(x, levels * stepH + 21, z);
    scene.add(spire);
    colliders.push({ minX: x - baseW / 2 - 1.5, maxX: x + baseW / 2 + 1.5, minZ: z - baseW / 2 - 1.5, maxZ: z + baseW / 2 + 1.5 });
  }

  function addTvTower(scene, x, z) {
    var concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.3 });
    var redMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    var base = new THREE.Mesh(new THREE.CylinderGeometry(12, 22, 65, 12), concreteMat);
    base.position.set(x, 32.5, z);
    var shaft = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 12, 160, 12), concreteMat);
    shaft.position.set(x, 145, z);
    var deck = new THREE.Mesh(
      new THREE.CylinderGeometry(16, 13, 14, 16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.6 })
    );
    deck.position.set(x, 190, z);
    var needle = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 3.0, 110, 8), redMat);
    needle.position.set(x, 280, z);

    scene.add(base, shaft, deck, needle);
    colliders.push({ minX: x - 20, maxX: x + 20, minZ: z - 20, maxZ: z + 20 });
  }

  function addCableBridge(scene, x, z, angle, width) {
    var bridgeGroup = new THREE.Group();
    var deck = new THREE.Mesh(
      new THREE.BoxGeometry(width + 6, 2.2, 175),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
    );
    deck.position.y = 1.1;

    var archMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.3, metalness: 0.6 });
    var arch = new THREE.Mesh(new THREE.TorusGeometry(48, 2.2, 8, 24, Math.PI), archMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.y = 2;

    bridgeGroup.add(deck, arch);
    bridgeGroup.position.set(x, 0, z);
    bridgeGroup.rotation.y = angle;
    scene.add(bridgeGroup);
  }

  function addCoolingTower(scene, x, z) {
    var mat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 });
    var lower = new THREE.Mesh(new THREE.CylinderGeometry(20, 28, 45, 16), mat);
    lower.position.set(x, 22.5, z);
    var upper = new THREE.Mesh(new THREE.CylinderGeometry(23, 20, 34, 16), mat);
    upper.position.set(x, 62, z);
    scene.add(lower, upper);
    colliders.push({ minX: x - 26, maxX: x + 26, minZ: z - 26, maxZ: z + 26 });
  }

  function addRoadSegment(scene, x1, z1, x2, z2, width, roadMat) {
    var dx = x2 - x1, dz = z2 - z1;
    var len = Math.hypot(dx, dz);
    var angle = Math.atan2(dx, dz);
    var mat = roadMat.clone();
    mat.map = roadMat.map.clone();
    mat.map.needsUpdate = true;
    mat.map.repeat.set(1, Math.max(1, Math.round(len / 28)));

    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = angle;
    mesh.position.set((x1 + x2) / 2, 0.08, (z1 + z2) / 2);
    mesh.receiveShadow = true;
    scene.add(mesh);
  }

  // --- 3. ОПТИМИЗИРОВАННЫЙ ЛЕС (350+ ДЕРЕВЬЕВ ЧЕРЕЗ INSTANCED MESH) ---
  function buildForests(scene) {
    var treePositions = [];
    DATA.districts.forEach(function (d) {
      for (var i = 0; i < 45; i++) {
        var ang = Math.random() * Math.PI * 2;
        var rad = 180 + Math.random() * 900;
        var tx = d.x + Math.cos(ang) * rad;
        var tz = d.z + Math.sin(ang) * rad;
        if (Math.abs(tz - 650) > 120) treePositions.push({ x: tx, z: tz, s: 0.8 + Math.random() * 0.9 });
      }
    });

    // Деревья вдоль магистралей
    DATA.roads.slice(0, 8).forEach(function (r) {
      for (var s = 1; s <= 18; s++) {
        var t = s / 19;
        var side = (s % 2 === 0 ? 1 : -1) * (32 + Math.random() * 25);
        var tx = r.x1 + (r.x2 - r.x1) * t + side;
        var tz = r.z1 + (r.z2 - r.z1) * t + side;
        if (Math.abs(tz - 650) > 120) treePositions.push({ x: tx, z: tz, s: 0.9 + Math.random() * 0.7 });
      }
    });

    var count = treePositions.length;
    var trunkGeo = new THREE.CylinderGeometry(0.4, 0.6, 4.5, 6);
    var trunkMat = new THREE.MeshStandardMaterial({ color: 0x452715, roughness: 0.9 });
    var crownGeo = new THREE.DodecahedronGeometry(3.2, 0);
    var crownMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });

    var trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    var crowns = new THREE.InstancedMesh(crownGeo, crownMat, count);
    var dummy = new THREE.Object3D();

    for (var i = 0; i < count; i++) {
      var tp = treePositions[i];
      dummy.position.set(tp.x, 2.25 * tp.s, tp.z);
      dummy.scale.set(tp.s, tp.s, tp.s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tp.x, 6.2 * tp.s, tp.z);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);
    }
    scene.add(trunks, crowns);
  }

  // --- 4. ЖИВЫЕ ПЕШЕХОДЫ И ТРАФИК НА АВТОБАНАХ ---
  function spawnPedestrians(scene) {
    var shirtColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899];
    var skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d });
    var pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });

    DATA.districts.forEach(function (dist, dIdx) {
      for (let i = 0; i < 12; i++) {
        var ped = new THREE.Group();
        var sMat = new THREE.MeshStandardMaterial({ color: shirtColors[(i + dIdx) % shirtColors.length] });
        var body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.34), sMat);
        body.position.y = 1.12;
        var head = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), skinMat);
        head.position.y = 1.78;
        var lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.24), pantsMat);
        lLeg.position.set(-0.15, 0.36, 0);
        var rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.72, 0.24), pantsMat);
        rLeg.position.set(0.15, 0.36, 0);
        ped.add(body, head, lLeg, rLeg);

        ped.position.set(dist.x + (Math.random() - 0.5) * 360, 0, dist.z + (Math.random() - 0.5) * 360);
        scene.add(ped);

        pedestrians.push({
          mesh: ped, lLeg: lLeg, rLeg: rLeg,
          homeX: dist.x, homeZ: dist.z,
          angle: Math.random() * Math.PI * 2,
          speed: 2.3 + Math.random() * 1.5
        });
      }
    });
  }

  function spawnTraffic(scene) {
    var colors = [0xef4444, 0x3b82f6, 0xfacc15, 0xf8fafc, 0x10b981, 0x8b5cf6];
    var hlMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    var tlMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    for (var i = 0; i < 48; i++) {
      var road = DATA.roads[i % DATA.roads.length];
      var isBus = i % 6 === 0;
      var car = new THREE.Group();

      var body = new THREE.Mesh(
        new THREE.BoxGeometry(isBus ? 2.6 : 2.0, isBus ? 2.4 : 1.25, isBus ? 8.2 : 4.5),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.25, metalness: 0.6 })
      );
      body.position.y = isBus ? 1.55 : 0.9;

      var zFront = isBus ? 4.12 : 2.28;
      var hl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.1), hlMat);
      hl.position.set(0, 0.85, zFront);
      var tl = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.1), tlMat);
      tl.position.set(0, 0.9, -zFront);

      car.add(body, hl, tl);
      scene.add(car);

      trafficCars.push({
        mesh: car,
        road: road,
        progress: Math.random(),
        dir: i % 2 === 0 ? 1 : -1,
        speed: isBus ? 26 : (36 + Math.random() * 24)
      });
    }
  }

  // --- 5. СБОРКА МЕГАПОЛИСА ---
  function build(scene) {
    var roadTex = createRoadTexture();
    var roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78, metalness: 0.12 });

    var glassBlue = new THREE.MeshPhysicalMaterial({
      map: createFacadeTexture('#0f172a', '#38bdf8', 0.65), roughness: 0.15, metalness: 0.8, clearcoat: 1.0
    });
    var glassGold = new THREE.MeshPhysicalMaterial({
      map: createFacadeTexture('#1e293b', '#facc15', 0.55), roughness: 0.2, metalness: 0.7, clearcoat: 0.9
    });
    var panelMat = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#475569', '#fef08a', 0.45), roughness: 0.8 });
    var brickRed = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#7f1d1d', '#fde047', 0.35), roughness: 0.75 });
    var indMat = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#334155', '#94a3b8', 0.3), roughness: 0.65 });
    var cottageMat = new THREE.MeshStandardMaterial({ map: createFacadeTexture('#78350f', '#fde047', 0.6), roughness: 0.7 });

    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(32000, 32000),
      new THREE.MeshStandardMaterial({ color: 0x1a2634, roughness: 0.92 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    if (DATA.river) {
      var riverMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(32000, DATA.river.width),
        new THREE.MeshPhysicalMaterial({ color: 0x0369a1, roughness: 0.1, metalness: 0.85, clearcoat: 1.0 })
      );
      riverMesh.rotation.x = -Math.PI / 2;
      riverMesh.position.set(0, 0.03, DATA.river.z);
      scene.add(riverMesh);
    }

    var forestGroundMat = new THREE.MeshStandardMaterial({ color: 0x13331e, roughness: 0.95 });
    [
      { x: 0, z: 240, w: 460, d: 200 },
      { x: -9500, z: -8800, w: 2400, d: 2400 },
      { x: -9200, z: 9200, w: 2800, d: 2800 },
      { x: -4500, z: -4200, w: 2000, d: 2000 },
      { x: 4800, z: 4500, w: 2000, d: 2000 }
    ].forEach(function (p) {
      var patch = new THREE.Mesh(new THREE.PlaneGeometry(p.w, p.d), forestGroundMat);
      patch.rotation.x = -Math.PI / 2;
      patch.position.set(p.x, 0.02, p.z);
      scene.add(patch);
    });

    DATA.roads.forEach(function (r) { addRoadSegment(scene, r.x1, r.z1, r.x2, r.z2, r.w, roadMat); });

    // Вантовые мосты через Реку-Киклауд
    addCableBridge(scene, -680, 650, -0.78, 34);
    addCableBridge(scene, 680, 650, 0.78, 34);
    addCableBridge(scene, -1400, 650, 0, 28);
    addCableBridge(scene, 1400, 650, 0, 28);
    addCableBridge(scene, -9350, 650, 0, 38);
    addCableBridge(scene, 9700, 650, 0, 38);

    // АЗС вдоль вылетных трасс и МКАДа
    addGasStation(scene, -3200, -2900);
    addGasStation(scene, 3400, -2800);
    addGasStation(scene, -3100, 3200);
    addGasStation(scene, 3500, 3400);
    addGasStation(scene, 0, -8650);

    // Плотная придорожная застройка вдоль трасс
    DATA.roads.slice(0, 8).forEach(function (r, idx) {
      var steps = 11;
      for (var s = 1; s < steps; s++) {
        var t = s / steps;
        var offset = (idx % 2 === 0 ? 78 : -78);
        var bx = r.x1 + (r.x2 - r.x1) * t + offset;
        var bz = r.z1 + (r.z2 - r.z1) * t + 78;
        if (Math.abs(bz - 650) > 180) {
          addBoxBuilding(scene, bx, bz, 52, 36 + (s % 4) * 20, 44, s % 2 === 0 ? panelMat : glassBlue);
        }
      }
    });

    // === 1. КИКЛАУД-СИТИ (ЦЕНТР) ===
    addSpiralTower(scene, -95, -240, 42, 11, glassBlue, glassGold);
    addSpiralTower(scene, 110, -250, 46, 13, glassGold, glassBlue);
    addSpiralTower(scene, -240, -120, 36, 9, glassBlue, glassGold);
    addTvTower(scene, -340, -340);
    addBoxBuilding(scene, 0, -340, 260, 18, 16, brickRed);
    addBoxBuilding(scene, -125, -340, 22, 48, 22, brickRed);
    addBoxBuilding(scene, 125, -340, 22, 48, 22, brickRed);
    addBoxBuilding(scene, 210, -110, 48, 22, 38, glassBlue);
    addBoxBuilding(scene, -210, -110, 44, 34, 36, glassGold);
    addBoxBuilding(scene, 140, 180, 42, 85, 42, glassBlue);
    addBoxBuilding(scene, -160, 110, 38, 20, 32, indMat);

    // === 2. СЕВЕРНОЕ ТУШИНО (-9500, -8800) ===
    [[-9650, -8950], [-9350, -8980], [-9800, -8750], [-9200, -8750]].forEach(function (pos) {
      addBoxBuilding(scene, pos[0], pos[1], 75, 48, 26, panelMat);
    });
    addBoxBuilding(scene, -9680, -8650, 28, 52, 72, panelMat);
    addBoxBuilding(scene, -9300, -8600, 48, 16, 34, indMat);
    var stadium = new THREE.Mesh(
      new THREE.CylinderGeometry(75, 65, 26, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide })
    );
    stadium.position.set(-9500, 13, -9150);
    scene.add(stadium);
    colliders.push({ minX: -9570, maxX: -9430, minZ: -9220, maxZ: -9080 });

    // === 3. НОВО-СТАЛЬСК (9800, -8500) ===
    addBoxBuilding(scene, 9600, -8300, 65, 18, 38, indMat);
    addBoxBuilding(scene, 9950, -8350, 58, 24, 42, indMat);
    addBoxBuilding(scene, 9500, -8650, 70, 28, 45, indMat);
    addCoolingTower(scene, 10050, -8680);
    addCoolingTower(scene, 9920, -8750);

    // === 4. ЗАГОРОДНЫЙ ПОСАД (-9200, 9200) ===
    [[-9380, 9050], [-9050, 9080], [-9360, 9380], [-9020, 9360], [-9200, 9520], [-9500, 9220]].forEach(function (c) {
      addBoxBuilding(scene, c[0], c[1], 32, 14, 26, cottageMat);
    });

    // === 5. АЭРОПОРТ «ВНУКОВО-КИКЛАУД» (9600, 9400) ===
    addBoxBuilding(scene, 9350, 9120, 110, 28, 48, glassBlue);
    var dome = new THREE.Mesh(
      new THREE.SphereGeometry(34, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
      glassBlue
    );
    dome.position.set(9350, 28, 9120);
    scene.add(dome);
    addBoxBuilding(scene, 9240, 9220, 14, 65, 14, glassGold);

    var runwayTex = createRunwayTexture();
    var runwayMat = new THREE.MeshStandardMaterial({ map: runwayTex, roughness: 0.72 });
    [9720, 9860].forEach(function (rx) {
      var rw = new THREE.Mesh(new THREE.PlaneGeometry(38, 650), runwayMat);
      rw.rotation.x = -Math.PI / 2;
      rw.position.set(rx, 0.09, 9450);
      scene.add(rw);
    });

    // Маркеры POI
    DATA.poi.forEach(function (p) {
      var group = new THREE.Group();
      var ring = new THREE.Mesh(
        new THREE.CylinderGeometry(4.5, 4.5, 0.25, 24),
        new THREE.MeshStandardMaterial({ color: p.color, emissive: p.color, emissiveIntensity: 0.8 })
      );
      ring.position.y = 0.12;
      var beacon = new THREE.Mesh(
        new THREE.OctahedronGeometry(1.2, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: p.color, emissiveIntensity: 0.95 })
      );
      beacon.position.y = 3.5;
      group.add(ring, beacon);
      group.position.set(p.x, 0, p.z);
      scene.add(group);
      poiMeshes.push({ data: p, group: group, beacon: beacon });
    });

    buildForests(scene);
    spawnPedestrians(scene);
    spawnTraffic(scene);

    return { colliders: colliders, poiMeshes: poiMeshes, pedestrians: pedestrians, trafficCars: trafficCars };
  }

  // --- 6. ОБНОВЛЕНИЕ ЖИВОГО МИРА (ПЕШЕХОДЫ + ТРАФИК) ---
  function updateWorld(dt, time) {
    for (var i = 0; i < pedestrians.length; i++) {
      var p = pedestrians[i];
      var nx = p.mesh.position.x + Math.sin(p.angle) * p.speed * dt;
      var nz = p.mesh.position.z + Math.cos(p.angle) * p.speed * dt;
      if (Math.hypot(nx - p.homeX, nz - p.homeZ) > 300 || checkCollision(nx, nz, 0.8)) {
        p.angle += Math.PI * 0.65;
      } else {
        p.mesh.position.x = nx;
        p.mesh.position.z = nz;
      }
      p.mesh.rotation.y = p.angle;
      p.lLeg.rotation.x = Math.sin(time * 6 + i) * 0.55;
      p.rLeg.rotation.x = -Math.sin(time * 6 + i) * 0.55;
    }

    for (var j = 0; j < trafficCars.length; j++) {
      var tc = trafficCars[j];
      var r = tc.road;
      var dx = r.x2 - r.x1;
      var dz = r.z2 - r.z1;
      var len = Math.hypot(dx, dz) || 1;
      tc.progress += (tc.speed * dt * tc.dir) / len;
      if (tc.progress > 1) tc.progress = 0;
      if (tc.progress < 0) tc.progress = 1;

      var angle = Math.atan2(dx * tc.dir, dz * tc.dir);
      var laneOffset = 6.5;
      var perpX = Math.cos(angle) * laneOffset;
      var perpZ = -Math.sin(angle) * laneOffset;

      tc.mesh.position.set(
        r.x1 + dx * tc.progress + perpX,
        0,
        r.z1 + dz * tc.progress + perpZ
      );
      tc.mesh.rotation.y = angle;
    }
  }

  function checkCollision(x, z, radius) {
    var rad = radius || 0.8;
    for (var i = 0; i < colliders.length; i++) {
      var c = colliders[i];
      if (x + rad > c.minX && x - rad < c.maxX && z + rad > c.minZ && z - rad < c.maxZ) return true;
    }
    return false;
  }

  function getCurrentDistrict(x, z) {
    var closest = DATA.districts[0], minD = Infinity;
    for (var i = 0; i < DATA.districts.length; i++) {
      var d = DATA.districts[i];
      var dist = Math.hypot(x - d.x, z - d.z);
      if (dist < minD) { minD = dist; closest = d; }
    }
    return closest;
  }

  function drawMapCanvas(ctx, w, h, px, pz, pRot, target, isMini) {
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, w, h);

    var halfWorld = DATA.worldHalfSize || 15000;
    var scale = isMini ? 0.045 : (w / (halfWorld * 2));
    var cx = w / 2, cy = h / 2;

    function toScreen(wx, wz) {
      if (isMini) return { x: cx + (wx - px) * scale, y: cy + (wz - pz) * scale };
      return { x: cx + wx * scale, y: cy + wz * scale };
    }

    if (DATA.river) {
      var rPt = toScreen(0, DATA.river.z);
      ctx.fillStyle = 'rgba(3, 105, 161, 0.55)';
      ctx.fillRect(0, rPt.y - Math.max(2, (DATA.river.width * scale) / 2), w, Math.max(4, DATA.river.width * scale));
    }

    DATA.districts.forEach(function (d) {
      var pt = toScreen(d.x, d.z);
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

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = isMini ? 3.5 : 2;
    DATA.roads.forEach(function (r) {
      var p1 = toScreen(r.x1, r.z1);
      var p2 = toScreen(r.x2, r.z2);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    });

    // Трафик на мини-карте
    if (isMini) {
      ctx.fillStyle = '#f87171';
      for (var t = 0; t < trafficCars.length; t++) {
        var tp = toScreen(trafficCars[t].mesh.position.x, trafficCars[t].mesh.position.z);
        if (tp.x > 0 && tp.x < w && tp.y > 0 && tp.y < h) ctx.fillRect(tp.x - 1.5, tp.y - 1.5, 3, 3);
      }
    }

    DATA.poi.forEach(function (p) {
      var pt = toScreen(p.x, p.z);
      ctx.fillStyle = p.hex || '#38bdf8';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, isMini ? 4 : 3.5, 0, Math.PI * 2); ctx.fill();
    });

    if (target && target.visible) {
      var pStart = toScreen(px, pz);
      var pEnd = toScreen(target.x, target.z);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(pStart.x, pStart.y); ctx.lineTo(pEnd.x, pEnd.y); ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(pEnd.x, pEnd.y, 5, 0, Math.PI * 2); ctx.fill();
    }

    var pMe = toScreen(px, pz);
    ctx.save();
    ctx.translate(pMe.x, pMe.y);
    ctx.rotate(-pRot);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(4.5, 5); ctx.lineTo(-4.5, 5);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  return { build: build, updateWorld: updateWorld, checkCollision: checkCollision, getCurrentDistrict: getCurrentDistrict, drawMapCanvas: drawMapCanvas };
})();
