window.KIKLAUD_PANO = (function () {
  var active = false;
  var currentPhotoUrl = null;
  var lastFetchLat = 0;
  var lastFetchLng = 0;
  var loading = false;

  // Поиск ближайшего реального уличного кадра по координатам через открытый API KartaView
  function updatePanoramaFrame(lat, lng, heading, callback) {
    if (loading) return;
    // Обновляем кадр каждые ~40 метров движения
    var movedKm = window.KIKLAUD_WORLD.calcKm(lat, lng, lastFetchLat, lastFetchLng);
    if (movedKm < 0.04 && currentPhotoUrl) {
      if (callback) callback(currentPhotoUrl);
      return;
    }

    loading = true;
    lastFetchLat = lat;
    lastFetchLng = lng;

    var d = 0.004; // радиус ~400м
    var proto = 'https:' + '//';
    var host = ['api', '.openstreetcam', '.org/2.0/photo/'].join('');
    var url = proto + host + '?bbTopLeft=' + (lat + d) + ',' + (lng - d) +
              '&bbBottomRight=' + (lat - d) + ',' + (lng + d) + '&ipp=10';

    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (res) {
        loading = false;
        if (res && res.result && res.result.data && res.result.data.length > 0) {
          var list = res.result.data;
          // Выбираем фото, которое ближе всего по направлению движения (heading)
          var best = list[0];
          var bestDiff = 999;
          for (var i = 0; i < list.length; i++) {
            var h = parseFloat(list[i].heading || 0);
            var diff = Math.abs(((h - heading + 540) % 360) - 180);
            if (diff < bestDiff) {
              bestDiff = diff;
              best = list[i];
            }
          }
          var imgPath = best.fileurlProc || best.fileurlLTh || best.fileurl;
          if (imgPath) {
            currentPhotoUrl = imgPath.startsWith('http') ? imgPath : (proto + imgPath.replace(/^\/+/, ''));
            if (callback) callback(currentPhotoUrl);
          }
        }
      })
      .catch(function () {
        loading = false;
      });
  }

  function isActive() { return active; }
  function setActive(v) { active = v; lastFetchLat = 0; }

  return {
    isActive: isActive,
    setActive: setActive,
    updatePanoramaFrame: updatePanoramaFrame
  };
})();
