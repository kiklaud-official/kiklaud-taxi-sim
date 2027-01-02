window.KIKLAUD_3D = (function () {
  var scene, camera, renderer;
  var player = { x: 0, z: 0, yaw: 0, speed: 0, steer: 0 };
  var cockpitGroup, wheelMesh;
  var trafficCars = [];
  var buildings = [];

  var LOCATIONS = [
    { id: 'azs', name: 'АЗС «Киклауд-Нефть» и Кафе', x: 38, z: -85, w: 26, d: 22, h: 9, color: 0xeab308, action: 'services' },
    { id: 'birzha', name: 'Логистический Терминал (Офиц. рейсы)', x: -44, z: -160, w: 34, d: 28, h: 16, color: 0x0284c7, action: 'jobs_white' },
    { id: 'salon', name: 'Автосалон и Перекуп Б/У', x: 46, z: -240, w: 36, d: 26, h: 14, color: 0x16a34a, action: 'garage' },
    { id: 'grey', name: 'База «ВторЧерМет» (Серый нал)', x: -46, z: -320, w: 32, d: 26, h: 12, color: 0xe11d48, action: 'jobs_grey' },
    { id: 'jk', name: 'ЖК «Столичный» (Переезд по СНГ)', x: 46, z: -400, w: 34, d: 30, h: 42, color: 0x7c3aed, action: 'cities' }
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
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 64);
    return new THREE.CanvasTexture(c);
  }

  function createWindowTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 512);
    for (var y = 20; y < 490; y += 46) {
      for (var x = 22; x < 230; x += 56) {
        ctx.fillStyle = Math.random() > 0.35 ? '#fde047' : '#0f172a';
        ctx.fillRect(x, y, 34, 26);
      }
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  function init(containerId) {
    var box = document.getElementById(containerId);
    box.innerHTML = '';

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e293b);
    scene.fog = new THREE.FogExp2(0x1e293b, 0.0022);

    camera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.2, 650);
    scene.add(camera);

    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    box.appendChild(renderer.domElement);

    var hemi = new THREE.HemisphereLight(0x93c5fd, 0x0f172a, 0.9);
    scene.add(hemi);
    var sun = new THREE.DirectionalLight(0xfde68a, 1.1);
    sun.position.set(120, 200, 80);
    scene.add(sun);

    buildCityEnvironment();
    buildCockpit();
    buildTraffic();

    window.addEventListener('resize', function () {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  function buildCityEnvironment() {
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1600, 1600),
      new THREE.MeshLambertMaterial({ color: 0x14532d })
    );
    ground.rotation.x = -Math.PI / 2;
    scene.add(ground);

    var roadMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    var lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    var sidewalkMat = new THREE.MeshLambertMaterial({ color: 0x475569 });

    var mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(24, 1400), roadMat);
    mainRoad.rotation.x = -Math.PI / 2;
    mainRoad.position.y = 0.03;
    scene.add(mainRoad);

    [-16, 16].forEach(function (sx) {
      var sw = new THREE.Mesh(new THREE.BoxGeometry(8, 0.25, 1400), sidewalkMat);
      sw.position.set(sx, 0.12, 0);
      scene.add(sw);
    });

    for (var z = -600; z <= 600; z += 18) {
      var dash = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 8), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.05, z);
      scene.add(dash);
    }

    for (var cz = -480; cz <= 360; cz += 120) {
      var crossRoad = new THREE.Mesh(new THREE.PlaneGeometry(1200, 18), roadMat);
      crossRoad.rotation.x = -Math.PI / 2;
      crossRoad.position.set(0, 0.025, cz);
      scene.add(crossRoad);
    }

    var winTex = createWindowTexture();
    var houseMat = new THREE.MeshLambertMaterial({ map: winTex });

    for (var hz = -540; hz <= 420; hz += 60) {
      if (Math.abs(hz % 120) < 15) continue;
      [-1, 1].forEach(function (side) {
        var conflict = LOCATIONS.some(function (loc) {
          return Math.sign(loc.x) === side && Math.abs(loc.z - hz) < 32;
        });
        if (conflict) return;

        var bh = 28 + Math.floor(Math.abs(Math.sin(hz * side)) * 26);
        var mesh = new THREE.Mesh(new THREE.BoxGeometry(28, bh, 24), houseMat);
        mesh.position.set(side * 42, bh / 2, hz);
        scene.add(mesh);

        var pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.18, 0.22, 9),
          new THREE.MeshLambertMaterial({ color: 0x64748b })
        );
        pole.position.set(side * 13.5, 4.5, hz);
        scene.add(pole);

        var lamp = new THREE.Mesh(
          new THREE.SphereGeometry(0.45),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        lamp.position.set(side * 12.2, 8.8, hz);
        scene.add(lamp);
      });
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
        new THREE.BoxGeometry(loc.w + 0.6, 0.8, loc.d + 0.6),
        new THREE.MeshBasicMaterial({ color: loc.color })
      );
      trim.position.y = loc.h;
      group.add(trim);

      var hexStr = '#' + loc.color.toString(16).padStart(6, '0');
      var signTex = createSignTexture(loc.name, hexStr);
      var signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(loc.w * 0.9, 5.5),
        new THREE.MeshBasicMaterial({ map: signTex })
      );
      var faceDir = loc.x > 0 ? -1 : 1;
      signBoard.position.set(faceDir * (loc.w / 2 + 0.2), loc.h - 3.5, 0);
      signBoard.rotation.y = faceDir * (Math.PI / 2);
      group.add(signBoard);

      var pad = new THREE.Mesh(
        new THREE.RingGeometry(3.2, 4.2, 32),
        new THREE.MeshBasicMaterial({ color: loc.color, side: THREE.DoubleSide })
      );
      pad.rotation.x = -Math.PI / 2;
      pad.position.set(faceDir * (loc.w / 2 + 7), 0.1, 0);
      group.add(pad);

      scene.add(group);
      buildings.push({
        data: loc,
        entryX: loc.x + faceDir * (loc.w / 2 + 7),
        entryZ: loc.z
      });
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
    var colors = [0xe2e8f0, 0x0284c7, 0xeab308, 0xdc2626, 0x4ade80];
    for (var i = 0; i < 12; i++) {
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

      var dir = i % 2 === 0 ? 1 : -1;
      var laneX = dir === 1 ? -5.5 : 5.5;
      var startZ = -450 + i * 85;
      carGroup.position.set(laneX, 0, startZ);
      if (dir === -1) carGroup.rotation.y = Math.PI;

      scene.add(carGroup);
      trafficCars.push({ mesh: carGroup, dir: dir, speed: 14 + (i % 4) * 3 });
    }
  }

  function update(dt, input, isOnFoot, onNearLocation) {
    if (!scene) return 0;

    var maxSpd = isOnFoot ? 6 : 38;
    var accel = isOnFoot ? 18 : 16;

    if (input.gas) {
      player.speed = Math.min(maxSpd, player.speed + accel * dt);
    } else if (input.brake) {
      player.speed = Math.max(-10, player.speed - accel * 1.8 * dt);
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

    player.x -= Math.sin(player.yaw) * player.speed * dt;
    player.z -= Math.cos(player.yaw) * player.speed * dt;

    camera.position.set(player.x, isOnFoot ? 1.75 : 1.45, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.z = -player.steer * 0.025;

    if (cockpitGroup) cockpitGroup.visible = !isOnFoot;
    if (wheelMesh) wheelMesh.rotation.z = player.steer * 0.9;

    for (var i = 0; i < trafficCars.length; i++) {
      var tc = trafficCars[i];
      tc.mesh.position.z += tc.dir * tc.speed * dt;
      if (tc.mesh.position.z > 550) tc.mesh.position.z = -550;
      if (tc.mesh.position.z < -550) tc.mesh.position.z = 550;
    }

    var foundLoc = null;
    for (var b = 0; b < buildings.length; b++) {
      var bld = buildings[b];
      var dx = player.x - bld.entryX;
      var dz = player.z - bld.entryZ;
      if (Math.sqrt(dx * dx + dz * dz) < 11) {
        foundLoc = bld.data;
        break;
      }
    }

    if (onNearLocation) onNearLocation(foundLoc);
    renderer.render(scene, camera);
    return Math.round(Math.abs(player.speed) * 3.6);
  }

  function teleport(x, z) {
    player.x = x;
    player.z = z;
    player.speed = 0;
  }

  return {
    init: init,
    update: update,
    teleport: teleport
  };
})();
