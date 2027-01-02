window.KIKLAUD_PANO = (function () {
  var canvas = null;
  var ctx = null;
  var distTravelled = 0;
  var wheelAngle = 0;
  var asphaltPattern = null;

  var ROAD_BUILDINGS = [
    { dist: 380, side: 1, name: 'АЗС «Киклауд-Нефть» и Кафе', npc: 'Кассир Анна', accent: '#facc15', action: 'services' },
    { dist: 950, side: -1, name: 'Логистический Центр (Офиц.)', npc: 'Диспетчер Сергей', accent: '#38bdf8', action: 'jobs_white' },
    { dist: 1600, side: 1, name: 'Автосалон и Перекуп Б/У', npc: 'Менеджер Артур', accent: '#4ade80', action: 'garage' },
    { dist: 2300, side: -1, name: 'База «ВторЧерМет» (Серый нал)', npc: 'Приёмщик Михалыч', accent: '#fb7185', action: 'jobs_grey' },
    { dist: 3050, side: 1, name: 'ЖК «Столичный Квартал»', npc: 'Риелтор Елена', accent: '#c084fc', action: 'cities' }
  ];
  var LOOP_LEN = 3600;

  var traffic = [
    { z: 130, lane: -0.52, speed: -55, body: '#cbd5e1', roof: '#94a3b8' },
    { z: 310, lane: 0.52, speed: 45, body: '#0284c7', roof: '#0369a1' },
    { z: 540, lane: -0.52, speed: -65, body: '#eab308', roof: '#ca8a04' },
    { z: 790, lane: 0.52, speed: 50, body: '#dc2626', roof: '#991b1b' }
  ];

  function createAsphaltTexture() {
    var pCanvas = document.createElement('canvas');
    pCanvas.width = 128;
    pCanvas.height = 128;
    var pCtx = pCanvas.getContext('2d');
    pCtx.fillStyle = '#1e293b';
    pCtx.fillRect(0, 0, 128, 128);
    for (var i = 0; i < 1800; i++) {
      var x = Math.random() * 128;
      var y = Math.random() * 128;
      pCtx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.18)';
      pCtx.fillRect(x, y, 2, 2);
    }
    return ctx.createPattern(pCanvas, 'repeat');
  }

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
    asphaltPattern = createAsphaltTexture();

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);
  }

  function drawCockpit(w, h, speedKmh, steerOffset, isOnFoot) {
    if (isOnFoot) return;
    wheelAngle += (steerOffset * 0.65 - wheelAngle) * 0.15;

    // 1. КАПОТ МАШИНЫ С БЛИКАМИ
    var hoodGrad = ctx.createLinearGradient(0, h * 0.76, 0, h);
    hoodGrad.addColorStop(0, '#334155');
    hoodGrad.addColorStop(0.35, '#1e293b');
    hoodGrad.addColorStop(1, '#090d16');
    ctx.fillStyle = hoodGrad;
    ctx.beginPath();
    ctx.moveTo(w * 0.24, h * 0.82);
    ctx.lineTo(w * 0.76, h * 0.82);
    ctx.lineTo(w * 0.92, h);
    ctx.lineTo(w * 0.08, h);
    ctx.closePath();
    ctx.fill();

    // Рёбра жёсткости на капоте
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(w * 0.34, h * 0.82); ctx.lineTo(w * 0.28, h * 0.92);
    ctx.moveTo(w * 0.66, h * 0.82); ctx.lineTo(w * 0.72, h * 0.92);
    ctx.stroke();

    // 2. ТОРПЕДО (ПРИБОРНАЯ ПАНЕЛЬ)
    var dashGrad = ctx.createLinearGradient(0, h * 0.84, 0, h);
    dashGrad.addColorStop(0, '#0f172a');
    dashGrad.addColorStop(1, '#030712');
    ctx.fillStyle = dashGrad;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.88);
    ctx.quadraticCurveTo(w * 0.38, h * 0.81, w * 0.56, h * 0.86);
    ctx.lineTo(w, h * 0.88);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();

    // Неоновая подсветка салона
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.885);
    ctx.quadraticCurveTo(w * 0.38, h * 0.815, w * 0.56, h * 0.865);
    ctx.lineTo(w, h * 0.885);
    ctx.stroke();

    // 3. СТОЙКИ ЛОБОВОГО СТЕКЛА И ЗЕРКАЛО ЗАДНЕГО ВИДА
    ctx.fillStyle = '#05080f';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w * 0.06, 0); ctx.lineTo(w * 0.02, h); ctx.lineTo(0, h);
    ctx.moveTo(w, 0); ctx.lineTo(w * 0.94, 0); ctx.lineTo(w * 0.98, h); ctx.lineTo(w, h);
    ctx.fill();

    // Зеркало сверху по центру
    ctx.fillStyle = '#090d16';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(w * 0.43, 12, w * 0.14, 34, 8);
    ctx.fill();
    ctx.stroke();

    // 4. РУЛЬ, КОТОРЫЙ ПОВОРАЧИВАЕТСЯ ВМЕСТЕ С МАШИНОЙ
    var wheelX = w * 0.36;
    var wheelY = h * 0.95;
    var wheelR = Math.min(w, h) * 0.14;

    ctx.save();
    ctx.translate(wheelX, wheelY);
    ctx.rotate(wheelAngle);

    // Обод руля
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR + 6, 0, Math.PI * 2);
    ctx.stroke();

    // Нулевая метка сверху руля
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-4, -wheelR - 7, 8, 14);

    // Спицы и центральная подушка руля
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-wheelR + 6, -8, (wheelR - 6) * 2, 16);
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }
  function renderInterior(bld) {
    if (!canvas) initCanvas();
    if (!ctx) return;
    var w = canvas.width;
    var h = canvas.height;

    var wallGrad = ctx.createLinearGradient(0, 0, 0, h * 0.65);
    wallGrad.addColorStop(0, '#070b14');
    wallGrad.addColorStop(1, '#1e293b');
    ctx.fillStyle = wallGrad;
    ctx.fillRect(0, 0, w, h * 0.65);

    var floorGrad = ctx.createLinearGradient(0, h * 0.65, 0, h);
    floorGrad.addColorStop(0, '#0f172a');
    floorGrad.addColorStop(1, '#334155');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, h * 0.65, w, h * 0.35);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w * 0.24, h * 0.24);
    ctx.moveTo(w, 0); ctx.lineTo(w * 0.76, h * 0.24);
    ctx.moveTo(0, h); ctx.lineTo(w * 0.24, h * 0.65);
    ctx.moveTo(w, h); ctx.lineTo(w * 0.76, h * 0.65);
    ctx.strokeRect(w * 0.24, h * 0.24, w * 0.52, h * 0.41);
    ctx.stroke();

    // Панорамные окна в зале
    ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
    ctx.fillRect(w * 0.27, h * 0.28, w * 0.16, h * 0.24);
    ctx.fillRect(w * 0.57, h * 0.28, w * 0.16, h * 0.24);

    // Неоновая вывеска отдела
    ctx.fillStyle = '#090d16';
    ctx.fillRect(w * 0.28, h * 0.11, w * 0.44, 46);
    ctx.strokeStyle = bld.accent;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(w * 0.28, h * 0.11, w * 0.44, 46);
    ctx.font = 'bold 17px sans-serif';
    ctx.fillStyle = bld.accent;
    ctx.textAlign = 'center';
    ctx.fillText(bld.name.toUpperCase(), w * 0.5, h * 0.11 + 29);

    // Менеджер за стойкой
    var npcX = w * 0.5;
    var npcY = h * 0.52;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(npcX, npcY - 52, 18, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = bld.accent;
    ctx.fillRect(npcX - 24, npcY - 30, 48, 52);
    ctx.font = 'bold 13px sans-serif';
    ctx.fillStyle = '#ffffff';
    ctx.fillText('👤 ' + bld.npc, npcX, npcY - 78);

    // Стойка ресепшена
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(w * 0.34, h * 0.54, w * 0.32, h * 0.14);
    ctx.strokeStyle = bld.accent;
    ctx.lineWidth = 3;
    ctx.strokeRect(w * 0.34, h * 0.54, w * 0.32, h * 0.14);
  }

  function renderFirstPerson(dt, speedKmh, steerOffset, roadTitle, onEnterBuilding, isOnFoot) {
    if (!canvas) initCanvas();
    if (!ctx) return;

    var w = canvas.width;
    var h = canvas.height;
    var horizon = h * 0.45;
    var vanishX = w * 0.5 - steerOffset * 135;

    distTravelled += (speedKmh / 3.6) * dt * 2.3;

    // 1. АТМОСФЕРНОЕ НЕБО (ЗОЛОТОЙ ВЕЧЕР МЕГАПОЛИСА)
    var skyGrad = ctx.createLinearGradient(0, 0, 0, horizon);
    skyGrad.addColorStop(0, '#0f172a');
    skyGrad.addColorStop(0.55, '#1e3a8a');
    skyGrad.addColorStop(0.88, '#ea580c');
    skyGrad.addColorStop(1, '#fde047');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizon);

    // Силуэт далекого мегаполиса на горизонте
    ctx.fillStyle = '#090d16';
    for (var s = 0; s < w; s += 38) {
      var sh = 18 + ((s * 17) % 46);
      ctx.fillRect(s, horizon - sh, 34, sh);
    }

    // 2. ЗЕМЛЯ И ГАЗОН
    var groundGrad = ctx.createLinearGradient(0, horizon, 0, h);
    groundGrad.addColorStop(0, '#0f172a');
    groundGrad.addColorStop(0.3, '#14532d');
    groundGrad.addColorStop(1, '#052e16');
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, horizon, w, h - horizon);

    var roadBottomW = w * 1.18;
    var roadTopW = 18;

    // 3. АСФАЛЬТ С ТЕКСТУРОЙ И ОТБОЙНИКАМИ
    ctx.fillStyle = asphaltPattern || '#1e293b';
    ctx.beginPath();
    ctx.moveTo(vanishX - roadTopW * 0.5, horizon);
    ctx.lineTo(vanishX + roadTopW * 0.5, horizon);
    ctx.lineTo(w * 0.5 + roadBottomW * 0.5, h);
    ctx.lineTo(w * 0.5 - roadBottomW * 0.5, h);
    ctx.closePath();
    ctx.fill();

    // Металлические отбойники по краям трассы
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(vanishX - roadTopW * 0.53, horizon);
    ctx.lineTo(w * 0.5 - roadBottomW * 0.53, h);
    ctx.moveTo(vanishX + roadTopW * 0.53, horizon);
    ctx.lineTo(w * 0.5 + roadBottomW * 0.53, h);
    ctx.stroke();

    // Прерывистая разметка
    var stripeCycle = 38;
    var offset = distTravelled % stripeCycle;
    for (var z = 4; z < 360; z += stripeCycle) {
      var z1 = z - offset;
      var z2 = z1 + 17;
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

    // 4. МНОГОЭТАЖНЫЕ ДОМА И ФОНАРИ ВДОЛЬ УЛИЦЫ
    var blockCycle = 70;
    var bOff = distTravelled % blockCycle;
    for (var bz = 340; bz > 8; bz -= blockCycle) {
      var curZ = bz - bOff;
      if (curZ <= 5) continue;
      var sc = 1 / (curZ * 0.045);
      if (sc > 1.35) continue;
      var sy = horizon + (h - horizon) * sc;
      var cx = vanishX + (w * 0.5 - vanishX) * sc;
      var rw = roadTopW + (roadBottomW - roadTopW) * sc;

      [-1, 1].forEach(function (side) {
        // Фонарный столб с тёплым светом
        var px = cx + side * (rw * 0.55);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(px - 2 * sc, sy - 85 * sc, 4 * sc, 85 * sc);
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(px - side * 6 * sc, sy - 85 * sc, 5 * sc, 0, Math.PI * 2);
        ctx.fill();

        // Многоэтажный городской дом со светящимися окнами
        var mw = 150 * sc;
        var mh = 230 * sc;
        var mx = cx + side * (rw * 0.72 + mw * 0.5) - mw * 0.5;
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(mx, sy - mh, mw, mh);
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(mx, sy - mh, mw, mh);

        if (sc > 0.14) {
          ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
          for (var wy = 20; wy < 200; wy += 34) {
            for (var wx = 16; wx < 130; wx += 32) {
              ctx.fillRect(mx + wx * sc, sy - mh + wy * sc, 16 * sc, 20 * sc);
            }
          }
        }
      });
    }

    // 5. ИНТЕРАКТИВНЫЕ ЗДАНИЯ RP (ВХОД ВНУТРЬ)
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

        var bw = 200 * bScale;
        var bh = 145 * bScale;
        var bx = bcx + bld.side * (brw * 0.62 + bw * 0.55) - bw * 0.5;

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(bx, by - bh, bw, bh);
        ctx.strokeStyle = bld.accent;
        ctx.lineWidth = Math.max(2, 3.5 * bScale);
        ctx.strokeRect(bx, by - bh, bw, bh);

        ctx.fillStyle = bld.accent;
        ctx.fillRect(bx + bw * 0.38, by - bh * 0.45, bw * 0.24, bh * 0.45);

        if (bScale > 0.13) {
          ctx.font = 'bold ' + Math.max(10, Math.round(14 * bScale)) + 'px sans-serif';
          ctx.fillStyle = '#ffffff';
          ctx.textAlign = 'center';
          ctx.fillText(bld.name, bx + bw * 0.5, by - bh - 10 * bScale);
        }

        if (relZ < 32) nearBuilding = bld;
      }
    }

    // 6. ОБЪЁМНЫЙ ТРАФИК АВТОМОБИЛЕЙ
    for (var t = 0; t < traffic.length; t++) {
      var car = traffic[t];
      car.z += ((car.speed - speedKmh) / 3.6) * dt * 2.3;
      if (car.z < 5) car.z += 900;
      if (car.z > 900) car.z -= 900;

      if (car.z > 6 && car.z < 340) {
        var cScale = 1 / (car.z * 0.045);
        var cy = horizon + (h - horizon) * cScale;
        var ccx = vanishX + (w * 0.5 - vanishX) * cScale;
        var crw = roadTopW + (roadBottomW - roadTopW) * cScale;
        var carX = ccx + car.lane * (crw * 0.38);

        var cw = 72 * cScale;
        var ch = 42 * cScale;

        // Тень под машиной
        ctx.fillStyle = 'rgba(0,0,0,0.55)';
        ctx.fillRect(carX - cw * 0.54, cy - 4 * cScale, cw * 1.08, 6 * cScale);

        // Колёса
        ctx.fillStyle = '#090d16';
        ctx.fillRect(carX - cw * 0.48, cy - ch * 0.28, cw * 0.18, ch * 0.28);
        ctx.fillRect(carX + cw * 0.30, cy - ch * 0.28, cw * 0.18, ch * 0.28);

        // Кузов и крыша
        ctx.fillStyle = car.body;
        ctx.fillRect(carX - cw * 0.5, cy - ch * 0.65, cw, ch * 0.48);
        ctx.fillStyle = car.roof;
        ctx.fillRect(carX - cw * 0.38, cy - ch, cw * 0.76, ch * 0.38);

        // Тонированное стекло
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(carX - cw * 0.33, cy - ch * 0.92, cw * 0.66, ch * 0.26);

        // Фары / стоп-сигналы
        ctx.fillStyle = car.speed < 0 ? '#fef08a' : '#ef4444';
        ctx.fillRect(carX - cw * 0.44, cy - ch * 0.45, cw * 0.2, ch * 0.15);
        ctx.fillRect(carX + cw * 0.24, cy - ch * 0.45, cw * 0.2, ch * 0.15);
      }
    }

    // 7. ОТРИСОВКА КАБИНЫ ВОДИТЕЛЯ И РУЛЯ
    drawCockpit(w, h, speedKmh, steerOffset, isOnFoot);

    if (onEnterBuilding) onEnterBuilding(nearBuilding);
  }

  return {
    renderFirstPerson: renderFirstPerson,
    renderInterior: renderInterior
  };
})();
