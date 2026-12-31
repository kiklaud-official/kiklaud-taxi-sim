window.KIKLAUD_WORLD = (function () {
  var canvas = null;
  var ctx = null;
  var tileCache = {};
  var zoom = 16; // Масштаб (16 = видны дома и дворы, 12 = трассы, 6 = весь СНГ)
  var layerMode = 'hybrid'; // hybrid (спутник + улицы), scheme (схема), sat (спутник)
  var routePoints = [];
  var destPoint = null;

  var CITIES = [
    { name: 'Москва (Центр)', lat: 55.7558, lng: 37.6173 },
    { name: 'Красногорск', lat: 55.8214, lng: 37.3396 },
    { name: 'Химки', lat: 55.8887, lng: 37.4304 },
    { name: 'Дмитров', lat: 56.3439, lng: 37.5203 },
    { name: 'Талдом', lat: 56.7322, lng: 37.5289 },
    { name: 'Клин', lat: 56.3317, lng: 36.7287 },
    { name: 'Тверь', lat: 56.8587, lng: 35.9176 },
    { name: 'Великий Новгород', lat: 58.5228, lng: 31.2698 },
    { name: 'Санкт-Петербург', lat: 59.9343, lng: 30.3351 },
    { name: 'Серпухов', lat: 54.9158, lng: 37.4111 },
    { name: 'Тула', lat: 54.1931, lng: 37.6173 },
    { name: 'Воронеж', lat: 51.6608, lng: 39.2003 },
    { name: 'Ростов-на-Дону', lat: 47.2357, lng: 39.7015 },
    { name: 'Краснодар', lat: 45.0355, lng: 38.9753 },
    { name: 'Владимир', lat: 56.1290, lng: 40.4066 },
    { name: 'Нижний Новгород', lat: 56.3269, lng: 44.0059 },
    { name: 'Казань', lat: 55.7961, lng: 49.1064 },
    { name: 'Самара', lat: 53.1959, lng: 50.1002 },
    { name: 'Екатеринбург', lat: 56.8389, lng: 60.6057 },
    { name: 'Смоленск', lat: 54.7826, lng: 32.0453 },
    { name: 'Минск', lat: 53.9006, lng: 27.5590 },
    { name: 'Брест', lat: 52.0976, lng: 23.7341 },
    { name: 'Астана', lat: 51.1694, lng: 71.4491 },
    { name: 'Алматы', lat: 43.2389, lng: 76.8897 }
  ];

  var CHECKPOINTS = [
    { name: 'Пост ДПС М-11 (Химки)', lat: 55.9102, lng: 37.4015, limit: 110, cooldown: 0 },
    { name: 'Камера М-11 (Тверь)', lat: 56.8120, lng: 35.8950, limit: 130, cooldown: 0 },
    { name: 'Весовой контроль М-4 «Дон»', lat: 54.9012, lng: 38.0750, limit: 110, cooldown: 0 },
    { name: 'Пост ДПС М-1 «Беларусь»', lat: 55.5785, lng: 36.6950, limit: 110, cooldown: 0 },
    { name: 'Камера М-7 «Волга»', lat: 55.7963, lng: 37.9680, limit: 100, cooldown: 0 },
    { name: 'Пост ДПС Новая Рига (Красногорск)', lat: 55.7950, lng: 37.2850, limit: 110, cooldown: 0 }
  ];

  var ROADSIDE_HUBS = [
    { name: 'АЗС и Кафе «Новорижская» (Красногорск)', lat: 55.8050, lng: 37.3100 },
    { name: 'АЗС и Кафе «Трасса М-11» (Клин)', lat: 56.3550, lng: 36.6800 },
    { name: 'АЗС и Столовая «М-4 Дон»', lat: 54.2500, lng: 37.6500 },
    { name: 'АЗС и Кафе «М-1 Минское»', lat: 54.8200, lng: 32.1500 },
    { name: 'АЗС и Кафе «М-7 Волга»', lat: 56.1500, lng: 40.4800 },
    { name: 'АЗС «Северный тракт» (Талдом)', lat: 56.7100, lng: 37.5300 }
  ];

  // Перевод координат (lat, lng) в пиксели Веб-Меркатора
  function latLngToWorldPx(lat, lng, z) {
    var scale = 256 * Math.pow(2, z);
    var x = ((lng + 180) / 360) * scale;
    var sinLat = Math.sin((lat * Math.PI) / 180);
    var y = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale;
    return { x: x, y: y };
  }

  function worldPxToLatLng(px, py, z) {
    var scale = 256 * Math.pow(2, z);
    var lng = (px / scale) * 360 - 180;
    var n = Math.PI - (2 * Math.PI * py) / scale;
    var lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
    return { lat: lat, lng: lng };
  }

  function getTileUrl(tx, ty, z) {
    var sub = ['mt0', 'mt1', 'mt2', 'mt3'][(tx + ty) & 3];
    var lyrs = layerMode === 'hybrid' ? 'y' : (layerMode === 'sat' ? 's' : 'm');
    return 'https://' + sub + 'about:sanitized' + lyrs + '&hl=ru&x=' + tx + '&y=' + ty + '&z=' + z;
  }

  function getTileImage(tx, ty, z) {
    var key = layerMode + '_' + z + '_' + tx + '_' + ty;
    if (tileCache[key]) return tileCache[key];

    var img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = getTileUrl(tx, ty, z);
    tileCache[key] = img;
    return img;
  }

  function calcKm(lat1, lng1, lat2, lng2) {
    var R = 6371;
    var dLat = ((lat2 - lat1) * Math.PI) / 180;
    var dLng = ((lng2 - lng1) * Math.PI) / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function initMap(containerId, startLat, startLng, iconChar, onMapClick) {
    var container = document.getElementById(containerId);
    container.innerHTML = '';
    canvas = document.createElement('canvas');
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);
    ctx = canvas.getContext('2d');

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      changeZoom(e.deltaY < 0 ? 1 : -1);
    }, { passive: false });

    canvas.addEventListener('click', function (e) {
      if (!onMapClick || !lastRenderCenter) return;
      var rect = canvas.getBoundingClientRect();
      var dx = e.clientX - rect.left - canvas.width / 2;
      var dy = e.clientY - rect.top - canvas.height / 2;
      var centerPx = latLngToWorldPx(lastRenderCenter.lat, lastRenderCenter.lng, zoom);
      var targetLL = worldPxToLatLng(centerPx.x + dx, centerPx.y + dy, zoom);
      onMapClick(targetLL.lat, targetLL.lng);
    });
  }

  var lastRenderCenter = null;

  function renderMap(lat, lng, heading, iconChar) {
    if (!ctx || !canvas) return;
    lastRenderCenter = { lat: lat, lng: lng };
    var w = canvas.width;
    var h = canvas.height;

    ctx.fillStyle = '#0b1120';
    ctx.fillRect(0, 0, w, h);

    var centerPx = latLngToWorldPx(lat, lng, zoom);
    var topLeftX = centerPx.x - w / 2;
    var topLeftY = centerPx.y - h / 2;

    var startTileX = Math.floor(topLeftX / 256);
    var startTileY = Math.floor(topLeftY / 256);
    var endTileX = Math.floor((topLeftX + w) / 256);
    var endTileY = Math.floor((topLeftY + h) / 256);
    var maxTiles = Math.pow(2, zoom);

    for (var tx = startTileX; tx <= endTileX; tx++) {
      for (var ty = startTileY; ty <= endTileY; ty++) {
        if (ty < 0 || ty >= maxTiles) continue;
        var wrappedX = ((tx % maxTiles) + maxTiles) % maxTiles;
        var drawX = Math.round(tx * 256 - topLeftX);
        var drawY = Math.round(ty * 256 - topLeftY);

        var img = getTileImage(wrappedX, ty, zoom);
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, drawX, drawY, 256, 256);
        } else {
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
          ctx.strokeRect(drawX, drawY, 256, 256);
        }
      }
    }

    function toScreen(ptLat, ptLng) {
      var p = latLngToWorldPx(ptLat, ptLng, zoom);
      return { x: p.x - topLeftX, y: p.y - topLeftY };
    }

    // Линия маршрута GPS
    if (routePoints.length > 1) {
      ctx.strokeStyle = destPoint && destPoint.isGrey ? '#fb7185' : '#38bdf8';
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (var r = 0; r < routePoints.length; r++) {
        var sp = toScreen(routePoints[r][0], routePoints[r][1]);
        if (r === 0) ctx.moveTo(sp.x, sp.y);
        else ctx.lineTo(sp.x, sp.y);
      }
      ctx.stroke();
    }

    // Точка назначения
    if (destPoint) {
      var dp = toScreen(destPoint.lat, destPoint.lng);
      ctx.fillStyle = destPoint.isGrey ? '#e11d48' : '#16a34a';
      ctx.beginPath();
      ctx.arc(dp.x, dp.y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // АЗС и Кафе на трассах
    ROADSIDE_HUBS.forEach(function (hub) {
      var hp = toScreen(hub.lat, hub.lng);
      if (hp.x > -30 && hp.x < w + 30 && hp.y > -30 && hp.y < h + 30) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.arc(hp.x, hp.y, 6, 0, Math.PI * 2);
        ctx.fill();
        if (zoom >= 11) {
          ctx.font = 'bold 11px sans-serif';
          ctx.fillStyle = '#fef08a';
          ctx.fillText('⛽ АЗС', hp.x + 9, hp.y + 4);
        }
      }
    });

    // Посты ДПС и камеры
    CHECKPOINTS.forEach(function (cp) {
      var cpp = toScreen(cp.lat, cp.lng);
      if (cpp.x > -30 && cpp.x < w + 30 && cpp.y > -30 && cpp.y < h + 30) {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(cpp.x, cpp.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        if (zoom >= 12) {
          ctx.font = 'bold 10px sans-serif';
          ctx.fillStyle = '#fca5a5';
          ctx.fillText('📸 ' + cp.limit, cpp.x + 8, cpp.y + 4);
        }
      }
    });

    // Города СНГ
    CITIES.forEach(function (c) {
      var cp = toScreen(c.lat, c.lng);
      if (cp.x > -60 && cp.x < w + 60 && cp.y > -30 && cp.y < h + 30) {
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(cp.x, cp.y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.font = 'bold 12px sans-serif';
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = 'rgba(0,0,0,0.85)';
        ctx.lineWidth = 3;
        ctx.strokeText(c.name, cp.x + 10, cp.y + 4);
        ctx.fillText(c.name, cp.x + 10, cp.y + 4);
      }
    });

    // Маркер игрока в центре экрана
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate((heading * Math.PI) / 180);

    // Конус направления взгляда
    var grad = ctx.createRadialGradient(0, 0, 4, 0, -28, 34);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.55)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-16, -34);
    ctx.lineTo(16, -34);
    ctx.closePath();
    ctx.fill();

    ctx.font = '24px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(iconChar || '🚗', 0, 0);
    ctx.restore();
  }

  function changeZoom(delta) {
    zoom = Math.max(4, Math.min(19, zoom + delta));
  }

  function setZoom(z) {
    zoom = Math.max(4, Math.min(19, z));
  }

  function cycleMapLayer() {
    var order = ['hybrid', 'scheme', 'sat'];
    layerMode = order[(order.indexOf(layerMode) + 1) % order.length];
    if (layerMode === 'hybrid') return '🛰️ Спутник + Улицы';
    if (layerMode === 'scheme') return '🗺️ Дорожная Схема';
    return '🌍 Чистый Спутник';
  }

  function clearRoute() {
    routePoints = [];
    destPoint = null;
  }

  function buildRealRoute(fromLat, fromLng, toLat, toLng, isGrey, isFoot, callback) {
    destPoint = { lat: toLat, lng: toLng, isGrey: isGrey };
    routePoints = [[fromLat, fromLng], [toLat, toLng]];
    var profile = isFoot ? 'foot' : 'driving';
    var url = 'https://project-osrm.org' + profile + '/' +
      fromLng + ',' + fromLat + ';' + toLng + ',' + toLat + '?overview=full&geometries=geojson';

    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.routes && data.routes[0]) {
          routePoints = data.routes[0].geometry.coordinates.map(function (pt) { return [pt[1], pt[0]]; });
          if (callback) callback(data.routes[0].distance / 1000);
        } else {
          if (callback) callback(calcKm(fromLat, fromLng, toLat, toLng));
        }
      })
      .catch(function () {
        if (callback) callback(calcKm(fromLat, fromLng, toLat, toLng));
      });
  }

  function getNearestCity(lat, lng) {
    var best = CITIES[0], minD = Infinity;
    for (var i = 0; i < CITIES.length; i++) {
      var d = calcKm(lat, lng, CITIES[i].lat, CITIES[i].lng);
      if (d < minD) { minD = d; best = CITIES[i]; }
    }
    return { city: best, distKm: minD };
  }

  function getNearbyHub(lat, lng) {
    for (var i = 0; i < ROADSIDE_HUBS.length; i++) {
      if (calcKm(lat, lng, ROADSIDE_HUBS[i].lat, ROADSIDE_HUBS[i].lng) < 3.5) {
        return ROADSIDE_HUBS[i];
      }
    }
    return null;
  }

  function checkSpeedCheckpoints(lat, lng, speedKmh, isGreyJob, dt) {
    for (var i = 0; i < CHECKPOINTS.length; i++) {
      var cp = CHECKPOINTS[i];
      if (cp.cooldown > 0) cp.cooldown -= dt;
      if (cp.cooldown <= 0 && calcKm(lat, lng, cp.lat, cp.lng) < 2.5) {
        if (speedKmh > cp.limit || isGreyJob) {
          cp.cooldown = 30;
          return cp;
        }
      }
    }
    return null;
  }

  return {
    CITIES: CITIES,
    calcKm: calcKm,
    initMap: initMap,
    renderMap: renderMap,
    changeZoom: changeZoom,
    setZoom: setZoom,
    cycleMapLayer: cycleMapLayer,
    clearRoute: clearRoute,
    buildRealRoute: buildRealRoute,
    getNearestCity: getNearestCity,
    getNearbyHub: getNearbyHub,
    checkSpeedCheckpoints: checkSpeedCheckpoints
  };
})();
