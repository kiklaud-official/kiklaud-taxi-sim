window.KIKLAUD_LIFE = (function () {
  var peds = [];
  var policeCars = [];
  var timeOfDay = 10.5; // Старт в 10:30 утра
  var fineCooldown = 0;

  function initLife(scene) {
    if (!scene || !window.THREE) return;

    // 1. Пешеходы на тротуарах вдоль главных проспектов
    var shirtColors = [0x38bdf8, 0xfacc15, 0xf43f5e, 0x4ade80, 0xc084fc, 0xe2e8f0];
    var avenues = [-560, -280, 0, 280, 560];

    for (var i = 0; i < 45; i++) {
      var pedGroup = new THREE.Group();

      var torso = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.85, 0.32),
        new THREE.MeshLambertMaterial({ color: shirtColors[i % shirtColors.length] })
      );
      torso.position.y = 1.05;
      pedGroup.add(torso);

      var head = new THREE.Mesh(
        new THREE.SphereGeometry(0.22),
        new THREE.MeshLambertMaterial({ color: 0xfde68a })
      );
      head.position.y = 1.68;
      pedGroup.add(head);

      var legs = new THREE.Mesh(
        new THREE.BoxGeometry(0.48, 0.65, 0.28),
        new THREE.MeshLambertMaterial({ color: 0x1e293b })
      );
      legs.position.y = 0.35;
      pedGroup.add(legs);

      var ave = avenues[i % avenues.length];
      var side = i % 2 === 0 ? 18 : -18;
      var dir = i % 3 === 0 ? 1 : -1;
      pedGroup.position.set(ave + side, 0.25, -900 + i * 42);

      scene.add(pedGroup);
      peds.push({ mesh: pedGroup, dir: dir, speed: 1.4 + (i % 3) * 0.3 });
    }

    // 2. Патрульные машины ДПС с красно-синими мигалками
    var posts = [
      { x: 11, z: -150 },
      { x: -11, z: 220 },
      { x: 291, z: -260 },
      { x: -291, z: -380 }
    ];

    posts.forEach(function (pt) {
      var cop = new THREE.Group();
      cop.position.set(pt.x, 0, pt.z);

      var body = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 0.88, 4.6),
        new THREE.MeshLambertMaterial({ color: 0xffffff })
      );
      body.position.y = 0.65;
      cop.add(body);

      var stripe = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.26, 4.65),
        new THREE.MeshBasicMaterial({ color: 0x0284c7 })
      );
      stripe.position.y = 0.72;
      cop.add(stripe);

      var cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.68, 2.3),
        new THREE.MeshLambertMaterial({ color: 0x0f172a })
      );
      cabin.position.set(0, 1.35, -0.2);
      cop.add(cabin);

      var redLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.2, 0.3),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      redLight.position.set(-0.35, 1.76, -0.2);
      cop.add(redLight);

      var blueLight = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.2, 0.3),
        new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
      );
      blueLight.position.set(0.35, 1.76, -0.2);
      cop.add(blueLight);

      scene.add(cop);
      policeCars.push({ group: cop, red: redLight, blue: blueLight, x: pt.x, z: pt.z });
    });
  }

  function updateLife(dt, scene, player, speedKmh, isGreyJob, onPoliceEvent) {
    if (!scene) return '12:00';

    // 1. Суточный цикл (1 игровой час = ~25 реальных секунд)
    timeOfDay = (timeOfDay + dt * 0.04) % 24;
    var isNight = timeOfDay < 6 || timeOfDay > 20;
    var isSunset = (timeOfDay >= 17 && timeOfDay <= 20) || (timeOfDay >= 6 && timeOfDay <= 8);

    var skyHex = isNight ? 0x060913 : (isSunset ? 0x312e81 : 0x38bdf8);
    if (scene.background) scene.background.setHex(skyHex);
    if (scene.fog) scene.fog.color.setHex(skyHex);

    // 2. Движение пешеходов по тротуарам
    for (var i = 0; i < peds.length; i++) {
      var p = peds[i];
      p.mesh.position.z += p.dir * p.speed * dt;
      if (p.mesh.position.z > 1100) p.mesh.position.z = -1100;
      if (p.mesh.position.z < -1100) p.mesh.position.z = 1100;
    }

    // 3. Мигалки ДПС и проверка нарушений
    var flash = Math.sin(performance.now() * 0.015) > 0;
    if (fineCooldown > 0) fineCooldown -= dt;

    for (var c = 0; c < policeCars.length; c++) {
      var pc = policeCars[c];
      pc.red.visible = flash;
      pc.blue.visible = !flash;

      if (fineCooldown <= 0 && player) {
        var dx = player.x - pc.x;
        var dz = player.z - pc.z;
        if (Math.sqrt(dx * dx + dz * dz) < 22) {
          if (speedKmh > 110 || isGreyJob) {
            fineCooldown = 25;
            if (onPoliceEvent) {
              onPoliceEvent(isGreyJob ? 'ДПС: Перехват нелегального груза!' : 'ДПС: Превышение скорости (>110 км/ч)!');
            }
          }
        }
      }
    }

    var hh = Math.floor(timeOfDay);
    var mm = Math.floor((timeOfDay - hh) * 60);
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  }

  return {
    initLife: initLife,
    updateLife: updateLife
  };
})();
