window.KIKLAUD_PROPERTY = (function () {
  var ESTATES = [
    { id: 'room_south', name: 'Студия в Южном районе', price: 35000, income: 450, x: 0, z: 280 },
    { id: 'apt_center', name: 'Евродвушка в ЖК «Столичный»', price: 75000, income: 1100, x: 320, z: -580 },
    { id: 'penthouse', name: 'Пентхаус в Деловом Сити', price: 180000, income: 2800, x: 280, z: -240 }
  ];

  function renderRealtyModal(state, onBuyOrEnter) {
    if (!Array.isArray(state.ownedEstates)) state.ownedEstates = [];
    var html = '<p style="font-size:12px; color:#cbd5e1; margin-bottom:6px;">Личная недвижимость даёт пассивный доход каждые 60 сек и позволяет бесплатно восстанавливать силы дома.</p>';

    html += ESTATES.map(function (est) {
      var owned = state.ownedEstates.includes(est.id);
      return '<div class="card"><div><h4>🏠 ' + est.name + '</h4>' +
        '<p>' + (owned ? '✅ В собственности • Доход: +' + est.income + ' ₽/мин' : 'Цена: ' + est.price.toLocaleString() + ' ₽ • Доход: +' + est.income + ' ₽/мин') + '</p></div>' +
        '<button class="act-btn ' + (owned ? 'green' : 'gold') + '" onclick="handleEstateAction(\'' + est.id + '\')">' +
        (owned ? 'Войти домой' : 'Купить') + '</button></div>';
    }).join('');

    return html;
  }

  function getEstates() {
    return ESTATES;
  }

  function calcPassiveIncome(state) {
    if (!Array.isArray(state.ownedEstates)) return 0;
    var sum = 0;
    for (var i = 0; i < ESTATES.length; i++) {
      if (state.ownedEstates.includes(ESTATES[i].id)) sum += ESTATES[i].income;
    }
    return sum;
  }

  return {
    renderRealtyModal: renderRealtyModal,
    getEstates: getEstates,
    calcPassiveIncome: calcPassiveIncome
  };
})();
