window.KIKLAUD_WORLD = (function () {
  var DATA = window.KIKLAUD_DATA;
  var colliders = [];
  var poiMeshes = [];
  var pedestrians = [];
  var trafficCars = [];
  var speedCameras = [];
  var streetLampBulbs = [];
  var minimapScale = 0.065;

  function setMinimapZoom(mult) {
    minimapScale = Math.max(0.015, Math.min(0.28, minimapScale * mult));
  }

  // --- 1. ПРОЦЕДУРНЫЕ PBR-ТЕКСТУРЫ ---
  function createRoadTexture() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#1e232d';
    ctx.fillRect(0, 0, 256, 256);

    for (var i = 0; i < 3500; i++) {
      var v = 24 + Math.random() * 18;
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + (v + 4) + ')';
      ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
    }

    ctx.fillStyle = '#facc15';
    ctx.fillRect(123, 0, 3, 256);
    ctx.fillRect(130, 0, 3, 256);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(8, 0, 4, 256);
    ctx.fillRect(244, 0, 4, 256);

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
        ctx.fillStyle = Math.random() < (litChance || 0.5) ? winHex : '#0f172a';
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

  // --- 2. АРХИТЕКТУРА И СТРОИТЕЛЬСТВО ---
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

  function addSpiralTower(scene, x, z, baseW, levels, mat, accentMat) {
    var stepH = 16;
    for (var i = 0; i < levels; i++) {
      var scale = 1 - i * 0.036;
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

  function addExactBridge(scene, x, z, angle, roadWidth, riverWidth) {
    var bridgeGroup = new THREE.Group();
    var bridgeLen = riverWidth + 46;

    var deck = new THREE.Mesh(
      new THREE.BoxGeometry(roadWidth + 8, 1.4, bridgeLen),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 })
    );
    deck.position.y = 0.75;

    var railMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.5 });
    var leftRail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, bridgeLen), railMat);
    leftRail.position.set(-(roadWidth / 2 + 3.4), 1.8, 0);
    var rightRail = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, bridgeLen), railMat);
    rightRail.position.set(roadWidth / 2 + 3.4, 1.8, 0);

    var arch = new THREE.Mesh(new THREE.TorusGeometry(bridgeLen * 0.42, 1.8, 8, 24, Math.PI), railMat);
    arch.rotation.y = Math.PI / 2;
    arch.position.y = 1.4;

    bridgeGroup.add(deck, leftRail, rightRail, arch);
    bridgeGroup.position.set(x, 0, z);
    bridgeGroup.rotation.y = angle;
    scene.add(bridgeGroup);
  }

  // Рамка камеры фиксации скорости на автобане (лимит 130 км/ч)
  function addSpeedCameraGantry(scene, x, z, angle, roadWidth) {
    var gantry = new THREE.Group();
    var metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.3 });
    var halfW = roadWidth / 2 + 2.5;

    var p1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.5, 0.9), metalMat);
    p1.position.set(-halfW, 4.25, 0);
    var p2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.5, 0.9), metalMat);
    p2.position.set(halfW, 4.25, 0);
    var beam = new THREE.Mesh(new THREE.BoxGeometry(roadWidth + 6, 0.8, 0.8), metalMat);
    beam.position.set(0, 8.2, 0);

    var camBox = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 1.1, 1.1),
      new THREE.MeshStandardMaterial({ color: 0x0f172a })
    );
    camBox.position.set(0, 8.2, 0);

    var flash = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.4, 1.2),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    flash.position.set(0, 8.2, 0);

    gantry.add(p1, p2, beam, camBox, flash);
    gantry.position.set(x, 0, z);
    gantry.rotation.y = angle;
    scene.add(gantry);

    speedCameras.push({ x: x, z: z, limitKmh: 130, cooldown: 0 });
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

  function addGasStation(scene, x, z) {
    var group = new THREE.Group();
    var roof = new THREE.Mesh(
      new THREE.BoxGeometry(28, 1.8, 16),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0369a1, emissiveIntensity: 0.4 })
    );
    roof.position.y = 7.5;
    var stripe = new THREE.Mesh(new THREE.BoxGeometry(28.4, 0.6, 16.4), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    stripe.position.y = 7.5;
    group.add(roof, stripe);

    [[-11, -5], [11, -5], [-11, 5], [11, 5]].forEach(function (p) {
      var col = new THREE.Mesh(new THREE.BoxGeometry(1.2, 7.5, 1.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      col.position.set(p[0], 3.75, p[1]);
      group.add(col);
    });

    var shop = new THREE.Mesh(new THREE.BoxGeometry(16, 5.5, 10), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    shop.position.set(0, 2.75, -14);
    group.add(shop);

    group.position.set(x, 0, z);
    scene.add(group);
    colliders.push({ minX: x - 14, maxX: x + 14, minZ: z - 19, maxZ: z - 9 });
  }

  function addRoadSegment(scene, x1, z1, x2, z2, width, roadMat, sidewalkMat) {
    var dx = x2 - x1, dz = z2 - z1;
    var len = Math.hypot(dx, dz);
    var angle = Math.atan2(dx, dz);
    var cx = (x1 + x2) / 2;
    var cz = (z1 + z2) / 2;

    if (sidewalkMat) {
      var sw = new THREE.Mesh(new THREE.PlaneGeometry(width + 10, len + 6), sidewalkMat);
      sw.rotation.x = -Math.PI / 2;
      sw.rotation.z = angle;
      sw.position.set(cx, 0.04, cz);
      sw.receiveShadow = true;
      scene.add(sw);
    }

    var mat = roadMat.clone();
    mat.map = roadMat.map.clone();
    mat.map.needsUpdate = true;
    mat.map.repeat.set(1, Math.max(1, Math.round(len / 28)));

    var mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, len), mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = angle;
    mesh.position.set(cx, 0.08, cz);
    mesh.receiveShadow = true;
    scene.add(mesh);

    if (DATA.river) {
      var rz = DATA.river.z;
      if ((z1 < rz && z2 > rz) || (z1 > rz && z2 < rz)) {
        var t = (rz - z1) / (z2 - z1);
        var crossX = x1 + dx * t;
        addExactBridge(scene, crossX, rz, angle, width, DATA.river.width);
      }
    }
  }

  // --- 3. 3D-ИНТЕРЬЕР ЛИЧНОЙ НЕДВИЖИМОСТИ (НА ВЫСОТЕ Y = 2000) ---
  function buildInterior(scene) {
    var baseY = 2000;
    var floor = new THREE.Mesh(
      new THREE.BoxGeometry(24, 0.5, 20),
      new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.45 })
    );
    floor.position.set(0, baseY - 0.25, 0);

    var wallMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 });
    var glassMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, roughness: 0.1 });

    // Стены и панорамное окно с видом на небо
    var backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 0.5), glassMat);
    backWall.position.set(0, baseY + 3, -10);
    var frontWall = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 0.5), wallMat);
    frontWall.position.set(0, baseY + 3, 10);
    var leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6, 20), wallMat);
    leftWall.position.set(-12, baseY + 3, 0);
    var rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6, 20), wallMat);
    rightWall.position.set(12, baseY + 3, 0);
    var ceiling = new THREE.Mesh(new THREE.BoxGeometry(24, 0.5, 20), wallMat);
    ceiling.position.set(0, baseY + 6, 0);

    // Мебель: Диван, Журнальный столик, Рабочий стол, Кровать и Неоновая подсветка
    var sofa = new THREE.Mesh(new THREE.BoxGeometry(5.5, 1.2, 2.2), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
    sofa.position.set(-4, baseY + 0.6, -4);
    var table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.6, 1.6), new THREE.MeshStandardMaterial({ color: 0xd97706 }));
    table.position.set(-4, baseY + 0.3, -1.2);
    var bed = new THREE.Mesh(new THREE.BoxGeometry(4.5, 1.0, 5.2), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    bed.position.set(6.5, baseY + 0.5, -5.5);

    var neonStrip = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.2, 0.2),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    neonStrip.position.set(0, baseY + 5.6, -9.6);

    // Свет внутри комнаты
    var roomLight = new THREE.PointLight(0xfef08a, 1.2, 30);
    roomLight.position.set(0, baseY + 5, 0);

    // Кольцо выхода из квартиры
    var exitRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.8, 1.8, 0.15, 24),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e })
    );
    exitRing.position.set(0, baseY + 0.08, 7.5);

    scene.add(floor, backWall, frontWall, leftWall, rightWall, ceiling, sofa, table, bed, neonStrip, roomLight, exitRing);
  }

  // --- 4. КВАРТАЛЫ, УЛИЧНЫЕ ФОНАРИ И ТРОТУАРЫ ---
  function buildCityDistrictGrid(scene, centerX, centerZ, roadMat, sidewalkMat, buildingMat, floorsMin, floorsMax) {
    var step = 140;
    var offsets = [-step, 0, step];
    var poleGeo = new THREE.CylinderGeometry(0.14, 0.2, 7.5, 6);
    var poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 });
    var bulbGeo = new THREE.BoxGeometry(0.9, 0.22, 0.35);

    offsets.forEach(function (off) {
      addRoadSegment(scene, centerX - step * 1.4, centerZ + off, centerX + step * 1.4, centerZ + off, 18, roadMat, sidewalkMat);
      addRoadSegment(scene, centerX + off, centerZ - step * 1.4, centerX + off, centerZ + step * 1.4, 18, roadMat, sidewalkMat);

      // Фонарные столбы вдоль улиц
      var bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      streetLampBulbs.push(bulbMat);
      var pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.set(centerX + off + 10.5, 3.75, centerZ + off + 10.5);
      var bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(centerX + off + 9.8, 7.4, centerZ + off + 10.5);
      scene.add(pole, bulb);
    });

    var blockCenters = [-step / 2, step / 2];
    blockCenters.forEach(function (bx) {
      blockCenters.forEach(function (bz) {
        var wx = centerX + bx;
        var wz = centerZ + bz;
        if (Math.abs(bx) < 80 && Math.abs(bz) < 80 && centerX === 0 && centerZ === 0) return;

        var h = floorsMin + Math.random() * (floorsMax - floorsMin);
        addBoxBuilding(scene, wx - 24, wz - 24, 38, h, 36, buildingMat);
        addBoxBuilding(scene, wx + 24, wz + 24, 38, h * 0.85, 36, buildingMat);
      });
    });

    spawnSidewalkPedestrians(scene, centerX - step * 1.3, centerZ + 11.5, centerX + step * 1.3, centerZ + 11.5, 6);
    spawnSidewalkPedestrians(scene, centerX + 11.5, centerZ - step * 1.3, centerX + 11.5, centerZ + step * 1.3, 6);
  }

  function spawnSidewalkPedestrians(scene, x1, z1, x2, z2, count) {
    var shirtColors = [0xef4444, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xec4899];
    var skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c27d });
    var pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });

    for (var i = 0; i < count; i++) {
      var ped = new THREE.Group();
      var sMat = new THREE.MeshStandardMaterial({ color: shirtColors[i % shirtColors.length] });
      var body = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.86, 0.32), sMat);
      body.position.y = 1.12;
      var head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), skinMat);
      head.position.y = 1.76;
      var lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.24), pantsMat);
      lLeg.position.set(-0.15, 0.35, 0);
      var rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.7, 0.24), pantsMat);
      rLeg.position.set(0.15, 0.35, 0);
      ped.add(body, head, lLeg, rLeg);

      var t = Math.random();
      ped.position.set(x1 + (x2 - x1) * t, 0.05, z1 + (z2 - z1) * t);
      scene.add(ped);

      pedestrians.push({
        mesh: ped, lLeg: lLeg, rLeg: rLeg,
        x1: x1, z1: z1, x2: x2, z2: z2,
        t: t, dir: i % 2 === 0 ? 1 : -1,
        speed: 2.2 + Math.random() * 1.1
      });
    }
  }

  function buildForests(scene) {
    var treePositions = [];
    DATA.districts.forEach(function (d) {
      for (var i = 0; i < 45; i++) {
        var ang = Math.random() * Math.PI * 2;
        var rad = 260 + Math.random() * 900;
        var tx = d.x + Math.cos(ang) * rad;
        var tz = d.z + Math.sin(ang) * rad;
        if (Math.abs(tz - 650) > 140) treePositions.push({ x: tx, z: tz, s: 0.9 + Math.random() * 0.8 });
      }
    });

    var count = treePositions.length;
    var trunkGeo = new THREE.CylinderGeometry(0.45, 0.65, 4.5, 6);
    var trunkMat = new THREE.MeshStandardMaterial({ color: 0x452715, roughness: 0.9 });
    var crownGeo = new THREE.DodecahedronGeometry(3.4, 0);
    var crownMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.8 });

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
        mesh: car, road: road, progress: Math.random(),
        dir: i % 2 === 0 ? 1 : -1,
        speed: isBus ? 26 : (36 + Math.random() * 24)
      });
    }
  }

  // --- 5. СБОРКА МЕГАПОЛИСА ---
  function build(scene) {
    var roadTex = createRoadTexture();
    var roadMat = new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.78, metalness: 0.12 });
    var sidewalkMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });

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
      new THREE.MeshStandardMaterial({ color: 0x1e3528, roughness: 0.95 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    var cityPadMat = new THREE.MeshStandardMaterial({ color: 0x262d38, roughness: 0.9 });
    DATA.districts.forEach(function (d) {
      var pad = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), cityPadMat);
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(d.x, 0.02, d.z);
      pad.receiveShadow = true;
      scene.add(pad);
    });

    if (DATA.river) {
      var riverMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(32000, DATA.river.width),
        new THREE.MeshPhysicalMaterial({ color: 0x0284c7, roughness: 0.12, metalness: 0.85, clearcoat: 1.0 })
      );
      riverMesh.rotation.x = -Math.PI / 2;
      riverMesh.position.set(0, 0.03, DATA.river.z);
      scene.add(riverMesh);

      [-DATA.river.width / 2 - 4, DATA.river.width / 2 + 4].forEach(function (embOffset) {
        var emb = new THREE.Mesh(new THREE.BoxGeometry(32000, 1.4, 8), sidewalkMat);
        emb.position.set(0, 0.7, DATA.river.z + embOffset);
        scene.add(emb);
      });
    }

    DATA.roads.forEach(function (r) { addRoadSegment(scene, r.x1, r.z1, r.x2, r.z2, r.w, roadMat, sidewalkMat); });

    // Камеры скорости на 4 вылетных автобанах
    DATA.roads.slice(0, 4).forEach(function (r) {
      var mx = (r.x1 + r.x2) * 0.45;
      var mz = (r.z1 + r.z2) * 0.45;
      var ang = Math.atan2(r.x2 - r.x1, r.z2 - r.z1);
      addSpeedCameraGantry(scene, mx, mz, ang, r.w);
    });

    addGasStation(scene, -3200, -2900);
    addGasStation(scene, 3400, -2800);
    addGasStation(scene, -3100, 3200);
    addGasStation(scene, 3500, 3400);

    // 5 городов
    buildCityDistrictGrid(scene, 0, 0, roadMat, sidewalkMat, glassBlue, 45, 95);
    addSpiralTower(scene, -95, -240, 42, 11, glassBlue, glassGold);
    addSpiralTower(scene, 110, -250, 46, 13, glassGold, glassBlue);
    addTvTower(scene, -340, -340);
    addBoxBuilding(scene, 0, -340, 240, 18, 16, brickRed);
    addBoxBuilding(scene, -115, -340, 22, 48, 22, brickRed);
    addBoxBuilding(scene, 115, -340, 22, 48, 22, brickRed);

    buildCityDistrictGrid(scene, -9500, -8800, roadMat, sidewalkMat, panelMat, 32, 54);
    var stadium = new THREE.Mesh(
      new THREE.CylinderGeometry(75, 65, 26, 24, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, side: THREE.DoubleSide })
    );
    stadium.position.set(-9500, 13, -9150);
    scene.add(stadium);
    colliders.push({ minX: -9570, maxX: -9430, minZ: -9220, maxZ: -9080 });

    buildCityDistrictGrid(scene, 9800, -8500, roadMat, sidewalkMat, indMat, 18, 34);
    addCoolingTower(scene, 10050, -8680);
    addCoolingTower(scene, 9920, -8750);

    buildCityDistrictGrid(scene, -9200, 9200, roadMat, sidewalkMat, cottageMat, 10, 16);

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
    spawnSidewalkPedestrians(scene, 9260, 9160, 9450, 9160, 8);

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

    buildInterior(scene);
    buildForests(scene);
    spawnTraffic(scene);

    return {
      colliders: colliders,
      poiMeshes: poiMeshes,
      pedestrians: pedestrians,
      trafficCars: trafficCars,
      speedCameras: speedCameras
    };
  }

  function updateWorld(dt, time) {
    for (var i = 0; i < pedestrians.length; i++) {
      var p = pedestrians[i];
      var dx = p.x2 - p.x1;
      var dz = p.z2 - p.z1;
      var len = Math.hypot(dx, dz) || 1;

      p.t += (p.speed * dt * p.dir) / len;
      if (p.t >= 1) { p.t = 1; p.dir = -1; }
      if (p.t <= 0) { p.t = 0; p.dir = 1; }

      p.mesh.position.x = p.x1 + dx * p.t;
      p.mesh.position.z = p.z1 + dz * p.t;
      p.mesh.rotation.y = Math.atan2(dx * p.dir, dz * p.dir);
      p.lLeg.rotation.x = Math.sin(time * 7 + i) * 0.55;
      p.rLeg.rotation.x = -Math.sin(time * 7 + i) * 0.55;
    }

    for (var j = 0; j < trafficCars.length; j++) {
      var tc = trafficCars[j];
      var r = tc.road;
      var rdx = r.x2 - r.x1;
      var rdz = r.z2 - r.z1;
      var rlen = Math.hypot(rdx, rdz) || 1;
      tc.progress += (tc.speed * dt * tc.dir) / rlen;
      if (tc.progress > 1) tc.progress = 0;
      if (tc.progress < 0) tc.progress = 1;

      var angle = Math.atan2(rdx * tc.dir, rdz * tc.dir);
      var laneOffset = 6.5;
      tc.mesh.position.set(
        r.x1 + rdx * tc.progress + Math.cos(angle) * laneOffset,
        0,
        r.z1 + rdz * tc.progress - Math.sin(angle) * laneOffset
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
    var scale = isMini ? minimapScale : (w / (halfWorld * 2));
    var cx = w / 2, cy = h / 2;

    function toScreen(wx, wz) {
      if (isMini) return { x: cx + (wx - px) * scale, y: cy + (wz - pz) * scale };
      return { x: cx + wx * scale, y: cy + wz * scale };
    }

    if (DATA.river) {
      var rPt = toScreen(0, DATA.river.z);
      ctx.fillStyle = 'rgba(2, 132, 199, 0.6)';
      ctx.fillRect(0, rPt.y - Math.max(2, (DATA.river.width * scale) / 2), w, Math.max(4, DATA.river.width * scale));
    }

    DATA.districts.forEach(function (d) {
      var pt = toScreen(d.x, d.z);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(10, d.radius * scale), 0, Math.PI * 2);
      ctx.fill();

      if (pt.x > -40 && pt.x < w + 40 && pt.y > -20 && pt.y < h + 20) {
        ctx.fillStyle = '#cbd5e1';
        ctx.font = isMini ? 'bold 9px sans-serif' : 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(d.shortName, pt.x, pt.y - 8);
      }
    });

    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = isMini ? Math.max(2, 24 * scale) : 2.2;
    DATA.roads.forEach(function (r) {
      var p1 = toScreen(r.x1, r.z1);
      var p2 = toScreen(r.x2, r.z2);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    });

    // Камеры скорости на карте
    if (isMini) {
      ctx.fillStyle = '#ef4444';
      for (var c = 0; c < speedCameras.length; c++) {
        var cp = toScreen(speedCameras[c].x, speedCameras[c].z);
        if (cp.x > 0 && cp.x < w && cp.y > 0 && cp.y < h) {
          ctx.beginPath(); ctx.arc(cp.x, cp.y, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }

      ctx.fillStyle = '#f87171';
      for (var t = 0; t < trafficCars.length; t++) {
        var tp = toScreen(trafficCars[t].mesh.position.x, trafficCars[t].mesh.position.z);
        if (tp.x > 0 && tp.x < w && tp.y > 0 && tp.y < h) ctx.fillRect(tp.x - 1.5, tp.y - 1.5, 3, 3);
      }
    }

    DATA.poi.forEach(function (p) {
      var pt = toScreen(p.x, p.z);
      ctx.fillStyle = p.hex || '#38bdf8';
      ctx.beginPath(); ctx.arc(pt.x, pt.y, isMini ? 4.5 : 4, 0, Math.PI * 2); ctx.fill();
    });

    if (target && target.visible) {
      var pStart = toScreen(px, pz);
      var pEnd = toScreen(target.x, target.z);

      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([5, 4]);
      ctx.beginPath(); ctx.moveTo(pStart.x, pStart.y); ctx.lineTo(pEnd.x, pEnd.y); ctx.stroke();
      ctx.setLineDash([]);

      var drawX = Math.max(10, Math.min(w - 10, pEnd.x));
      var drawY = Math.max(10, Math.min(h - 10, pEnd.y));
      ctx.fillStyle = '#4ade80';
      ctx.beginPath(); ctx.arc(drawX, drawY, 5.5, 0, Math.PI * 2); ctx.fill();
    }

    var pMe = toScreen(px, pz);
    ctx.save();
    ctx.translate(pMe.x, pMe.y);
    ctx.rotate(-pRot);
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.moveTo(0, -7); ctx.lineTo(5, 6); ctx.lineTo(-5, 6);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  return {
    build: build,
    updateWorld: updateWorld,
    checkCollision: checkCollision,
    getCurrentDistrict: getCurrentDistrict,
    drawMapCanvas: drawMapCanvas,
    setMinimapZoom: setMinimapZoom
  };
})();
