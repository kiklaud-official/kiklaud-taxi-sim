window.KIKLAUD_VEH_WORLD = (function () {
  var parkedCarMesh = null;
  var parkedPos = null;
  var audioCtx = null;

  function playHorn() {
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      var osc1 = audioCtx.createOscillator();
      var osc2 = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.value = 340;
      osc2.frequency.value = 425;
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.35);
      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(audioCtx.destination);
      osc1.start();
      osc2.start();
      osc1.stop(audioCtx.currentTime + 0.35);
      osc2.stop(audioCtx.currentTime + 0.35);
    } catch (e) {}
  }

  function spawnParkedCar(scene, x, z, yaw, carId) {
    if (!scene || !window.THREE) return;
    removeParkedCar(scene);

    var colorMap = {
      vesta: 0xe2e8f0,
      gazelle: 0x38bdf8,
      kia_k5: 0xfacc15,
      kamaz: 0xef4444
    };
    var col = colorMap[carId] || 0xe2e8f0;
    var isTruck = (carId === 'kamaz' || carId === 'gazelle');

    var g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = yaw;

    var body = new THREE.Mesh(
      new THREE.BoxGeometry(isTruck ? 2.4 : 2.05, isTruck ? 1.6 : 0.85, isTruck ? 6.2 : 4.5),
      new THREE.MeshLambertMaterial({ color: col })
    );
    body.position.y = isTruck ? 1.1 : 0.65;
    g.add(body);

    var cabin = new THREE.Mesh(
      new THREE.BoxGeometry(isTruck ? 2.2 : 1.75, 0.72, isTruck ? 2.1 : 2.3),
      new THREE.MeshLambertMaterial({ color: 0x0f172a })
    );
    cabin.position.set(0, isTruck ? 2.1 : 1.35, isTruck ? -1.6 : -0.2);
    g.add(cabin);

    scene.add(g);
    parkedCarMesh = g;
    parkedPos = { x: x, z: z };
  }

  function removeParkedCar(scene) {
    if (parkedCarMesh && scene) {
      scene.remove(parkedCarMesh);
    }
    parkedCarMesh = null;
    parkedPos = null;
  }

  function isNearParkedCar(px, pz) {
    if (!parkedPos) return true;
    var dx = px - parkedPos.x;
    var dz = pz - parkedPos.z;
    return Math.sqrt(dx * dx + dz * dz) < 7.5;
  }

  return {
    playHorn: playHorn,
    spawnParkedCar: spawnParkedCar,
    removeParkedCar: removeParkedCar,
    isNearParkedCar: isNearParkedCar
  };
})();

