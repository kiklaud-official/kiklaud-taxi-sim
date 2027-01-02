window.KIKLAUD_3D = (function () {
  var scene, camera, renderer;
  var player = { x: 0, z: 0, yaw: 0, speed: 0, steer: 0 };
  var cockpitGroup, wheelMesh;
  var trafficCars = [];
  var buildings = [];
  var roadWorks = [];
  var navTarget = null;

  var LOCATIONS = [
    { id: 'azs', name: 'АЗС «Киклауд-Нефть» и СТО', x: 44, z: -120, w: 32, d: 26, h: 10, color: 0xeab308, action: 'services' },
    { id: 'birzha', name: 'Логистический Терминал (Офиц. рейсы)', x: -48, z: -280, w: 42, d: 34, h: 18, color: 0x0284c7, action: 'jobs_white' },
    { id: 'salon', name: 'Автосалон и Перекуп Б/У', x: 320, z: -240, w: 44, d: 32, h: 16, color: 0x16a34a, action: 'garage' },
    { id: 'grey', name: 'База «ВторЧерМет» (Серый нал)', x: -320, z: -420, w: 40, d: 32, h: 14, color: 0xe11d48, action: 'jobs_grey' },
    { id: 'jk', name: 'ЖК «Столичный» (Переезд по СНГ)', x: 320, z: -580, w: 42, d: 36, h: 52, color: 0x7c3aed, action: 'cities' },
    { id: 'azs2', name: 'АЗС «Южная» и СТО', x: -320, z: 240, w: 32, d: 26, h: 10, color: 0xeab308, action: 'services' },
    { id: 'taxi_park', name: 'Таксопарк «Комфорт+»', x: 48, z: 320, w: 38, d: 30, h: 15, color: 0xf59e0b, action: 'taxi' }
  ];

  function createSignTexture(title, accentHex) {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 25px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 64);
    return new THREE.CanvasTexture(c);
  }

  function createFacadeTexture(baseColor, winColor, cols, rows) {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, 256, 512);
    var padX = 256 / cols;
    var padY = 512 / rows;
    for (var r = 1; r < rows - 1; r++) {
      for (var col = 0; col < cols; col++) {
        ctx.fillStyle = Math.random() > 0.32 ? winColor : '#090d16';
        ctx.fillRect(col * padX + 8, r * padY + 6, padX - 16, padY - 12);
      }
    }
    return new THREE.CanvasTexture(c);
  }

  function init(containerId) {
    var box = document.getElementById(containerId);
    box.innerHTML = '';

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e293b);
    scene.fog = new THREE.FogExp2(0x1e293b, 0.0012);

    camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.2, 1100);
    scene.add(camera);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    box.appendChild(renderer.domElement);

    var hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xfde68a, 1.15);
    sun.position.set(250, 400, 180);
    scene.add(sun);

    buildMegaCity();
    buildRoadWorks();
    buildCockpit();
    buildTraffic();

    if (window.KIKLAUD_LIFE) {
      window.KIKLAUD_LIFE.initLife(scene);
    }
    if (window.KIKLAUD_PHYS) {
      window.KIKLAUD_PHYS.buildTrafficLights(scene);
    }

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  function buildMegaCity() {
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(7500, 7500),
      new THREE.MeshLambertMaterial({ color: 0x14532d })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    if (window.KIKLAUD_PHYS) {
      window.KIKLAUD_PHYS.clearColliders();
    }

    var roadMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    var lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    var sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x475569 });

    var avenues = [-1120, -840, -560, -280, 0, 280, 560, 840, 1120];
    avenues.forEach(function (pos) {
      var rZ = new THREE.Mesh(new THREE.PlaneGeometry(26, 2400), roadMat);
      rZ.rotation.x = -Math.PI / 2;
      rZ.position.set(pos, 0.03, 0);
      scene.add(rZ);

      var rX = new THREE.Mesh(new THREE.PlaneGeometry(2400, 26), roadMat);
      rX.rotation.x = -Math.PI / 2;
      rX.position.set(0, 0.035, pos);
      scene.add(rX);

      if (Math.abs(pos) <= 560) {
        for (var d = -1120; d <= 1120; d += 24) {
          var dashZ = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 10), lineMat);
          dashZ.rotation.x = -Math.PI / 2;
          dashZ.position.set(pos, 0.05, d);
          scene.add(dashZ);

          var dashX = new THREE.Mesh(new THREE.PlaneGeometry(10, 0.4), lineMat);
          dashX.rotation.x = -Math.PI / 2;
          dashX.position.set(d, 0.055, pos);
          scene.add(dashX);
        }
      }
    });

    var facades = [
      new THREE.MeshLambertMaterial({ map: createFacadeTexture('#1e293b', '#fde047', 4, 12) }),
      new THREE.MeshLambertMaterial({ map: createFacadeTexture('#0f172a', '#38bdf8', 6, 18) }),
      new THREE.MeshLambertMaterial({ map: createFacadeTexture('#334155', '#fed7aa', 5, 7) }),
      new THREE.MeshLambertMaterial({ map: createFacadeTexture('#1e1b4b', '#c084fc', 3, 4) })
    ];

    for (var gx = -1120; gx < 1120; gx += 280) {
      for (var gz = -1120; gz < 1120; gz += 280) {
        var blockCenterX = gx + 140;
        var blockCenterZ = gz + 140;

        var island = new THREE.Mesh(new THREE.BoxGeometry(246, 0.25, 246), sidewalkMat);
        island.position.set(blockCenterX, 0.12, blockCenterZ);
        scene.add(island);

        var offsets = [
          { dx: -68, dz: -68 }, { dx: 68, dz: -68 },
          { dx: -68, dz: 68 },  { dx: 68, dz: 68 }
        ];

        offsets.forEach(function (off, idx) {
          var bx = blockCenterX + off.dx;
          var bz = blockCenterZ + off.dz;

          var conflict = LOCATIONS.some(function (loc) {
            return Math.abs(loc.x - bx) < 48 && Math.abs(loc.z - bz) < 48;
          });
          if (conflict) return;

          var seed = Math.abs(Math.sin(bx * 0.01 + bz * 0.02));
          var typeIdx = Math.floor(seed * facades.length);
          var bh = typeIdx === 1 ? (55 + seed * 45) : (typeIdx === 3 ? 14 : (22 + seed * 28));
          var bw = typeIdx === 3 ? 56 : (32 + (idx % 2) * 10);
          var bd = typeIdx === 3 ? 44 : 32;

          var bMesh = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), facades[typeIdx]);
          bMesh.position.set(bx, bh / 2 + 0.25, bz);
          scene.add(bMesh);

          if (window.KIKLAUD_PHYS) {
            window.KIKLAUD_PHYS.registerBoxCollider(bx, bz, bw, bd);
          }

          var treeTrunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.3, 0.4, 4),
            new THREE.MeshLambertMaterial({ color: 0x451a03 })
          );
          treeTrunk.position.set(bx - off.dx * 0.62, 2.2, bz);
          scene.add(treeTrunk);

          var crown = new THREE.Mesh(
            new THREE.DodecahedronGeometry(3.2),
            new THREE.MeshLambertMaterial({ color: 0x15803d })
          );
          crown.position.set(bx - off.dx * 0.62, 5.5, bz);
          scene.add(crown);
        });
      }
    }

    LOCATIONS.forEach(function (loc) {
      var group = new THREE.Group();
      group.position.set(loc.x, 0, loc.z);

      var body = new THREE.Mesh(
        new THREE.BoxGeometry(loc.w, loc.h, loc.d),
        new THREE.MeshLambertMaterial({ color: 0x0f172a })
      );
      body.position.y = loc.h / 2;
      group.add(body);

      var trim = new THREE.Mesh(
        new THREE.BoxGeometry(loc.w + 0.8, 1.0, loc.d + 0.8),
        new THREE.MeshBasicMaterial({ color: loc.color })
      );
      trim.position.y = loc.h;
      group.add(trim);

      var hexStr = '#' + loc.color.toString(16).padStart(6, '0');
      var signTex = createSignTexture(loc.name, hexStr);
      var signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(loc.w * 0.92, 6),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      var faceDir = (loc.x % 280) > 0 ? -1 : 1;
      signBoard.position.set(faceDir * (loc.w / 2 + 0.25), loc.h - 3.8, 0);
      signBoard.rotation.y = faceDir * (Math.PI / 2);
      group.add(signBoard);

      var pad = new THREE.Mesh(
        new THREE.RingGeometry(4.0, 5.2, 32),
        new THREE.MeshBasicMaterial({ color: loc.color, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(faceDir * (loc.w / 2 + 12), 0.12, 0);
      group.add(pad);

      scene.add(group);
      if (window.KIKLAUD_PHYS) {
        window.KIKLAUD_PHYS.registerBoxCollider(loc.x, loc.z, loc.w, loc.d);
      }

      buildings.push({
        data: loc,
        entryX: loc.x + faceDir * (loc.w / 2 + 12),
        entryZ: loc.z
      });
    });

    if (window.KIKLAUD_AIRPORT_ZONE) {
      var airLoc = window.KIKLAUD_AIRPORT_ZONE.buildAirportZone(
        scene,
        buildings,
        window.KIKLAUD_PHYS ? window.KIKLAUD_PHYS.registerBoxCollider : null,
        createSignTexture
      );
      if (airLoc && !LOCATIONS.some(function (x) { return x.id === 'airport'; })) {
        LOCATIONS.push(airLoc);
      }
    }
  }
  function buildRoadWorks() {
    var sites = [
      { x: 6.5, z: -210 },
      { x: -6.5, z: 180 },
      { x: 286.5, z: -120 },
      { x: -286.5, z: -310 }
    ];

    var barrierMat1 = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    var barrierMat2 = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var craneMat = new THREE.MeshLambertMaterial({ color: 0xeab308 });

    sites.forEach(function (s) {
      var g = new THREE.Group();
      g.position.set(s.x, 0, s.z);

      for (var bz = -18; bz <= 18; bz += 3) {
        var block = new THREE.Mesh(
          new THREE.BoxGeometry(1.4, 1.1, 2.6),
          (Math.abs(bz) % 6 === 0) ? barrierMat1 : barrierMat2
        );
        block.position.set(0, 0.55, bz);
        g.add(block);
      }

      var tower = new THREE.Mesh(new THREE.BoxGeometry(2.2, 48, 2.2), craneMat);
      tower.position.set(s.x > 0 ? 18 : -18, 24, 0);
      g.add(tower);

      var jib = new THREE.Mesh(new THREE.BoxGeometry(34, 1.8, 1.8), craneMat);
      jib.position.set(s.x > 0 ? 10 : -10, 47, 0);
      g.add(jib);

      var beacon = new THREE.Mesh(
        new THREE.SphereGeometry(0.55),
        new THREE.MeshBasicMaterial({ color: 0xf97316 })
      );
      beacon.position.set(0, 1.6, -18);
      g.add(beacon);

      scene.add(g);
      roadWorks.push(beacon);
    });
  }

  function buildCockpit() {
    cockpitGroup = new THREE.Group();

    var hood = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.12, 1.6),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    hood.position.set(0, -0.58, -1.45);
    hood.rotation.x = 0.06;
    cockpitGroup.add(hood);

    var dash = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.35, 0.65),
      new THREE.MeshLambertMaterial({ color: 0x090d16 })
    );
    dash.position.set(0, -0.52, -0.75);
    cockpitGroup.add(dash);

    var pillarMat = new THREE.MeshLambertMaterial({ color: 0x05080f });
    [-0.88, 0.88].forEach(function (px) {
      var p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.1, 0.12), pillarMat);
      p.position.set(px, 0.02, -0.68);
      p.rotation.z = px > 0 ? 0.16 : -0.16;
      cockpitGroup.add(p);
    });

    wheelMesh = new THREE.Group();
    var rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.19, 0.024, 12, 28),
      new THREE.MeshLambertMaterial({ color: 0x0f172a })
    );
    var spoke = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.04, 0.03),
      new THREE.MeshLambertMaterial({ color: 0x334155 })
    );
    wheelMesh.add(rim, spoke);
    wheelMesh.position.set(-0.34, -0.34, -0.52);
    wheelMesh.rotation.x = -0.35;
    cockpitGroup.add(wheelMesh);

    camera.add(cockpitGroup);
  }

  function buildTraffic() {
    var colors = [0xe2e8f0, 0x0284c7, 0xeab308, 0xdc2626, 0x4ade80, 0xf97316];
    var avenues = [-560, -280, 0, 280, 560];
    for (var i = 0; i < 35; i++) {
      var carGroup = new THREE.Group();
      var col = colors[i % colors.length];

      var body = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.85, 4.5),
        new THREE.MeshLambertMaterial({ color: col })
      );
      body.position.y = 0.65;
      carGroup.add(body);

      var cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.68, 2.4),
        new THREE.MeshLambertMaterial({ color: 0x0f172a })
      );
      cabin.position.set(0, 1.35, -0.2);
      carGroup.add(cabin);

      var ave = avenues[i % avenues.length];
      var dir = i % 2 === 0 ? 1 : -1;
      var laneX = ave + (dir === 1 ? -6.5 : 6.5);
      var startZ = -1100 + i * 65;
      carGroup.position.set(laneX, 0, startZ);
      if (dir === -1) carGroup.rotation.y = Math.PI;

      scene.add(carGroup);
      trafficCars.push({ mesh: carGroup, dir: dir, speed: 14 + (i % 5) * 3 });
    }
  }

  function drawRadar(radarCanvas, showRouteLine) {
    if (!radarCanvas) return;
    var rCtx = radarCanvas.getContext('2d');
    var w = radarCanvas.width;
    var h = radarCanvas.height;
    var cx = w / 2;
    var cy = h / 2;
    var scale = 0.14;

    rCtx.clearRect(0, 0, w, h);
    rCtx.save();
    rCtx.beginPath();
    rCtx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
    rCtx.clip();

    rCtx.fillStyle = '#090d16';
    rCtx.fillRect(0, 0, w, h);

    rCtx.translate(cx, cy);
    rCtx.rotate(player.yaw);

    rCtx.strokeStyle = '#334155';
    rCtx.lineWidth = 4;
    var avenues = [-1120, -840, -560, -280, 0, 280, 560, 840, 1120];
    avenues.forEach(function (pos) {
      var rx = (pos - player.x) * scale;
      var rz = (pos - player.z) * scale;
      rCtx.beginPath();
      rCtx.moveTo(rx, -600); rCtx.lineTo(rx, 600);
      rCtx.moveTo(-600, rz); rCtx.lineTo(600, rz);
      rCtx.stroke();
    });

    var hx = (0 - player.x) * scale;
    rCtx.beginPath();
    rCtx.moveTo(hx, (-1120 - player.z) * scale);
    rCtx.lineTo(hx, (-2300 - player.z) * scale);
    rCtx.stroke();

    LOCATIONS.forEach(function (loc) {
      var lx = (loc.x - player.x) * scale;
      var lz = (loc.z - player.z) * scale;
      rCtx.fillStyle = '#' + loc.color.toString(16).padStart(6, '0');
      rCtx.beginPath();
      rCtx.arc(lx, lz, 4.5, 0, Math.PI * 2);
      rCtx.fill();
    });

    if (navTarget && showRouteLine) {
      var tx = (navTarget.x - player.x) * scale;
      var tz = (navTarget.z - player.z) * scale;
      rCtx.strokeStyle = '#38bdf8';
      rCtx.lineWidth = 3;
      rCtx.beginPath();
      rCtx.moveTo(0, 0);
      rCtx.lineTo(tx, tz);
      rCtx.stroke();
    }

    rCtx.restore();

    rCtx.fillStyle = '#ffffff';
    rCtx.beginPath();
    rCtx.moveTo(cx, cy - 7);
    rCtx.lineTo(cx - 5, cy + 6);
    rCtx.lineTo(cx + 5, cy + 6);
    rCtx.closePath();
    rCtx.fill();
  }

  function update(dt, input, isOnFoot, radarCanvas, showRouteLine, onNearLocation, speedCapKmh) {
    if (!scene) return 0;

    if (window.KIKLAUD_INTERIOR && window.KIKLAUD_INTERIOR.isInside()) {
      window.KIKLAUD_INTERIOR.update(dt, input, renderer, window.KIKLAUD_ON_INT_ZONE);
      return 0;
    }

    var baseMax = isOnFoot ? 6.5 : (speedCapKmh ? (speedCapKmh / 3.6) : 44);
    var accel = isOnFoot ? 18 : 18;

    if (input.gas) {
      player.speed = Math.min(baseMax, player.speed + accel * dt);
    } else if (input.brake) {
      player.speed = Math.max(-12, player.speed - accel * 1.8 * dt);
    } else {
      player.speed *= Math.pow(isOnFoot ? 0.02 : 0.35, dt);
      if (Math.abs(player.speed) < 0.1) player.speed = 0;
    }

    var targetSteer = (input.left ? 1 : 0) + (input.right ? -1 : 0);
    player.steer += (targetSteer - player.steer) * 10 * dt;

    if (Math.abs(player.speed) > 0.2) {
      var turnRate = isOnFoot ? 2.4 : 1.55;
      var dir = player.speed >= 0 ? 1 : -1;
      player.yaw += player.steer * turnRate * dt * dir;
    }

    var prevX = player.x;
    var prevZ = player.z;
    player.x -= Math.sin(player.yaw) * player.speed * dt;
    player.z -= Math.cos(player.yaw) * player.speed * dt;

    if (window.KIKLAUD_PHYS) {
      window.KIKLAUD_PHYS.updatePhysics(dt, player, prevX, prevZ, trafficCars, isOnFoot, window.KIKLAUD_ON_CRASH);
    }

    camera.position.set(player.x, isOnFoot ? 1.75 : 1.45, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.z = -player.steer * 0.025;

    if (cockpitGroup) cockpitGroup.visible = !isOnFoot;
    if (wheelMesh) wheelMesh.rotation.z = player.steer * 0.9;

    var blink = Math.sin(performance.now() * 0.008) > 0;
    for (var rw = 0; rw < roadWorks.length; rw++) {
      roadWorks[rw].visible = blink;
    }
    if (window.KIKLAUD_AIRPORT_ZONE) {
      window.KIKLAUD_AIRPORT_ZONE.updateLights();
    }

    for (var i = 0; i < trafficCars.length; i++) {
      var tc = trafficCars[i];
      tc.mesh.position.z += tc.dir * tc.speed * dt;
      if (tc.mesh.position.z > 1200) tc.mesh.position.z = -1200;
      if (tc.mesh.position.z < -1200) tc.mesh.position.z = 1200;
    }

    var foundLoc = null;
    for (var b = 0; b < buildings.length; b++) {
      var bld = buildings[b];
      var dx = player.x - bld.entryX;
      var dz = player.z - bld.entryZ;
      if (Math.sqrt(dx * dx + dz * dz) < 13) {
        foundLoc = bld.data;
        break;
      }
    }

    var kmh = Math.round(Math.abs(player.speed) * 3.6);
    if (window.KIKLAUD_LIFE) {
      window.KIKLAUD_TIME_STR = window.KIKLAUD_LIFE.updateLife(
        dt, scene, player, kmh,
        window.KIKLAUD_IS_GREY_JOB, window.KIKLAUD_ON_POLICE
      );
    }

    drawRadar(radarCanvas, showRouteLine);
    if (onNearLocation) onNearLocation(foundLoc);
    renderer.render(scene, camera);
    return kmh;
  }

  function setNavTarget(x, z) { navTarget = (x !== null) ? { x: x, z: z } : null; }
  function teleport(x, z) { player.x = x; player.z = z; player.speed = 0; }
  function getLocations() { return LOCATIONS; }
  function enterInterior(loc) { if (window.KIKLAUD_INTERIOR) window.KIKLAUD_INTERIOR.enter(loc); }
  function exitInterior() { if (window.KIKLAUD_INTERIOR) window.KIKLAUD_INTERIOR.exit(); }
  function isInsideInterior() { return !!(window.KIKLAUD_INTERIOR && window.KIKLAUD_INTERIOR.isInside()); }
  function getScene() { return scene; }
  function getPlayerState() { return player; }

  return {
    init: init,
    update: update,
    teleport: teleport,
    setNavTarget: setNavTarget,
    getLocations: getLocations,
    enterInterior: enterInterior,
    exitInterior: exitInterior,
    isInsideInterior: isInsideInterior,
    getScene: getScene,
    getPlayerState: getPlayerState
  };
})();
