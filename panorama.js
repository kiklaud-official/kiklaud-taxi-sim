window.KIKLAUD_PANO = (function () {
  var currentPhotoUrl = null;
  var lastFetchLat = 0;
  var lastFetchLng = 0;
  var loading = false;

  function fetchRoadPhoto(lat, lng, heading, radiusDeg, callback) {
    var proto = 'https:' + '//';
    var host = ['api', '.openstreetcam', '.org/2.0/photo/'].join('');
    var url = proto + host + '?bbTopLeft=' + (lat + radiusDeg) + ',' + (lng - radiusDeg) +
              '&bbBottomRight=' + (lat - radiusDeg) + ',' + (lng + radiusDeg) + '&ipp=15';

    fetch(url)
      .then(function (r) { return r.json(); })
      .then(function (res) {
        if (res && res.result && res.result.data && res.result.data.length > 0) {
          var list = res.result.data;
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
            loading = false;
            if (callback) callback(currentPhotoUrl);
            return;
          }
        }
        // Если вплотную кадров нет — расширяем поиск до 2.5 км
        if (radiusDeg < 0.025) {
          fetchRoadPhoto(lat, lng, heading, 0.025, callback);
        } else {
          loading = false;
        }
      })
      .catch(function () {
        loading = false;
      });
  }

  function updatePanoramaFrame(lat, lng, heading, force, callback) {
    if (loading) return;
    var movedKm = window.KIKLAUD_WORLD ? window.KIKLAUD_WORLD.calcKm(lat, lng, lastFetchLat, lastFetchLng) : 1;
    if (!force && movedKm < 0.03 && currentPhotoUrl) {
      if (callback) callback(currentPhotoUrl);
      return;
    }

    loading = true;
    lastFetchLat = lat;
    lastFetchLng = lng;
    fetchRoadPhoto(lat, lng, heading, 0.005, callback);
  }

  function resetCache() {
    lastFetchLat = 0;
    lastFetchLng = 0;
    currentPhotoUrl = null;
  }

  return {
    updatePanoramaFrame: updatePanoramaFrame,
    resetCache: resetCache
  };
})();
