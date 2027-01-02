window.KIKLAUD_PANO = (function () {
  var canvas = null;
  var ctx = null;
  var distTravelled = 0;

  var ROAD_BUILDINGS = [
    { dist: 380, side: 1, name: 'АЗС и Кафе «Трасса»', npc: 'Кассир Анна', accent: '#facc15', action: 'services' },
    { dist: 950, side: -1, name: 'Официальная Биржа Труда', npc: 'Диспетчер Сергей', accent: '#38bdf8', action: 'jobs_white' },
    { dist: 1600, side: 1, name: 'Автосалон и Перекуп Б/У', npc: 'Менеджер Артур', accent: '#4ade80', action: 'garage' },
    { dist: 2300, side: -1, name: 'Приёмка Цветмета (Серый нал)', npc: 'Приёмщик Михалыч', accent: '#fb7185', action: 'jobs_grey' },
    { dist: 3050, side: 1, name: 'Жилой Комплекс «Столичный»', npc: 'Риелтор Елена', accent: '#c084fc', action: 'cities' }
  ];
  var LOOP_LEN = 3600;

  var traffic = [
    { z: 140, lane: -0.55, speed: -55, color: '#e2e8f0' },
    { z: 320, lane: 0.55, speed: 45, color: '#38bdf8' },
    { z: 580, lane: -0.55, speed: -65, color: '#facc15' },
    { z: 820, lane: 0.55, speed: 50, color: '#ef4444' }
  ];

  function initCanvas() {
    var box = document.getElementById('pano-view');
    if (!box) return;
    box.innerHTML = '';
    canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    box.appendChild(canvas);
    ctx = canvas.getContext('2d');

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);
  }

  // Отрисовка интерьера внутри здания от 1-го лица
  function renderInterior(bld) {
    if (!canvas) initCanvas();
    if (!ctx) return;

    var w = canvas.width;
    var h = canvas.height;

    // Стены и потолок зала
    var wallGrad = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    wallGrad.addColorStop(0, '#090d16');
    wallGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h * 0.65);

    // Пол (плитка / ламинат с перспективой)
    var floorGrad = ctx.createLinearGradient(0, h * 0.65, 0, h);
    floorGrad.addColorStop(0, '#0f172a');
    floorGrad.addColorStop(1, '#334155');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, h * 0.65, w, h * 0.35);

    // Линии перспективы стен
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w * 0.25, h * 0.25);
    ctx.moveTo(w, 0); ctx.lineTo(w * 0.75, h * 0.25);
    ctx.moveTo(0, h); ctx.lineTo(w * 0.25, h * 0.65);
    ctx.moveTo(w, h); ctx.lineTo(w * 0.75, h * 0.65);
    ctx.strokeRect(w * 0.25, h * 0.25, w * 0.5, h * 0.4);
    ctx.stroke();

    // Неоновая вывеска внутри помещения
    ctx.fillStyle = '#090d16';
    ctx.fillRect(w * 0.3, h * 0.12, w * 0.4, 46);
    ctx.strokeStyle = bld.accent;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(w * 0.3, h * 0.12, w * 0.4, 46);
    ctx.font = 'bold 18px sans-serif';
    ctx.fillStyle = bld.accent;
    ctx.textAlign = 'center';
    ctx.fillText(bld.name.toUpperCase(), w * 0.5, h * 0.12 + 29);

    // Фигура NPC-менеджера за стойкой
    var npcX = w * 0.5;
    var npcY = h * 0.52;
    // Голова
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(npcX, npcY - 52, 18, 0, Math.PI * 2);
    ctx.fill();
    // Пиджак / форма
    ctx.fillStyle = bld.accent;
    ctx.fillRect(npcX - 24, npcY - 30, 48, 52);
    // Имя NPC над головой
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('👤 ' + bld.npc, npcX, npcY - 78);

    // Стойка ресепшена перед NPC
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(w * 0.34, h * 0.54, w * 0.32, h * 0.14);
    ctx.strokeStyle = bld.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.34, h * 0.54, w * 0.32, h * 0.14);
  }
  function renderFirstPerson(dt, speedKmh, steerOffset, roadTitle, onEnterBuilding) {
    if (!canvas) initCanvas();
    if (!ctx) return;

    var w = canvas.width;
    var h = canvas.height;
    var horizon = h * 0.44;
    var vanishX = w * 0.5 - steerOffset * 140;

    distTravelled += (speedKmh / 3.6) * dt * 2.2;

    // Небо с лёгкими облаками
    var skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
    skyGrad.addColorStop(0, '#2563eb');
    skyGrad.addColorStop(0.65, '#60a5fa');
    skyGrad.addColorStop(1, '#dbeafe');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizon);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(w * 0.22, horizon * 0.32, 38, 0, Math.PI * 2);
    ctx.arc(w * 0.26, horizon * 0.30, 48, 0, Math.PI * 2);
    ctx.arc(w * 0.74, horizon * 0.26, 42, 0, Math.PI * 2);
    ctx.fill();

    // Зелёная обочина и лесополоса
    var grassGrad = ctx.createLinearGradient(0, horizon, 0, h);
    grassGrad.addColorStop(0, '#166534');
    grassGrad.addColorStop(0.35, '#15803d');
    grassGrad.addColorStop(1, '#14532d');
    ctx.fillStyle = grassGrad;
    ctx.fillRect(0, horizon, w, h - horizon);

    var roadBottomW = w * 1.15;
    var roadTopW = 16;

    // Песчаная обочина
    ctx.fillStyle = '#78716c';
    ctx.beginPath();
    ctx.moveTo(vanishX - roadTopW * 0.75, horizon);
    ctx.lineTo(vanishX + roadTopW * 0.75, horizon);
    ctx.lineTo(w * 0.5 + roadBottomW * 0.58, h);
    ctx.lineTo(w * 0.5 - roadBottomW * 0.58, h);
    ctx.closePath();
    ctx.fill();

    // Асфальт
    var roadGrad = ctx.createLinearGradient(0, horizon, 0, h);
    roadGrad.addColorStop(0, '#475569');
    roadGrad.addColorStop(0.4, '#334155');
    roadGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(vanishX - roadTopW * 0.5, horizon);
    ctx.lineTo(vanishX + roadTopW * 0.5, horizon);
    ctx.lineTo(w * 0.5 + roadBottomW * 0.5, h);
    ctx.lineTo(w * 0.5 - roadBottomW * 0.5, h);
    ctx.closePath();
    ctx.fill();

    // Боковая разметка
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(vanishX - roadTopW * 0.44, horizon);
    ctx.lineTo(w * 0.5 - roadBottomW * 0.44, h);
    ctx.moveTo(vanishX + roadTopW * 0.44, horizon);
    ctx.lineTo(w * 0.5 + roadBottomW * 0.44, h);
    ctx.stroke();

    // Осевая разметка
    var stripeCycle = 40;
    var offset = distTravelled % stripeCycle;
    for (var z = 4; z < 360; z += stripeCycle) {
      var z1 = z - offset;
      var z2 = z1 + 18;
      if (z2 <= 2) continue;
      if (z1 < 2) z1 = 2;

      var p1 = 1 / (z1 * 0.045);
      var p2 = 1 / (z2 * 0.045);
      var y1 = horizon + (h - horizon) * Math.min(1, p1);
      var y2 = horizon + (h - horizon) * Math.min(1, p2);
      var x1 = vanishX + (w * 0.5 - vanishX) * Math.min(1, p1);
      var x2 = vanishX + (w * 0.5 - vanishX) * Math.min(1, p2);

      ctx.strokeStyle = 'rgba(248, 250, 252, 0.85)';
      ctx.lineWidth = Math.max(1.5, 6 * p2);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Синяя навигационная полоса и белая стрелка
    ctx.fillStyle = 'rgba(99, 102, 241, 0.72)';
    ctx.beginPath();
    ctx.moveTo(vanishX - 3, horizon + 10);
    ctx.lineTo(vanishX + 3, horizon + 10);
    ctx.lineTo(w * 0.5 + 24, h);
    ctx.lineTo(w * 0.5 - 24, h);
    ctx.closePath();
    ctx.fill();

    var arrowY = h - 135;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, arrowY - 26);
    ctx.lineTo(w * 0.5 - 26, arrowY + 12);
    ctx.lineTo(w * 0.5, arrowY + 2);
    ctx.lineTo(w * 0.5 + 26, arrowY + 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Деревья и фонарные столбы
    var treeCycle = 55;
    var tOff = distTravelled % treeCycle;
    for (var tz = 320; tz > 6; tz -= treeCycle) {
      var curZ = tz - tOff;
      if (curZ <= 4) continue;
      var sc = 1 / (curZ * 0.045);
      if (sc > 1.3) continue;
      var sy = horizon + (h - horizon) * sc;
      var cx = vanishX + (w * 0.5 - vanishX) * sc;
      var rw = roadTopW + (roadBottomW - roadTopW) * sc;

      [-1, 1].forEach(function (side) {
        // Фонарный столб у обочины
        var px = cx + side * (rw * 0.54);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(px - 2 * sc, sy - 75 * sc, 4 * sc, 75 * sc);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(px - side * 8 * sc, sy - 75 * sc, 10 * sc, 3 * sc);

        // Дерево за обочиной
        var tx = cx + side * (rw * 0.72 + 45 * sc);
        ctx.fillStyle = '#451a03';
        ctx.fillRect(tx - 4 * sc, sy - 45 * sc, 8 * sc, 45 * sc);
        ctx.fillStyle = side === -1 ? '#166534' : '#15803d';
        ctx.beginPath();
        ctx.arc(tx, sy - 65 * sc, 36 * sc, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    // Здания с вывесками вдоль дороги
    var nearBuilding = null;
    var loopPos = ((distTravelled % LOOP_LEN) + LOOP_LEN) % LOOP_LEN;
    for (var b = 0; b < ROAD_BUILDINGS.length; b++) {
      var bld = ROAD_BUILDINGS[b];
      var relZ = bld.dist - loopPos;
      if (relZ < -50) relZ += LOOP_LEN;
      if (relZ > 4 && relZ < 340) {
        var bScale = 1 / (relZ * 0.045);
        var by = horizon + (h - horizon) * bScale;
        var bcx = vanishX + (w * 0.5 - vanishX) * bScale;
        var brw = roadTopW + (roadBottomW - roadTopW) * bScale;

        var bw = 190 * bScale;
        var bh = 135 * bScale;
        var bx = bcx + bld.side * (brw * 0.62 + bw * 0.55) - bw * 0.5;

        ctx.fillStyle = '#1e293b';
        ctx.fillRect(bx, by - bh, bw, bh);
        ctx.strokeStyle = bld.accent;
        ctx.lineWidth = Math.max(1.5, 3 * bScale);
        ctx.strokeRect(bx, by - bh, bw, bh);

        ctx.fillStyle = bld.accent;
        ctx.fillRect(bx + bw * 0.4, by - bh * 0.42, bw * 0.2, bh * 0.42);

        if (bScale > 0.14) {
          ctx.font = 'bold ' + Math.max(10, Math.round(14 * bScale)) + 'px sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(bld.name, bx + bw * 0.5, by - bh - 8 * bScale);
        }

        if (relZ < 32) nearBuilding = bld;
      }
    }

    // Встречный и попутный трафик
    for (var t = 0; t < traffic.length; t++) {
      var car = traffic[t];
      car.z += ((car.speed - speedKmh) / 3.6) * dt * 2.2;
      if (car.z < 5) car.z += 900;
      if (car.z > 900) car.z -= 900;

      if (car.z > 6 && car.z < 340) {
        var cScale = 1 / (car.z * 0.045);
        var cy = horizon + (h - horizon) * cScale;
        var ccx = vanishX + (w * 0.5 - vanishX) * cScale;
        var crw = roadTopW + (roadBottomW - roadTopW) * cScale;
        var carX = ccx + car.lane * (crw * 0.42);

        var cw = 64 * cScale;
        var ch = 36 * cScale;
        ctx.fillStyle = car.color;
        ctx.fillRect(carX - cw * 0.5, cy - ch, cw, ch);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(carX - cw * 0.38, cy - ch * 0.9, cw * 0.76, ch * 0.35);
        ctx.fillStyle = car.speed < 0 ? '#fef08a' : '#ef4444';
        ctx.fillRect(carX - cw * 0.42, cy - ch * 0.35, cw * 0.2, ch * 0.18);
        ctx.fillRect(carX + cw * 0.22, cy - ch * 0.35, cw * 0.2, ch * 0.18);
      }
    }

    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(roadTitle || 'Дмитровское шоссе', w * 0.5, arrowY - 42);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(roadTitle || 'Дмитровское шоссе', w * 0.5, arrowY - 42);

    if (onEnterBuilding) onEnterBuilding(nearBuilding);
  }

  return {
    renderFirstPerson: renderFirstPerson,
    renderInterior: renderInterior
  };
})();
