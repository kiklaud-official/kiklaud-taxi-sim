window.KIKLAUD_AIRPORT_ZONE = (function () {
  var runwayLights = [];

  function buildAirportZone(scene, locationsList, registerColliderFn, makeSignTexFn) {
    if (!scene || !window.THREE) return;

    var roadMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    var lineMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });

    // 1. Загородное скоростное шоссе на север (до z = -2300)
    var highway = new THREE.Mesh(new THREE.PlaneGeometry(28, 1200), roadMat);
    highway.rotation.x = -Math.PI / 2;
    highway.position.set(0, 0.03, -1700);
    scene.add(highway);

    for (var z = -1140; z >= -2250; z -= 24) {
      var dash = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 10), lineMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.05, z);
      scene.add(dash);
    }

    // 2. Бетонный перрон и Взлётно-посадочная полоса (ВПП) Аэропорта на z = -1950
    var tarmac = new THREE.Mesh(
      new THREE.PlaneGeometry(520, 420),
      new THREE.MeshLambertMaterial({ color: 0x334155 })
    );
    tarmac.rotation.x = -Math.PI / 2;
    tarmac.position.set(-220, 0.04, -1950);
    scene.add(tarmac);

    var runway = new THREE.Mesh(
      new THREE.PlaneGeometry(460, 46),
      new THREE.MeshLambertMaterial({ color: 0x0f172a })
    );
    runway.rotation.x = -Math.PI / 2;
    runway.position.set(-230, 0.06, -2040);
    scene.add(runway);

    // Разметка ВПП и сигнальные огни вдоль полосы
    for (var rx = -430; rx <= -30; rx += 32) {
      var rDash = new THREE.Mesh(new THREE.PlaneGeometry(16, 1.2), lineMat);
      rDash.rotation.x = -Math.PI / 2;
      rDash.position.set(rx, 0.08, -2040);
      scene.add(rDash);

      [-2016, -2064].forEach(function (lz) {
        var bulb = new THREE.Mesh(
          new THREE.SphereGeometry(0.55),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        bulb.position.set(rx, 0.5, lz);
        scene.add(bulb);
        runwayLights.push(bulb);
      });
    }

    // 3. Пассажирский авиалайнер на стоянке перрона
    var plane = new THREE.Group();
    plane.position.set(-180, 0, -1930);
    plane.rotation.y = 0.35;

    var fuselage = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 3.2, 42, 16),
      new THREE.MeshLambertMaterial({ color: 0xf8fafc })
    );
    fuselage.rotation.z = Math.PI / 2;
    fuselage.position.y = 5.2;
    plane.add(fuselage);

    var wings = new THREE.Mesh(
      new THREE.BoxGeometry(8, 0.5, 44),
      new THREE.MeshLambertMaterial({ color: 0x94a3b8 })
    );
    wings.position.set(2, 4.8, 0);
    plane.add(wings);

    var tail = new THREE.Mesh(
      new THREE.BoxGeometry(5, 8.5, 0.6),
      new THREE.MeshLambertMaterial({ color: 0x0284c7 })
    );
    tail.position.set(-18, 9.2, 0);
    plane.add(tail);

    scene.add(plane);
    if (registerColliderFn) registerColliderFn(-180, -1930, 36, 36);

    // 4. Диспетчерская вышка Аэропорта (высота 38 м)
    var tower = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 4.5, 34, 12),
      new THREE.MeshLambertMaterial({ color: 0x475569 })
    );
    tower.position.set(-65, 17, -1890);
    scene.add(tower);

    var towerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(6.2, 4.8, 5, 12),
      new THREE.MeshBasicMaterial({ color: 0x0284c7 })
    );
    towerCap.position.set(-65, 36, -1890);
    scene.add(towerCap);
    if (registerColliderFn) registerColliderFn(-65, -1890, 10, 10);

    // 5. Интерактивный Терминал Аэропорта «Северный» (вход по клавише E)
    var airLoc = {
      id: 'airport',
      name: 'Аэропорт «Северный» • Авиатерминал',
      x: -55,
      z: -1830,
      w: 54,
      d: 34,
      h: 18,
      color: 0x38bdf8,
      action: 'airport'
    };

    var termGroup = new THREE.Group();
    termGroup.position.set(airLoc.x, 0, airLoc.z);

    var tBody = new THREE.Mesh(
      new THREE.BoxGeometry(airLoc.w, airLoc.h, airLoc.d),
      new THREE.MeshLambertMaterial({ color: 0x0f172a })
    );
    tBody.position.y = airLoc.h / 2;
    termGroup.add(tBody);

    var tTrim = new THREE.Mesh(
      new THREE.BoxGeometry(airLoc.w + 1, 1.1, airLoc.d + 1),
      new THREE.MeshBasicMaterial({ color: airLoc.color })
    );
    tTrim.position.y = airLoc.h;
    termGroup.add(tTrim);

    if (makeSignTexFn) {
      var signBoard = new THREE.Mesh(
        new THREE.PlaneGeometry(airLoc.w * 0.85, 6.5),
        new THREE.MeshBasicMaterial({ map: makeSignTexFn(airLoc.name, '#38bdf8') })
      );
      signBoard.position.set(airLoc.w / 2 + 0.3, airLoc.h - 4, 0);
      signBoard.rotation.y = Math.PI / 2;
      termGroup.add(signBoard);
    }

    var pad = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 5.8, 32),
      new THREE.MeshBasicMaterial({ color: airLoc.color, side: THREE.DoubleSide })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(airLoc.w / 2 + 14, 0.12, 0);
    termGroup.add(pad);

    scene.add(termGroup);
    if (registerColliderFn) registerColliderFn(airLoc.x, airLoc.z, airLoc.w, airLoc.d);

    if (locationsList) {
      locationsList.push({
        data: airLoc,
        entryX: airLoc.x + airLoc.w / 2 + 14,
        entryZ: airLoc.z
      });
    }
    return airLoc;
  }

  function updateLights() {
    var pulse = Math.sin(performance.now() * 0.006) > 0;
    for (var i = 0; i < runwayLights.length; i++) {
      runwayLights[i].visible = pulse;
    }
  }

  return {
    buildAirportZone: buildAirportZone,
    updateLights: updateLights
  };
})();
