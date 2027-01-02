window.KIKLAUD_PHYS = (function () {
  var colliders = [];
  var trafficLights = [];
  var lightTimer = 0;
  var lightPhase = 0; // 0: зелёный по Z, 1: жёлтый, 2: зелёный по X

  function registerBoxCollider(x, z, w, d) {
    colliders.push({
      minX: x - w / 2 - 1.2,
      maxX: x + w / 2 + 1.2,
      minZ: z - d / 2 - 1.2,
      maxZ: z + d / 2 + 1.2
    });
  }

  function buildTrafficLights(scene) {
    if (!scene || !window.THREE) return;
    var crossCoords = [-280, 0, 280];
    var poleMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    var boxMat = new THREE.MeshLambertMaterial({ color: 0x090d16 });

    crossCoords.forEach(function (cx) {
      crossCoords.forEach(function (cz) {
        [
          { dx: 14, dz: 14, axis: 'Z' },
          { dx: -14, dz: -14, axis: 'Z' },
          { dx: 14, dz: -14, axis: 'X' },
          { dx: -14, dz: 14, axis: 'X' }
        ].forEach(function (corner) {
          var g = new THREE.Group();
          g.position.set(cx + corner.dx, 0, cz + corner.dz);

          var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.2), poleMat);
          pole.position.y = 3.1;
          g.add(pole);

          var housing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.65, 0.55), boxMat);
          housing.position.y = 5.4;
          if (corner.axis === 'X') housing.rotation.y = Math.PI / 2;
          g.add(housing);

          var redM = new THREE.MeshBasicMaterial({ color: 0xef4444 });
          var greenM = new THREE.MeshBasicMaterial({ color: 0x22c55e });

          var redBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18), redM);
          redBulb.position.set(0, 5.85, 0.28);
          var greenBulb = new THREE.Mesh(new THREE.SphereGeometry(0.18), greenM);
          greenBulb.position.set(0, 4.95, 0.28);

          if (corner.axis === 'X') {
            redBulb.position.set(0.28, 5.85, 0);
            greenBulb.position.set(0.28, 4.95, 0);
          }

          g.add(redBulb, greenBulb);
          scene.add(g);

          trafficLights.push({
            x: cx + corner.dx,
            z: cz + corner.dz,
            axis: corner.axis,
            red: redBulb,
            green: greenBulb
          });
        });
      });
    });
  }
  function updatePhysics(dt, player, prevX, prevZ, trafficCars, isOnFoot, onCrash) {
    // 1. Переключение светофоров каждые 12 секунд
    lightTimer += dt;
    if (lightTimer > 12) {
      lightTimer = 0;
      lightPhase = (lightPhase + 1) % 2;
    }

    for (var i = 0; i < trafficLights.length; i++) {
      var tl = trafficLights[i];
      var isGreen = (tl.axis === 'Z' && lightPhase === 0) || (tl.axis === 'X' && lightPhase === 1);
      tl.green.visible = isGreen;
      tl.red.visible = !isGreen;
    }

    // 2. Проверка столкновений со зданиями и бетонными блоками
    var crashed = false;
    var impactSpeed = Math.abs(player.speed) * 3.6;

    for (var c = 0; c < colliders.length; c++) {
      var box = colliders[c];
      if (player.x > box.minX && player.x < box.maxX && player.z > box.minZ && player.z < box.maxZ) {
        player.x = prevX;
        player.z = prevZ;
        player.speed = -player.speed * 0.28;
        crashed = true;
        break;
      }
    }

    // 3. Проверка столкновений с машинами городского трафика
    if (!isOnFoot && trafficCars) {
      for (var t = 0; t < trafficCars.length; t++) {
        var tc = trafficCars[t].mesh.position;
        var dx = player.x - tc.x;
        var dz = player.z - tc.z;
        if (Math.abs(dx) < 2.2 && Math.abs(dz) < 4.4) {
          player.x = prevX;
          player.z = prevZ;
          player.speed = -player.speed * 0.35;
          crashed = true;
          break;
        }
      }
    }

    if (crashed && !isOnFoot && impactSpeed > 18 && onCrash) {
      var dmg = Math.min(35, Math.round(impactSpeed * 0.22));
      onCrash(dmg, Math.round(impactSpeed));
    }
  }

  function clearColliders() {
    colliders = [];
  }

  return {
    registerBoxCollider: registerBoxCollider,
    buildTrafficLights: buildTrafficLights,
    updatePhysics: updatePhysics,
    clearColliders: clearColliders
  };
})();
