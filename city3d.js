  function buildCockpit() {
    cockpitGroup = new THREE.Group();

    // Капот автомобиля перед лобовым стеклом
    var hood = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.12, 1.6),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    hood.position.set(0, -0.58, -1.45);
    hood.rotation.x = 0.06;
    cockpitGroup.add(hood);

    // Торпедо (передняя панель)
    var dash = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.35, 0.65),
      new THREE.MeshLambertMaterial({ color: 0x090d16 })
    );
    dash.position.set(0, -0.52, -0.75);
    cockpitGroup.add(dash);

    // Стойки лобового стекла
    var pillarMat = new THREE.MeshLambertMaterial({ color: 0x05080f });
    [-0.88, 0.88].forEach(function (px) {
      var p = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.1, 0.12), pillarMat);
      p.position.set(px, 0.02, -0.68);
      p.rotation.z = px > 0 ? 0.16 : -0.16;
      cockpitGroup.add(p);
    });

    // Рулевое колесо, которое вращается при повороте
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

    var maxSpd = isOnFoot ? 6 : 38; // м/с (~136 км/ч)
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

    // Позиция камеры (в салоне авто или на уровне глаз пешехода)
    camera.position.set(player.x, isOnFoot ? 1.75 : 1.45, player.z);
    camera.rotation.order = 'YXZ';
    camera.rotation.y = player.yaw;
    camera.rotation.z = -player.steer * 0.025;

    if (cockpitGroup) cockpitGroup.visible = !isOnFoot;
    if (wheelMesh) wheelMesh.rotation.z = player.steer * 0.9;

    // Движение трафика по проспекту
    for (var i = 0; i < trafficCars.length; i++) {
      var tc = trafficCars[i];
      tc.mesh.position.z += tc.dir * tc.speed * dt;
      if (tc.mesh.position.z > 550) tc.mesh.position.z = -550;
      if (tc.mesh.position.z < -550) tc.mesh.position.z = 550;
    }

    // Проверка подъезда к зданиям на карте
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
