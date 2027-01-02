window.KIKLAUD_INTERIOR = (function () {
  var intScene, intCamera;
  var activeLoc = null;
  var intPlayer = { x: 0, z: 9, yaw: 0 };

  function makeBannerTex(text, colorHex) {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = colorHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 504, 120);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 26px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 64);
    return new THREE.CanvasTexture(c);
  }

  function enter(loc) {
    if (!window.THREE || !loc) return;
    activeLoc = loc;
    intPlayer = { x: 0, z: 9.5, yaw: 0 };

    intScene = new THREE.Scene();
    intScene.background = new THREE.Color(0x0b1120);
    intScene.fog = new THREE.FogExp2(0x0b1120, 0.018);

    intCamera = new THREE.PerspectiveCamera(68, window.innerWidth / window.innerHeight, 0.1, 100);

    // Освещение зала
    var amb = new THREE.AmbientLight(0xffffff, 0.75);
    intScene.add(amb);
    var spot = new THREE.PointLight(loc.color, 1.4, 35);
    spot.position.set(0, 6.5, -2);
    intScene.add(spot);

    // Пол, потолок и стены помещения (24 x 26 метров)
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 26),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    floor.rotation.x = -Math.PI / 2;
    intScene.add(floor);

    var ceiling = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 26),
      new THREE.MeshLambertMaterial({ color: 0x090d16 })
    );
    ceiling.rotation.x = Math.PI / 2;
    ceiling.position.y = 7.5;
    intScene.add(ceiling);

    var wallMat = new THREE.MeshLambertMaterial({ color: 0x0f172a });
    var backWall = new THREE.Mesh(new THREE.BoxGeometry(24, 7.5, 0.5), wallMat);
    backWall.position.set(0, 3.75, -13);
    intScene.add(backWall);

    var frontWall = new THREE.Mesh(new THREE.BoxGeometry(24, 7.5, 0.5), wallMat);
    frontWall.position.set(0, 3.75, 13);
    intScene.add(frontWall);

    [-12, 12].forEach(function (wx) {
      var sideW = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7.5, 26), wallMat);
      sideW.position.set(wx, 3.75, 0);
      intScene.add(sideW);
    });

    // Неоновая вывеска над стойкой менеджера
    var hexStr = '#' + loc.color.toString(16).padStart(6, '0');
    var sign = new THREE.Mesh(
      new THREE.PlaneGeometry(11, 2.6),
      new THREE.MeshBasicMaterial({ map: makeBannerTex(loc.name, hexStr) })
    );
    sign.position.set(0, 5.2, -12.6);
    intScene.add(sign);

    // Стойка ресепшена
    var desk = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 1.15, 1.4),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    desk.position.set(0, 0.58, -6.5);
    intScene.add(desk);

    var deskNeon = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.12, 1.46),
      new THREE.MeshBasicMaterial({ color: loc.color })
    );
    deskNeon.position.set(0, 1.15, -6.5);
    intScene.add(deskNeon);

    // Живой NPC-менеджер за стойкой
    var npc = new THREE.Group();
    npc.position.set(0, 0, -7.8);
    var torso = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 1.0, 0.35),
      new THREE.MeshLambertMaterial({ color: loc.color })
    );
    torso.position.y = 1.15;
    var head = new THREE.Mesh(
      new THREE.SphereGeometry(0.24),
      new THREE.MeshLambertMaterial({ color: 0xfde68a })
    );
    head.position.y = 1.88;
    npc.add(torso, head);
    intScene.add(npc);

    // Светящееся кольцо взаимодействия перед стойкой
    var deskPad = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.45, 28),
      new THREE.MeshBasicMaterial({ color: loc.color, side: THREE.DoubleSide })
    );
    deskPad.rotation.x = -Math.PI / 2;
    deskPad.position.set(0, 0.04, -4.2);
    intScene.add(deskPad);

    // Если это Автосалон — ставим выставочный спорткар на подиум
    if (loc.action === 'garage') {
      var showCar = new THREE.Group();
      showCar.position.set(-5.8, 0, -2.5);
      showCar.rotation.y = 0.55;
      var cBody = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.8, 4.4),
        new THREE.MeshLambertMaterial({ color: 0x22c55e })
      );
      cBody.position.y = 0.6;
      var cCab = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 0.65, 2.2),
        new THREE.MeshLambertMaterial({ color: 0x090d16 })
      );
      cCab.position.set(0, 1.28, -0.2);
      showCar.add(cBody, cCab);
      intScene.add(showCar);
    }

    // Дверь выхода на улицу (сзади игрока на z = 12.6)
    var exitDoor = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 3.4, 0.3),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    exitDoor.position.set(0, 1.7, 12.6);
    intScene.add(exitDoor);
  }

  function update(dt, input, renderer, onZonePrompt) {
    if (!activeLoc || !intScene || !renderer) return;

    var moveSpd = 5.5;
    var turnSpd = 2.2;

    if (input.left) intPlayer.yaw += turnSpd * dt;
    if (input.right) intPlayer.yaw -= turnSpd * dt;

    var step = 0;
    if (input.gas) step = moveSpd * dt;
    if (input.brake) step = -moveSpd * 0.7 * dt;

    intPlayer.x = Math.max(-10.5, Math.min(10.5, intPlayer.x - Math.sin(intPlayer.yaw) * step));
    intPlayer.z = Math.max(-5.2, Math.min(11.8, intPlayer.z - Math.cos(intPlayer.yaw) * step));

    intCamera.position.set(intPlayer.x, 1.72, intPlayer.z);
    intCamera.rotation.order = 'YXZ';
    intCamera.rotation.y = intPlayer.yaw;

    // Определяем, стоит ли игрок у стойки менеджера или у двери выхода
    var zone = null;
    if (Math.abs(intPlayer.x) < 2.6 && intPlayer.z < -2.6) {
      zone = 'desk';
    } else if (Math.abs(intPlayer.x) < 2.6 && intPlayer.z > 10.2) {
      zone = 'exit';
    }

    if (onZonePrompt) onZonePrompt(zone, activeLoc);
    renderer.render(intScene, intCamera);
  }

  function exit() { activeLoc = null; intScene = null; }
  function isInside() { return !!activeLoc; }
  function getActiveLoc() { return activeLoc; }

  return {
    enter: enter,
    update: update,
    exit: exit,
    isInside: isInside,
    getActiveLoc: getActiveLoc
  };
})();
