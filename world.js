window.KIKLAUD_WORLD = (function () {
  var map = null;
  var playerMarker = null;
  var routeLine = null;
  var destMarker = null;
  var currentTileLayer = null;
  var currentLayerMode = 'hybrid'; // hybrid (спутник + улицы), sat (чистый спутник), scheme (схема дорог)

  // Актуальные тайловые слои спутника и дорожной схемы
  var TILE_LAYERS = {
    hybrid: {
      name: '🛰️ Спутник + Улицы',
      url: 'https://google.com{x}&y={y}&z={z}'
    },
    sat: {
      name: '🌍 Чистый Спутник',
      url: 'https://google.com{x}&y={y}&z={z}'
    },
    scheme: {
      name: '🗺️ Дорожная Схема',
      url: 'https://google.com{x}&y={y}&z={z}'
    }
  };

  // Реальные города СНГ и Подмосковья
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

  // Посты контроля скорости и весового контроля
  var CHECKPOINTS = [
    { name: 'Пост ДПС М-11 (Химки)', lat: 55.9102, lng: 37.4015, limit: 110, cooldown: 0 },
    { name: 'Камера контроля М-11 (Тверь)', lat: 56.8120, lng: 35.8950, limit: 130, cooldown: 0 },
    { name: 'Пост весового контроля М-4 «Дон»', lat: 54.9012, lng: 38.0750, limit: 110, cooldown: 0 },
    { name: 'Пост ДПС М-1 «Беларусь»', lat: 55.5785, lng: 36.6950, limit: 110, cooldown: 0 },
    { name: 'Камера потока М-7 «Волга»', lat: 55.7963, lng: 37.9680, limit: 100, cooldown: 0 },
    { name: 'Пост ДПС Новорижское шоссе (Красногорск)', lat: 55.7950, lng: 37.2850, limit: 110, cooldown: 0 }
  ];

  // Придорожные комплексы (АЗС + Кафе)
  var ROADSIDE_HUBS = [
    { name: 'АЗС и Кафе «Новорижская» (Красногорск)', lat: 55.8050, lng: 37.3100 },
    { name: 'АЗС и Кафе «Трасса М-11» (Клин)', lat: 56.3550, lng: 36.6800 },
    { name: 'АЗС и Столовая «М-4 Дон»', lat: 54.2500, lng: 37.6500 },
    { name: 'АЗС и Кафе «М-1 Минское»', lat: 54.8200, lng: 32.1500 },
    { name: 'АЗС и Кафе «М-7 Волга»', lat: 56.1500, lng: 40.4800 },
    { name: 'АЗС «Северный тракт» (Талдом)', lat: 56.7100, lng: 37.5300 }
  ];

  function calcKm(lat1, lng1, lat2, lng2) {
    var R = 6371;
    var dLat = (lat2 - lat1) * Math.PI / 180;
    var dLng = (lng2 - lng1) * Math.PI / 180;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function setMapLayer(mode) {
    if (!map || !TILE_LAYERS[mode]) return;
    currentLayerMode = mode;
    if (currentTileLayer) map.removeLayer(currentTileLayer);
    currentTileLayer = L.tileLayer(TILE_LAYERS[mode].url, {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3']
    }).addTo(map);
    return TILE_LAYERS[mode].name;
  }

  function cycleMapLayer() {
    var order = ['hybrid', 'scheme', 'sat'];
    var next = order[(order.indexOf(currentLayerMode) + 1) % order.length];
    return setMapLayer(next);
  }

  function initMap(containerId, startLat, startLng, iconChar, onMapClick) {
    map = L.map(containerId, {
      center: [startLat, startLng],
      zoom: 16, // Близкий масштаб, чтобы сразу видеть реальные дома, дворы и улицы
      zoomControl: false,
      attributionControl: false
    });

    setMapLayer('hybrid');

    CITIES.forEach(function (c) {
      L.circleMarker([c.lat, c.lng], {
        radius: 6, color: '#38bdf8', fillColor: '#0284c7', fillOpacity: 0.9, weight: 2
      }).addTo(map).bindTooltip('🏙️ ' + c.name, { direction: 'top' });
    });

    ROADSIDE_HUBS.forEach(function (h) {
      L.circleMarker([h.lat, h.lng], {
        radius: 6, color: '#facc15', fillColor: '#eab308', fillOpacity: 0.95, weight: 2
      }).addTo(map).bindTooltip('⛽ ' + h.name, { direction: 'top' });
    });

    CHECKPOINTS.forEach(function (cp) {
      L.circleMarker([cp.lat, cp.lng], {
        radius: 5, color: '#f43f5e', fillColor: '#e11d48', fillOpacity: 0.9, weight: 2
      }).addTo(map).bindTooltip('📸 ' + cp.name + ' (Лимит ' + cp.limit + ' км/ч)', { direction: 'top' });
    });

    var pIcon = L.divIcon({
      className: 'car-marker-icon',
      html: '<div id="car-rot" style="transform:rotate(0deg);">' + iconChar + '</div>',
      iconSize: [32, 32],
      iconAnchor: [16, 16]
    });
    playerMarker = L.marker([startLat, startLng], { icon: pIcon }).addTo(map);

    if (onMapClick) {
      map.on('click', function (e) { onMapClick(e.latlng.lat, e.latlng.lng); });
    }
    return map;
  }

  function setZoom(z) {
    if (map) map.setZoom(z);
  }

  function clearRoute() {
    if (routeLine && map) { map.removeLayer(routeLine); routeLine = null; }
    if (destMarker && map) { map.removeLayer(destMarker); destMarker = null; }
  }

  function buildRealRoute(fromLat, fromLng, toLat, toLng, isGrey, isFoot, callback) {
    clearRoute();
    var color = isGrey ? '#fb7185' : (isFoot ? '#4ade80' : '#38bdf8');
    var profile = isFoot ? 'foot' : 'driving';

    destMarker = L.circleMarker([toLat, toLng], {
      radius: 10, color: color, fillColor: color, fillOpacity: 0.65, weight: 3
    }).addTo(map);

    var osrmUrl = 'https://project-osrm.org' + profile + '/' +
      fromLng + ',' + fromLat + ';' + toLng + ',' + toLat + '?overview=full&geometries=geojson';

    fetch(osrmUrl)
      .then(function (r) { return r.json(); })
      .then(function (data) {
        if (data && data.routes && data.routes[0]) {
          var coords = data.routes[0].geometry.coordinates.map(function (pt) { return [pt[1], pt[0]]; });
          routeLine = L.polyline(coords, { color: color, weight: 5, opacity: 0.9 }).addTo(map);
          var km = data.routes[0].distance / 1000;
          if (callback) callback(km);
        } else {
          throw new Error('No route');
        }
      })
      .catch(function () {
        routeLine = L.polyline([[fromLat, fromLng], [toLat, toLng]], { color: color, weight: 4, dashArray: '8, 8' }).addTo(map);
        if (callback) callback(calcKm(fromLat, fromLng, toLat, toLng));
      });
  }

  function updatePlayer(lat, lng, heading, iconChar) {
    if (!playerMarker || !map) return;
    playerMarker.setLatLng([lat, lng]);
    var rotEl = document.getElementById('car-rot');
    if (rotEl) {
      if (iconChar) rotEl.innerText = iconChar;
      rotEl.style.transform = 'rotate(' + heading + 'deg)';
    }
    map.panTo([lat, lng], { animate: false });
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
    cycleMapLayer: cycleMapLayer,
    setZoom: setZoom,
    clearRoute: clearRoute,
    buildRealRoute: buildRealRoute,
    updatePlayer: updatePlayer,
    getNearestCity: getNearestCity,
    getNearbyHub: getNearbyHub,
    checkSpeedCheckpoints: checkSpeedCheckpoints
  };
})();

