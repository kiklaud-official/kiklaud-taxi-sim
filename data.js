window.KIKLAUD_DATA = {
  // 5 городов / крупных районов в атмосфере Москвы
  districts: [
    {
      id: 'center',
      name: 'Киклауд-Сити (Деловой центр)',
      x: 0, z: 0, radius: 110,
      skyColor: 0x7da2c4,
      desc: 'Небоскрёбы, офисы корпораций, главный автосалон и мэрия.'
    },
    {
      id: 'tushino',
      name: 'Северное Тушино (Жилой массив)',
      x: -180, z: -150, radius: 100,
      skyColor: 0x84a5c2,
      desc: 'Панельные кварталы, дворы, стартовые квартиры и таксопарк.'
    },
    {
      id: 'elektro',
      name: 'Ново-Стальск (Промзона и Депо)',
      x: 180, z: -140, radius: 100,
      skyColor: 0x7b98b2,
      desc: 'Автобусное депо, логистические склады и промзона.'
    },
    {
      id: 'shakhovo',
      name: 'Загородный Посад (Пригород)',
      x: -170, z: 170, radius: 100,
      skyColor: 0x8cb3d1,
      desc: 'Коттеджи, загородные трассы и фермерские рынки.'
    },
    {
      id: 'aero',
      name: 'Аэропорт «Внуково-Киклауд»',
      x: 180, z: 170, radius: 110,
      skyColor: 0x769ec2,
      desc: 'Терминал вылета, взлётная полоса, VIP-трансферы и авиарейсы.'
    }
  ],

  // Ключевые точки взаимодействия на карте
  poi: [
    { id: 'job_taxi', type: 'job', jobId: 'taxi', name: 'Таксопарк «Столичный»', district: 'Северное Тушино', x: -155, z: -125, color: 0xfacc15 },
    { id: 'job_bus', type: 'job', jobId: 'bus', name: 'Автобусное депо №1', district: 'Ново-Стальск', x: 155, z: -115, color: 0x38bdf8 },
    { id: 'job_aero', type: 'job', jobId: 'pilot', name: 'Терминал Аэропорта', district: 'Аэропорт', x: 160, z: 145, color: 0xa855f7 },
    { id: 'job_courier', type: 'job', jobId: 'courier', name: 'Логистический хаб (Курьер)', district: 'Киклауд-Сити', x: -25, z: 22, color: 0x4ade80 },
    { id: 'autosalon', type: 'shop_car', name: 'Автосалон «Киклауд Моторс»', district: 'Киклауд-Сити', x: 32, z: -24, color: 0xf43f5e },
    { id: 'realty_office', type: 'shop_realty', name: 'Агентство недвижимости и офисов', district: 'Киклауд-Сити', x: -34, z: -26, color: 0xf97316 }
  ],

  // Профессии
  jobs: {
    courier: {
      id: 'courier', title: 'Экспресс-курьер', basePay: 1400, xp: 25,
      desc: 'Доставка посылок между районами пешком или на своём авто.'
    },
    taxi: {
      id: 'taxi', title: 'Водитель такси', basePay: 2600, xp: 40,
      desc: 'Перевозка пассажиров из жилых кварталов в Сити и Аэропорт.'
    },
    bus: {
      id: 'bus', title: 'Водитель автобуса', basePay: 3800, xp: 55,
      desc: 'Междугородние рейсы по остановкам между 5 городами.'
    },
    pilot: {
      id: 'pilot', title: 'Диспетчер / VIP-трансфер Аэропорта', basePay: 5500, xp: 75,
      desc: 'Встреча VIP-гостей у терминала и скоростная доставка в центр.'
    }
  },

  // Автосалон
  cars: [
    { id: 'lada_vesta', name: 'Vesta Столичная', price: 12000, maxSpeed: 38, accel: 22, color: 0xe2e8f0, type: 'sedan' },
    { id: 'kia_k5', name: 'K5 Комфорт Такси', price: 28000, maxSpeed: 48, accel: 28, color: 0xfacc15, type: 'sedan' },
    { id: 'liaz_bus', name: 'ЛиАЗ Городской Экспресс', price: 45000, maxSpeed: 34, accel: 16, color: 0x0284c7, type: 'bus' },
    { id: 'bmw_m5', name: 'M5 Киклауд Спорт', price: 95000, maxSpeed: 64, accel: 42, color: 0x1e293b, type: 'sport' },
    { id: 'g_class', name: 'G-63 Охрана Сити', price: 160000, maxSpeed: 58, accel: 36, color: 0x090d16, type: 'suv' }
  ],

  // Квартиры и офисы (приносят пассивный доход каждый игровой цикл)
  realty: [
    { id: 'apt_tushino', name: 'Студия в Северном Тушино', category: 'Квартира', price: 25000, income: 400, x: -195, z: -165 },
    { id: 'apt_city', name: 'Апартаменты в Киклауд-Сити', category: 'Квартира', price: 85000, income: 1500, x: 18, z: 32 },
    { id: 'office_small', name: 'Офис стартапа (35 этаж)', category: 'Офис', price: 140000, income: 2800, x: -16, z: -38 },
    { id: 'office_corp', name: 'Штаб-квартира корпорации', category: 'Офис', price: 350000, income: 7500, x: 24, z: -42 }
  ],

  // Ежедневные задания и Battle Pass
  quests: [
    { id: 'q1', title: 'Первый заработок: выполните 1 заказ на любой работе', rewardMoney: 3000, rewardXp: 50, target: 1 },
    { id: 'q2', title: 'Автомобилист: купите первую машину в автосалоне', rewardMoney: 5000, rewardXp: 80, target: 1 },
    { id: 'q3', title: 'Недвижимость: приобретите квартиру или офис', rewardMoney: 10000, rewardXp: 120, target: 1 }
  ],

  battlePass: [
    { lvl: 1, title: 'Стартовый капитал', reward: '5 000 ₽', money: 5000 },
    { lvl: 2, title: 'Пропуск в Таксопарк', reward: '8 000 ₽', money: 8000 },
    { lvl: 3, title: 'Бонус жителя Сити', reward: '15 000 ₽', money: 15000 },
    { lvl: 4, title: 'Сертификат на тюнинг', reward: '25 000 ₽', money: 25000 },
    { lvl: 5, title: 'Легенда Kiklaud RP', reward: '50 000 ₽', money: 50000 }
  ]
};
