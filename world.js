let isPlaying = false;
let money = 15000;
let todayEarnings = 0;
let todayTips = 0;
let coins = 100;
let playerXP = 0;
let bpPremium = false;
let bpClaimedFree = [];
let bpClaimedPrem = [];
let bpActiveSubTab = 'main'; // 'main' | 'rewards' | 'quests' | 'shop'

// Профессии и прогресс заданий
let currentJobId = 'taxi'; // 'taxi' | 'logistics' | 'cash' | 'medic' | 'builder'
let questProgress = { trips: 0, distanceKm: 0, interiorsVisited: 0, earnedMoney: 0 };
let claimedQuests = [];

// Настройки Киклауд Про (по референсам: стиль курсора, автоприём, цель, автоналог)
let cursorStyle = 'arrow'; // 'arrow' | 'car' | 'sport'
let autoAcceptOrders = false;
let autoTaxEnabled = true;
let dailyGoalDone = false;
let collectedGiftIds = [];

// Эксклюзивы за монеты KC + сдача имущества/авто в аренду + веб-интеграция
let kcShopOwned = [];
let rentedCarId = null;
let rentTimerSec = 0;
let leasedOutEstateIds = [];
let leasedOutCarIds = [];
let boughtUsedCarIds = [];
let marketSiteUrl = 'https://kiklaud-market.ru';

let bankDebt = 0;
let fuel = 100.0;
let driverName = 'Гражданин #01';
let driverRating = 5.0;
let completedTrips = 0;
let driverReviews = [
    { author: 'Анна', stars: 5, text: 'Доехали аккуратно по Ильинскому шоссе, всё супер!', tag: 'Аккуратность' },
    { author: 'Дмитрий', stars: 5, text: 'Отлично знает все улицы и ЖК Южный.', tag: 'Знание города' },
    { author: 'Елена', stars: 5, text: 'Вежливый водитель, спасибо за поездку!', tag: 'Вежливость' }
];

let isOnDuty = false;
let ownedEstateIds = [];
let pendingPassiveIncome = 0;

let gameMode = 'career';
let activeOrder = null;
let incomingOffer = null;
let incomingOfferTimer = 0;
let savedWaypoint = null;
let missionStage = 'none';
let tripFines = 0;
let lastFineTime = 0;
let trafficCount = 95;
let showFps = false;
let currentGfxPreset = 'high';
let currentSteerType = 'buttons';

const JOBS_DB = [
    { id: 'taxi',      name: 'Водитель такси «Киклауд Про»', payInfo: 'От 300 ₽ до 4 500 ₽ за заказ', desc: 'Перевозка пассажиров по 3 городам и пригороду на личном или арендованном авто.' },
    { id: 'logistics', name: 'Логист / Доставка грузов',    payInfo: '2 800 ₽ – 6 500 ₽ за рейс',    desc: 'Междугородние перевозки посылок и грузов между складами и магазинами ВкусВилл.' },
    { id: 'cash',      name: 'Инкассатор «СберБанка»',        payInfo: '4 200 ₽ – 8 000 ₽ за маршрут', desc: 'Перевозка инкассаторских сумок между отделениями СберБанка и банкоматами.' },
    { id: 'medic',     name: 'Водитель Скорой помощи',       payInfo: '3 500 ₽ – 7 200 ₽ за вызов',   desc: 'Экстренная доставка пациентов в Центральную Больницу и поликлиники.' },
    { id: 'builder',   name: 'Строитель на стройплощадке',   payInfo: '1 800 ₽ за смену пешком',      desc: 'Работа пешком на строительных объектах: переноска материалов без автомобиля.' }
];

const CARS_DB = [
    { id: 'vaz2107',  name: 'ВАЗ-2107 Классика (1998)', tariff: 'Эконом-',  price: 0,        rentPerMin: 0,    maxSpd: 29, accel: 13, fuelRate: 1.55, color: 0xb45309, bodyType: 'sedan',    grill: 'lada',     owned: true },
    { id: 'granta',   name: 'Lada Granta FL',           tariff: 'Эконом',   price: 980000,   rentPerMin: 350,  maxSpd: 40, accel: 24, fuelRate: 1.00, color: 0xfacc15, bodyType: 'sedan',    grill: 'lada',     owned: false },
    { id: 'rio',      name: 'Kia Rio X-Line',           tariff: 'Эконом',   price: 1650000,  rentPerMin: 520,  maxSpd: 43, accel: 26, fuelRate: 0.95, color: 0xf8fafc, bodyType: 'sedan',    grill: 'kia',      owned: false },
    { id: 'solaris',  name: 'Hyundai Solaris II',       tariff: 'Эконом',   price: 1790000,  rentPerMin: 560,  maxSpd: 44, accel: 27, fuelRate: 0.95, color: 0xfacc15, bodyType: 'sedan',    grill: 'hyundai',  owned: false },
    { id: 'octavia',  name: 'Skoda Octavia A8',         tariff: 'Комфорт',  price: 2850000,  rentPerMin: 890,  maxSpd: 50, accel: 31, fuelRate: 0.90, color: 0xf8fafc, bodyType: 'liftback', grill: 'skoda',    owned: false },
    { id: 'camry',    name: 'Toyota Camry XV70 3.5',    tariff: 'Комфорт+', price: 4400000,  rentPerMin: 1350, maxSpd: 56, accel: 35, fuelRate: 1.15, color: 0x0f172a, bodyType: 'sedan',    grill: 'toyota',   owned: false },
    { id: 'bmw5',     name: 'BMW M5 F90 Competition',   tariff: 'Бизнес',   price: 11500000, rentPerMin: 2800, maxSpd: 64, accel: 42, fuelRate: 1.35, color: 0x1d4ed8, bodyType: 'sport',    grill: 'bmw',      owned: false },
    { id: 'eclass',   name: 'Mercedes-AMG E63 S',       tariff: 'Бизнес',   price: 13200000, rentPerMin: 3100, maxSpd: 65, accel: 43, fuelRate: 1.35, color: 0x090d16, bodyType: 'sport',    grill: 'mercedes', owned: false },
    { id: 'taycan',   name: 'Porsche Taycan Turbo S',   tariff: 'Премиум',  price: 18500000, rentPerMin: 4200, maxSpd: 69, accel: 49, fuelRate: 0.70, color: 0xe2e8f0, bodyType: 'coupe',    grill: 'porsche',  owned: false },
    { id: 'maybach',  name: 'Mercedes-Maybach S580',    tariff: 'Премиум',  price: 24000000, rentPerMin: 5200, maxSpd: 67, accel: 44, fuelRate: 1.40, color: 0x05070c, bodyType: 'sedan',    grill: 'mercedes', owned: false },
    { id: 'g63',      name: 'Mercedes-AMG G63',        tariff: 'Премиум',  price: 27500000, rentPerMin: 5800, maxSpd: 65, accel: 45, fuelRate: 1.50, color: 0x111827, bodyType: 'suv',      grill: 'mercedes', owned: false },
    { id: 'jesko',    name: 'Koenigsegg Jesko [KC]',    tariff: 'Премиум',  price: 0,        rentPerMin: 0,    maxSpd: 78, accel: 56, fuelRate: 1.10, color: 0xfacc15, bodyType: 'coupe',    grill: 'porsche',  owned: false, kcOnly: true }
];
let activeCarId = 'vaz2107';

const USED_CARS_MARKET_DB = [
    { id: 'used_granta',  carId: 'granta',  title: 'Lada Granta FL (2021 · Пробег 78 000 км)',   price: 640000,  seller: 'Игорь_77',   note: 'После такси, обслужена, на ходу' },
    { id: 'used_rio',     carId: 'rio',     title: 'Kia Rio X-Line (2020 · Пробег 94 000 км)',   price: 1120000, seller: 'Макс_Drive', note: 'Один владелец, чистый салон' },
    { id: 'used_octavia', carId: 'octavia', title: 'Skoda Octavia A8 (2021 · Пробег 62 000 км)', price: 2150000, seller: 'Алексей_RP', note: 'Отлично подходит под Комфорт' },
    { id: 'used_camry',   carId: 'camry',   title: 'Toyota Camry XV70 (2019 · Пробег 115 000 км)',price: 3190000, seller: 'Артём_VIP',  note: 'Кожаный салон, без ДТП' }
];

const KC_SHOP_DB = [
    { id: 'gold_wrap', name: 'Эксклюзивный золотой винил',  cost: 180, desc: 'Зеркальный золотой хром-покрас для любого вашего авто' },
    { id: 'vip_tax',   name: 'VIP-Лицензия перевозчика',    cost: 300, desc: '+25% к оплате всех заказов и рейсов на любой работе' },
    { id: 'eco_chip',  name: 'Эко-чип нулевого расхода',    cost: 420, desc: 'Снижает расход топлива на 65% на всех автомобилях' },
    { id: 'jesko',     name: 'Гиперкар Koenigsegg Jesko',   cost: 750, desc: 'Эксклюзивный гиперкар (280 км/ч), недоступный за рубли' }
];

const BP_QUESTS_DB = [
    { id: 'q_trips_3',   title: 'Рабочая смена',        desc: 'Выполните 3 заказа или рабочих рейса',      key: 'trips',            target: 3,     xp: 180, coins: 35 },
    { id: 'q_dist_10',   title: 'Междугородний пробег', desc: 'Проедьте 10 км по дорогам и шоссе',         key: 'distanceKm',       target: 10,    xp: 220, coins: 45 },
    { id: 'q_int_2',     title: 'Пешая прогулка',       desc: 'Выйдите из авто и зайдите в 2 здания',      key: 'interiorsVisited', target: 2,     xp: 150, coins: 30 },
    { id: 'q_earn_15k',  title: 'Первый капитал',       desc: 'Заработайте 15 000 ₽ на любой работе',      key: 'earnedMoney',      target: 15000, xp: 260, coins: 60 }
];

const ESTATE_DB = [
    { id: 'house_south',  type: 'Квартира', name: 'ЖК Южный · 1-комн. кв. (Южный б-р)',  price: 3800000,  income: 1200,  gx: -2,  gz: 8,   desc: 'Уютная квартира в ЖК Южный рядом с ВкусВилл и СберБанком' },
    { id: 'biz_coffee',   type: 'Бизнес',   name: 'Супермаркет «ВкусВилл» (1 этаж)',     price: 6500000,  income: 2600,  gx: -4,  gz: -2,  desc: 'Магазин здорового питания на ул. Королёва' },
    { id: 'house_villa',  type: 'Дом',      name: 'Коттедж №7 · Oakwood Villas',        price: 9200000,  income: 3800,  gx: -11, gz: 8,   desc: 'Частный дом с зелёным газоном и забором в тихом секторе' },
    { id: 'house_park',   type: 'Квартира', name: '3-комн. кв. · Emerald Park',         price: 12500000, income: 5200,  gx: -3,  gz: -9,  desc: 'Просторная квартира с видом на хвойный парк' },
    { id: 'biz_wash',     type: 'Бизнес',   name: 'Автомойка «Crystal Wash»',           price: 16000000, income: 7500,  gx: 5,   gz: 5,   desc: 'Круглосуточная автомойка на Заводской улице' },
    { id: 'house_novo',   type: 'Дом',      name: 'Вилла №3 · Pine Creek (Novograd)',   price: 21000000, income: 10500, gx: 15,  gz: -6,  desc: 'Загородный коттедж с участком в городе Novograd' },
    { id: 'biz_market',   type: 'Бизнес',   name: 'Пиццерия и Кафе «Красногорск Меню»', price: 28000000, income: 14500, gx: 3,   gz: -4,  desc: 'Популярный ресторан у Ильинского шоссе' },
    { id: 'house_sev',    type: 'Квартира', name: 'Апартаменты · Severny Grad',         price: 34000000, income: 18500, gx: -12, gz: -26, desc: 'Панорамная квартира в северном городе Severny Grad' },
    { id: 'biz_taxipark', type: 'Бизнес',   name: 'Таксопарк · Novograd Fleet',         price: 48000000, income: 28000, gx: 13,  gz: 4,   desc: 'Крупный таксопарк во втором городе за рекой' }
];

const BATTLEPASS_DB = [
    { lvl: 1,  freeType: 'money', freeVal: 12000,     freeLabel: '12 000 ₽',         premType: 'coins', premVal: 80,        premLabel: '80 KC' },
    { lvl: 2,  freeType: 'coins', freeVal: 50,        freeLabel: '50 KC',            premType: 'money', premVal: 45000,     premLabel: '45 000 ₽' },
    { lvl: 3,  freeType: 'money', freeVal: 25000,     freeLabel: '25 000 ₽',         premType: 'tune',  premVal: 'tint',    premLabel: 'Тонировка 95%' },
    { lvl: 4,  freeType: 'coins', freeVal: 70,        freeLabel: '70 KC',            premType: 'money', premVal: 80000,     premLabel: '80 000 ₽' },
    { lvl: 5,  freeType: 'money', freeVal: 40000,     freeLabel: '40 000 ₽',         premType: 'tune',  premVal: 'neon',    premLabel: 'Неон днища' },
    { lvl: 6,  freeType: 'coins', freeVal: 90,        freeLabel: '90 KC',            premType: 'money', premVal: 120000,    premLabel: '120 000 ₽' },
    { lvl: 7,  freeType: 'money', freeVal: 65000,     freeLabel: '65 000 ₽',         premType: 'tune',  premVal: 'spoiler', premLabel: 'Карбон-спойлер' },
    { lvl: 8,  freeType: 'coins', freeVal: 120,       freeLabel: '120 KC',           premType: 'money', premVal: 180000,    premLabel: '180 000 ₽' },
    { lvl: 9,  freeType: 'money', freeVal: 95000,     freeLabel: '95 000 ₽',         premType: 'coins', premVal: 220,       premLabel: '220 KC' },
    { lvl: 10, freeType: 'car',   freeVal: 'granta',  freeLabel: 'Lada Granta FL',   premType: 'car',   premVal: 'octavia', premLabel: 'Skoda Octavia A8' },
    { lvl: 11, freeType: 'coins', freeVal: 150,       freeLabel: '150 KC',           premType: 'money', premVal: 250000,    premLabel: '250 000 ₽' },
    { lvl: 12, freeType: 'money', freeVal: 150000,    freeLabel: '150 000 ₽',        premType: 'coins', premVal: 300,       premLabel: '300 KC' },
    { lvl: 13, freeType: 'coins', freeVal: 200,       freeLabel: '200 KC',           premType: 'money', premVal: 350000,    premLabel: '350 000 ₽' },
    { lvl: 14, freeType: 'money', freeVal: 250000,    freeLabel: '250 000 ₽',        premType: 'coins', premVal: 450,       premLabel: '450 KC' },
    { lvl: 15, freeType: 'car',   freeVal: 'rio',     freeLabel: 'Kia Rio X-Line',   premType: 'car',   premVal: 'camry',   premLabel: 'Toyota Camry XV70' }
];

function getPlayerLevelInfo() {
    const xpPerLvl = 250;
    const lvl = Math.min(15, Math.floor(playerXP / xpPerLvl) + 1);
    const curLvlXp = playerXP % xpPerLvl;
    const pct = lvl >= 15 ? 100 : Math.round((curLvlXp / xpPerLvl) * 100);
    return { lvl, curLvlXp, xpPerLvl, pct };
}

let carTuningMap = {};
function getCarTuning(carId) {
    if (!carTuningMap[carId]) {
        carTuningMap[carId] = { engineStage: 0, sportSusp: false, spoiler: false, tint: false, neon: false };
    }
    return carTuningMap[carId];
}

const SAVE_KEY = 'kiklaud_rp_v25';

function saveGameProgress() {
    try {
        const ownedIds = CARS_DB.filter(c => c.owned).map(c => c.id);
        const carColors = {};
        CARS_DB.forEach(c => { carColors[c.id] = c.color; });
        const data = {
            driverName, money, todayEarnings, todayTips, coins, playerXP, bpPremium,
            bpClaimedFree: bpClaimedFree.map(Number),
            bpClaimedPrem: bpClaimedPrem.map(Number),
            currentJobId, questProgress, claimedQuests,
            cursorStyle, autoAcceptOrders, autoTaxEnabled, dailyGoalDone, collectedGiftIds,
            kcShopOwned, rentedCarId, leasedOutEstateIds, leasedOutCarIds, boughtUsedCarIds, marketSiteUrl,
            ownedEstateIds, pendingPassiveIncome,
            bankDebt, fuel: Math.round(fuel * 10) / 10,
            driverRating, completedTrips, driverReviews: driverReviews.slice(0, 20),
            activeCarId, ownedIds, carColors, carTuningMap,
            trafficCount, showFps, currentGfxPreset, currentSteerType
        };
        localStorage.setItem(SAVE_KEY, JSON.stringify(data));
    } catch (e) {}
}

function loadGameProgress() {
    try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (!raw) return;
        const data = JSON.parse(raw);
        if (typeof data.driverName === 'string' && data.driverName.trim()) driverName = data.driverName.trim();
        if (typeof data.money === 'number') money = data.money;
        if (typeof data.todayEarnings === 'number') todayEarnings = data.todayEarnings;
        if (typeof data.todayTips === 'number') todayTips = data.todayTips;
        if (typeof data.coins === 'number') coins = data.coins;
        if (typeof data.playerXP === 'number') playerXP = data.playerXP;
        if (typeof data.bpPremium === 'boolean') bpPremium = data.bpPremium;
        if (Array.isArray(data.bpClaimedFree)) bpClaimedFree = data.bpClaimedFree.map(Number);
        if (Array.isArray(data.bpClaimedPrem)) bpClaimedPrem = data.bpClaimedPrem.map(Number);
        if (typeof data.currentJobId === 'string') currentJobId = data.currentJobId;
        if (data.questProgress && typeof data.questProgress === 'object') questProgress = Object.assign(questProgress, data.questProgress);
        if (Array.isArray(data.claimedQuests)) claimedQuests = data.claimedQuests;
        if (typeof data.cursorStyle === 'string') cursorStyle = data.cursorStyle;
        if (typeof data.autoAcceptOrders === 'boolean') autoAcceptOrders = data.autoAcceptOrders;
        if (typeof data.autoTaxEnabled === 'boolean') autoTaxEnabled = data.autoTaxEnabled;
        if (typeof data.dailyGoalDone === 'boolean') dailyGoalDone = data.dailyGoalDone;
        if (Array.isArray(data.collectedGiftIds)) collectedGiftIds = data.collectedGiftIds;
        if (Array.isArray(data.kcShopOwned)) kcShopOwned = data.kcShopOwned;
        if (typeof data.rentedCarId === 'string') rentedCarId = data.rentedCarId;
        if (Array.isArray(data.leasedOutEstateIds)) leasedOutEstateIds = data.leasedOutEstateIds;
        if (Array.isArray(data.leasedOutCarIds)) leasedOutCarIds = data.leasedOutCarIds;
        if (Array.isArray(data.boughtUsedCarIds)) boughtUsedCarIds = data.boughtUsedCarIds;
        if (typeof data.marketSiteUrl === 'string') marketSiteUrl = data.marketSiteUrl;
        if (Array.isArray(data.ownedEstateIds)) ownedEstateIds = data.ownedEstateIds;
        if (typeof data.pendingPassiveIncome === 'number') pendingPassiveIncome = data.pendingPassiveIncome;
        if (typeof data.bankDebt === 'number') bankDebt = Math.max(0, data.bankDebt);
        if (typeof data.fuel === 'number') fuel = Math.max(5, Math.min(100, data.fuel));
        if (typeof data.driverRating === 'number') driverRating = data.driverRating;
        if (typeof data.completedTrips === 'number') completedTrips = data.completedTrips;
        if (Array.isArray(data.driverReviews) && data.driverReviews.length > 0) driverReviews = data.driverReviews.slice(0, 20);
        if (data.carTuningMap && typeof data.carTuningMap === 'object') carTuningMap = data.carTuningMap;
        if (Array.isArray(data.ownedIds)) {
            CARS_DB.forEach(c => { c.owned = data.ownedIds.includes(c.id) || c.id === 'vaz2107'; });
        }
        if (data.carColors) {
            CARS_DB.forEach(c => { if (typeof data.carColors[c.id] === 'number') c.color = data.carColors[c.id]; });
        }
        if (typeof data.activeCarId === 'string' && CARS_DB.some(c => c.id === data.activeCarId && (c.owned || c.id === rentedCarId))) {
            activeCarId = data.activeCarId;
        }
        if (typeof data.trafficCount === 'number') trafficCount = data.trafficCount;
        if (typeof data.showFps === 'boolean') showFps = data.showFps;
        if (typeof data.currentGfxPreset === 'string') currentGfxPreset = data.currentGfxPreset;
        if (typeof data.currentSteerType === 'string') currentSteerType = data.currentSteerType;
    } catch (e) {}
}
loadGameProgress();

window.updateDriverName = function(val) {
    const clean = (val || '').trim();
    driverName = clean ? clean : 'Гражданин #01';
    if (window.updateShowcaseUI) window.updateShowcaseUI();
    saveGameProgress();
};

window.toggleFpsCounter = function(enabled) {
    showFps = !!enabled;
    const box = document.getElementById('fps-stat-box');
    const sel = document.getElementById('fps-toggle-select');
    if (box) box.style.display = showFps ? 'flex' : 'none';
    if (sel) sel.value = showFps ? '1' : '0';
    saveGameProgress();
};

window.resetAccountSave = function() {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
};

let audioCtx = null, engineOsc = null, engineGain = null, soundEnabled = true;

function initAudio() {
    if (audioCtx) return;
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        engineOsc = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        engineGain = audioCtx.createGain();
        engineOsc.type = 'sawtooth';
        engineOsc.frequency.value = 46;
        filter.type = 'lowpass';
        filter.frequency.value = 155;
        engineGain.gain.value = 0.0;
        engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(audioCtx.destination);
        engineOsc.start();
    } catch (e) {}
}

window.enterGame = function(mode) {
    initAudio();
    try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen) {
            document.documentElement.requestFullscreen().catch(() => {});
        }
    } catch (e) {}
    isPlaying = true;
    document.getElementById('title-overlay').classList.add('hidden');
    document.getElementById('hud-layer').classList.add('active');
    if (window.setGameMode) window.setGameMode(mode, true);
};

window.returnToTitle = function() {
    saveGameProgress();
    isPlaying = false;
    if (window.closeGameModal) window.closeGameModal();
    document.getElementById('hud-layer').classList.remove('active');
    document.getElementById('title-overlay').classList.remove('hidden');
    if (window.updateShowcaseUI) window.updateShowcaseUI();
};

window.openSettingsFromTitle = function(tab) {
    if (window.openGameModal) window.openGameModal(tab);
};

window.playHorn = function() {
    initAudio();
    if (!audioCtx || !soundEnabled) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    [330, 415].forEach(freq => {
        const osc = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.12, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(g); g.connect(audioCtx.destination);
        osc.start(now); osc.stop(now + 0.36);
    });
};

function playRelayClick() {
    if (!audioCtx || !soundEnabled) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(950, now);
    g.gain.setValueAtTime(0.025, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(now); osc.stop(now + 0.03);
}

function playCashSound() {
    if (!audioCtx || !soundEnabled) return;
    const now = audioCtx.currentTime;
    [523, 659, 784].forEach((f, idx) => {
        const o = audioCtx.createOscillator();
        const g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, now + idx * 0.08);
        g.gain.setValueAtTime(0.12, now + idx * 0.08);
        g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
        o.connect(g); g.connect(audioCtx.destination);
        o.start(now + idx * 0.08); o.stop(now + idx * 0.08 + 0.26);
    });
}

function showToast(text, isGood = false) {
    const el = document.getElementById('toast-alert');
    el.textContent = text;
    el.style.background = isGood ? 'rgba(22, 163, 74, 0.92)' : 'rgba(220, 38, 38, 0.92)';
    el.style.display = 'block';
    clearTimeout(el._timer);
    el._timer = setTimeout(() => { el.style.display = 'none'; }, 2800);
}
// --- END WORLD PART 1 ---
function buildCityEnvironment(scene, renderer) {
    const BLOCK_SIZE = 68;
    const GRID_RADIUS = 50; // 101 x 101 квартал (~6.9 x 6.9 км), застройка до самых границ!
    const CELLS = GRID_RADIUS * 2 + 1;
    const CITY_SPAN = BLOCK_SIZE * CELLS;
    const HALF_CITY = CITY_SPAN / 2;

    const c = document.createElement('canvas');
    c.width = 1024; c.height = 1024;
    const ctx = c.getContext('2d');

    const rc = document.createElement('canvas');
    rc.width = 1024; rc.height = 1024;
    const rctx = rc.getContext('2d');

    ctx.fillStyle = '#181e29';
    ctx.fillRect(0, 0, 1024, 1024);
    rctx.fillStyle = '#888888';
    rctx.fillRect(0, 0, 1024, 1024);

    for (let i = 0; i < 42000; i++) {
        const gx = Math.random() * 1024;
        const gy = Math.random() * 1024;
        const shade = 20 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgb(${shade},${shade + 3},${shade + 7})`;
        ctx.fillRect(gx, gy, 1.2, 1.2);
    }

    const roadHalf = 148;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
    for (let s = roadHalf + 48; s < 1024 - roadHalf - 48; s += 44) {
        ctx.fillRect(s, 0, 22, 4);
        ctx.fillRect(s, 1020, 22, 4);
        ctx.fillRect(0, s, 4, 22);
        ctx.fillRect(1020, s, 4, 22);
    }

    ctx.fillRect(roadHalf + 42, 4, 4, roadHalf - 10);
    ctx.fillRect(1024 - roadHalf - 46, 4, 4, roadHalf - 10);
    ctx.fillRect(roadHalf + 42, 1024 - roadHalf + 6, 4, roadHalf - 10);
    ctx.fillRect(1024 - roadHalf - 46, 1024 - roadHalf + 6, 4, roadHalf - 10);

    for (let z = 12; z < roadHalf - 10; z += 22) {
        ctx.fillRect(roadHalf + 8, z, 30, 10);
        ctx.fillRect(1024 - roadHalf - 38, z, 30, 10);
        ctx.fillRect(roadHalf + 8, 1024 - roadHalf + z, 30, 10);
        ctx.fillRect(1024 - roadHalf - 38, 1024 - roadHalf + z, 30, 10);
        ctx.fillRect(z, roadHalf + 8, 10, 30);
        ctx.fillRect(z, 1024 - roadHalf - 38, 10, 30);
        ctx.fillRect(1024 - roadHalf + z, roadHalf + 8, 10, 30);
        ctx.fillRect(1024 - roadHalf + z, 1024 - roadHalf - 38, 10, 30);
    }

    const groundTex = new THREE.CanvasTexture(c);
    groundTex.wrapS = THREE.RepeatWrapping; groundTex.wrapT = THREE.RepeatWrapping;
    groundTex.repeat.set(CELLS, CELLS);

    const roughTex = new THREE.CanvasTexture(rc);
    roughTex.wrapS = THREE.RepeatWrapping; roughTex.wrapT = THREE.RepeatWrapping;
    roughTex.repeat.set(CELLS, CELLS);

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN, CITY_SPAN),
        new THREE.MeshStandardMaterial({ map: groundTex, roughnessMap: roughTex, roughness: 0.48, metalness: 0.36 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    function createInteriorFloorTex(c1, c2) {
        const fc = document.createElement('canvas'); fc.width = 256; fc.height = 256;
        const fctx = fc.getContext('2d');
        for (let y = 0; y < 256; y += 32) {
            for (let x = 0; x < 256; x += 32) {
                fctx.fillStyle = ((x + y) / 32) % 2 === 0 ? c1 : c2;
                fctx.fillRect(x, y, 32, 32);
            }
        }
        const t = new THREE.CanvasTexture(fc);
        t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6);
        return t;
    }

    function createInteriorWallTex(bgHex, stripeHex) {
        const wc = document.createElement('canvas'); wc.width = 256; wc.height = 256;
        const wctx = wc.getContext('2d');
        wctx.fillStyle = bgHex; wctx.fillRect(0, 0, 256, 256);
        wctx.fillStyle = stripeHex; wctx.fillRect(0, 175, 256, 81);
        wctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (let x = 16; x < 256; x += 64) wctx.fillRect(x, 24, 42, 95);
        return new THREE.CanvasTexture(wc);
    }

    const tileCanvas = document.createElement('canvas');
    tileCanvas.width = 128; tileCanvas.height = 128;
    const tctx = tileCanvas.getContext('2d');
    tctx.fillStyle = '#475569'; tctx.fillRect(0, 0, 128, 128);
    const tileSize = 16;
    for (let ty = 0; ty < 128; ty += tileSize) {
        for (let tx = 0; tx < 128; tx += tileSize) {
            const off = ((ty / tileSize) % 2) * (tileSize / 2);
            const v = 68 + ((tx + ty) % 3) * 8;
            tctx.fillStyle = `rgb(${v},${v + 8},${v + 18})`;
            tctx.fillRect((tx + off) % 128 + 1, ty + 1, tileSize - 2, tileSize - 2);
        }
    }
    const tileTex = new THREE.CanvasTexture(tileCanvas);
    tileTex.wrapS = THREE.RepeatWrapping; tileTex.wrapT = THREE.RepeatWrapping;
    tileTex.repeat.set(16, 16);
    const sidewalkPavingMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.72, metalness: 0.12 });
    const portalSteelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.22 });

    // 2 МЕЖДУГОРОДНИХ СКОРОСТНЫХ ШОССЕ (ИЛЬИНСКОЕ ШОССЕ И УЛ. КОРОЛЁВА)
    const HIGHWAY_GZ = 0;
    const HIGHWAY_Z = HIGHWAY_GZ * BLOCK_SIZE + BLOCK_SIZE / 2;
    const NORTH_HWY_GX = -10;
    const NORTH_HWY_X = NORTH_HWY_GX * BLOCK_SIZE + BLOCK_SIZE / 2;

    const hwyH = new THREE.Mesh(
        new THREE.PlaneGeometry(CITY_SPAN - 40, 22),
        new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.34, metalness: 0.42 })
    );
    hwyH.rotation.x = -Math.PI / 2; hwyH.position.set(0, 0.025, HIGHWAY_Z);
    scene.add(hwyH);

    const hwyV = new THREE.Mesh(
        new THREE.PlaneGeometry(22, CITY_SPAN - 40),
        new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.34, metalness: 0.42 })
    );
    hwyV.rotation.x = -Math.PI / 2; hwyV.position.set(NORTH_HWY_X, 0.024, 0);
    scene.add(hwyV);

    [-0.25, 0.25].forEach(off => {
        const lH = new THREE.Mesh(new THREE.PlaneGeometry(CITY_SPAN - 40, 0.18), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        lH.rotation.x = -Math.PI / 2; lH.position.set(0, 0.04, HIGHWAY_Z + off);
        const lV = new THREE.Mesh(new THREE.PlaneGeometry(0.18, CITY_SPAN - 40), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
        lV.rotation.x = -Math.PI / 2; lV.position.set(NORTH_HWY_X + off, 0.04, 0);
        scene.add(lH, lV);
    });

    // РЕКА МЕЖДУ KIKLAUD CITY И NOVOGRAD BAY + МОСТЫ
    const RIVER_GX = 11;
    const RIVER_X = RIVER_GX * BLOCK_SIZE;
    const RIVER_WIDTH = 44;
    const BRIDGE_GZ_LIST = [-42, -32, -22, -12, 0, 12, 22, 32, 42];

    const riverMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(RIVER_WIDTH, CITY_SPAN),
        new THREE.MeshStandardMaterial({ color: 0x052c44, metalness: 0.92, roughness: 0.08 })
    );
    riverMesh.rotation.x = -Math.PI / 2; riverMesh.position.set(RIVER_X, 0.04, 0);
    scene.add(riverMesh);

    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x161d29, roughness: 0.35, metalness: 0.4 });
    const archGeo = new THREE.TorusGeometry(23, 0.48, 6, 20, Math.PI);
    BRIDGE_GZ_LIST.forEach(gz => {
        const bz = gz * BLOCK_SIZE + BLOCK_SIZE / 2;
        const deckW = gz === HIGHWAY_GZ ? 22.0 : 15.0;
        const bridgeSpan = RIVER_WIDTH + 6;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.44, deckW), bridgeDeckMat); deck.position.set(RIVER_X, 0.22, bz);
        const centerLine = new THREE.Mesh(new THREE.BoxGeometry(bridgeSpan, 0.04, 0.28), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); centerLine.position.set(RIVER_X, 0.45, bz);
        const archL = new THREE.Mesh(archGeo, portalSteelMat); archL.position.set(RIVER_X, 0.44, bz - deckW / 2 - 0.3);
        const archR = new THREE.Mesh(archGeo, portalSteelMat); archR.position.set(RIVER_X, 0.44, bz + deckW / 2 + 0.3);
        scene.add(deck, centerLine, archL, archR);
    });

    // ПРИРОДНЫЕ ХОЛМЫ БЕЗ ЗАСТРОЙКИ
    const hillSpots = [
        { x: -1650, z: -650,  r: 340, h: 46 },
        { x: -1950, z: 1150,  r: 410, h: 58 },
        { x: 2100,  z: -1250, r: 380, h: 52 },
        { x: 2250,  z: 1450,  r: 440, h: 64 },
        { x: -350,  z: -2650, r: 390, h: 50 },
        { x: 450,   z: 2150,  r: 360, h: 48 }
    ];
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.92 });
    const hillRockMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const colliders = [];
    const buildingFootprints = [];

    hillSpots.forEach(hs => {
        const mound = new THREE.Mesh(new THREE.ConeGeometry(hs.r, hs.h, 24), hillMat);
        mound.position.set(hs.x, hs.h / 2 - 1, hs.z);
        const peak = new THREE.Mesh(new THREE.ConeGeometry(hs.r * 0.35, hs.h * 0.4, 14), hillRockMat);
        peak.position.set(hs.x + 15, hs.h * 0.82, hs.z - 10);
        scene.add(mound, peak);
        colliders.push({ minX: hs.x - hs.r * 0.65, maxX: hs.x + hs.r * 0.65, minZ: hs.z - hs.r * 0.65, maxZ: hs.z + hs.r * 0.65 });
        buildingFootprints.push({ x: hs.x, z: hs.z, w: hs.r * 1.4, d: hs.r * 1.4, isPark: true });
    });

    function createSignBoardTex(bgHex, borderHex, title, subTitle) {
        const sc = document.createElement('canvas'); sc.width = 512; sc.height = 128;
        const sctx = sc.getContext('2d');
        sctx.fillStyle = bgHex; sctx.fillRect(0, 0, 512, 128);
        sctx.strokeStyle = borderHex; sctx.lineWidth = 8; sctx.strokeRect(4, 4, 504, 120);
        sctx.fillStyle = '#ffffff'; sctx.font = '900 40px Arial'; sctx.textAlign = 'center';
        sctx.fillText(title, 256, 62);
        sctx.fillStyle = borderHex; sctx.font = '800 20px Arial';
        sctx.fillText(subTitle, 256, 102);
        return new THREE.CanvasTexture(sc);
    }

    const salonDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.25 });
    const salonGlassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.85, roughness: 0.08, transparent: true, opacity: 0.52 });

    const interiorDoors = [];

    function registerLandmarkBuilding(cfg) {
        const bx = cfg.gx * BLOCK_SIZE, bz = cfg.gz * BLOCK_SIZE;
        const base = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), cfg.wallMat || salonDarkMat);
        base.position.set(bx, cfg.h / 2, bz - 4);
        const neon = new THREE.Mesh(new THREE.BoxGeometry(cfg.w + 0.5, 0.4, cfg.d + 0.5), new THREE.MeshBasicMaterial({ color: cfg.accentHex }));
        neon.position.set(bx, cfg.h + 0.2, bz - 4);
        const sign = new THREE.Mesh(
            new THREE.PlaneGeometry(Math.min(cfg.w, 26), 5.2),
            new THREE.MeshBasicMaterial({ map: createSignBoardTex(cfg.bgHex, cfg.borderHex, cfg.title, cfg.subTitle) })
        );
        sign.position.set(bx, cfg.h + 3.2, bz + cfg.d / 2 - 3.6);

        const doorZ = bz + cfg.d / 2 + 2.5;
        const doorRing = new THREE.Mesh(
            new THREE.RingGeometry(2.2, 3.2, 24).rotateX(-Math.PI / 2),
            new THREE.MeshBasicMaterial({ color: cfg.accentHex, side: THREE.DoubleSide })
        );
        doorRing.position.set(bx, 0.28, doorZ);
        scene.add(base, neon, sign, doorRing);

        colliders.push({ minX: bx - cfg.w / 2 - 0.5, maxX: bx + cfg.w / 2 + 0.5, minZ: bz - 4 - cfg.d / 2 - 0.5, maxZ: bz - 4 + cfg.d / 2 + 0.5 });
        buildingFootprints.push({ x: bx, z: bz - 4, w: cfg.w, d: cfg.d, isPark: false });

        const doorObj = {
            id: cfg.id, type: cfg.type, title: cfg.title,
            x: bx, z: doorZ, buildingX: bx, buildingZ: bz,
            accentHex: cfg.accentHex, estateId: cfg.estateId || null
        };
        interiorDoors.push(doorObj);
        return doorObj;
    }

    const taxiBaseCenter = {
        x: -2 * BLOCK_SIZE, z: 2 * BLOCK_SIZE,
        spawnX: -2 * BLOCK_SIZE + 8, spawnZ: 2 * BLOCK_SIZE + 16,
        name: 'База Таксопарка Kiklaud'
    };
    const tbLot = new THREE.Mesh(new THREE.BoxGeometry(44, 0.24, 44), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }));
    tbLot.position.set(taxiBaseCenter.x, 0.12, taxiBaseCenter.z);
    scene.add(tbLot);
    registerLandmarkBuilding({
        id: 'bldg_taxibase', type: 'taxibase', title: 'KIKLAUD TAXI BASE', subTitle: 'ДИСПЕТЧЕРСКАЯ · ВХОД ПЕШКОМ',
        gx: -2, gz: 2, w: 28, h: 8, d: 14, accentHex: 0xeab308, bgHex: '#18181b', borderHex: '#facc15'
    });

    const cityHallDoor = registerLandmarkBuilding({
        id: 'bldg_cityhall', type: 'cityhall', title: 'МЭРИЯ KIKLAUD RP', subTitle: 'БИРЖА ТРУДА · ТРУДОУСТРОЙСТВО',
        gx: 0, gz: -2, w: 36, h: 24, d: 28, accentHex: 0xa855f7, bgHex: '#2e1065', borderHex: '#c084fc',
        wallMat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45 })
    });

    const carsharingDoor = registerLandmarkBuilding({
        id: 'bldg_carsharing', type: 'carsharing', title: 'KIKLAUD DRIVE', subTitle: 'КАРШЕРИНГ И АРЕНДА АВТО',
        gx: -3, gz: 2, w: 28, h: 8.5, d: 16, accentHex: 0xf43f5e, bgHex: '#4c0519', borderHex: '#fb7185'
    });

    const salonDoor = registerLandmarkBuilding({
        id: 'bldg_salon', type: 'salon', title: 'KIKLAUD MOTORS', subTitle: 'ОФИЦИАЛЬНЫЙ АВТОСАЛОН',
        gx: -1, gz: -1, w: 34, h: 12, d: 26, accentHex: 0xec4899, bgHex: '#1e1b4b', borderHex: '#f472b6', wallMat: salonGlassMat
    });

    const estateDoor = registerLandmarkBuilding({
        id: 'bldg_estate', type: 'estate', title: 'СБЕРБАНК & ESTATE', subTitle: 'БАНК И НЕДВИЖИМОСТЬ',
        gx: 1, gz: -1, w: 32, h: 36, d: 26, accentHex: 0x22c55e, bgHex: '#052e16', borderHex: '#4ade80',
        wallMat: new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.78, roughness: 0.18 })
    });

    const hospitalDoor = registerLandmarkBuilding({
        id: 'bldg_hospital', type: 'hospital', title: 'ГОРОДСКАЯ БОЛЬНИЦА', subTitle: 'СКОРАЯ ПОМОЩЬ · МЕДЦЕНТР',
        gx: -5, gz: -4, w: 36, h: 18, d: 26, accentHex: 0xef4444, bgHex: '#450a0a', borderHex: '#f87171',
        wallMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
    });

    const schoolDoor = registerLandmarkBuilding({
        id: 'bldg_school', type: 'school', title: 'ШКОЛА №1 KIKLAUD', subTitle: 'ОБРАЗОВАТЕЛЬНЫЙ ЦЕНТР',
        gx: -6, gz: 3, w: 34, h: 12, d: 24, accentHex: 0x38bdf8, bgHex: '#082f49', borderHex: '#7dd3fc',
        wallMat: new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.65 })
    });
    const collegeDoor = registerLandmarkBuilding({
        id: 'bldg_college', type: 'school', title: 'КОЛЛЕДЖ ТЕХНОЛОГИЙ', subTitle: 'SEVERNY GRAD CAMPUS',
        gx: -10, gz: -22, w: 36, h: 15, d: 26, accentHex: 0x38bdf8, bgHex: '#082f49', borderHex: '#7dd3fc',
        wallMat: new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.5 })
    });

    const logisticsDoor = registerLandmarkBuilding({
        id: 'bldg_logistics', type: 'logistics', title: 'ВКУСВИЛЛ LOGISTICS', subTitle: 'СКЛАД ГРУЗОВ И СТРОЙКА',
        gx: 5, gz: 5, w: 36, h: 11, d: 26, accentHex: 0xf59e0b, bgHex: '#451a03', borderHex: '#fbbf24'
    });

    ESTATE_DB.forEach(est => {
        const ex = est.gx * BLOCK_SIZE;
        const ez = est.gz * BLOCK_SIZE + 23.5;
        const mColor = est.type === 'Бизнес' ? 0xfacc15 : 0x22c55e;
        const ring = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.8, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: mColor, side: THREE.DoubleSide }));
        ring.position.set(ex, 0.28, ez);
        scene.add(ring);
        interiorDoors.push({
            id: 'est_' + est.id, type: est.type === 'Бизнес' ? 'business_int' : 'apartment_int',
            title: est.name, x: ex, z: ez, buildingX: ex, buildingZ: est.gz * BLOCK_SIZE,
            accentHex: mColor, estateId: est.id
        });
    });

    // БОНУСНЫЕ МЕШКИ С ПОДАРКАМИ НА КАРТЕ (КАК НА 4-М СКРИНШОТЕ)
    const giftSpots = [
        { id: 'gift_1', x: -2 * BLOCK_SIZE + 34, z: 6 * BLOCK_SIZE + 34, rewardMoney: 15000, rewardCoins: 25, label: 'Подарок у ЖК Южный' },
        { id: 'gift_2', x: 3 * BLOCK_SIZE + 34,  z: -3 * BLOCK_SIZE + 34, rewardMoney: 20000, rewardCoins: 30, label: 'Подарок на Ильинском ш.' },
        { id: 'gift_3', x: 15 * BLOCK_SIZE + 34, z: 2 * BLOCK_SIZE + 34, rewardMoney: 25000, rewardCoins: 40, label: 'Подарок в Novograd Bay' },
        { id: 'gift_4', x: -11 * BLOCK_SIZE + 34, z: -24 * BLOCK_SIZE + 34, rewardMoney: 30000, rewardCoins: 50, label: 'Подарок в Severny Grad' }
    ];
    const giftMeshes = [];
    const giftBagMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const giftRibbonMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    giftSpots.forEach(gs => {
        const gGroup = new THREE.Group();
        const bag = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), giftBagMat); bag.position.y = 1.15;
        const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.75, 0.5, 10), giftBagMat); neck.position.y = 2.15;
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.1, 6, 14).rotateX(Math.PI / 2), giftRibbonMat); band.position.y = 2.0;
        gGroup.add(bag, neck, band);
        gGroup.position.set(gs.x, 0.1, gs.z);
        gGroup.visible = !collectedGiftIds.includes(gs.id);
        scene.add(gGroup);
        giftMeshes.push({ spot: gs, mesh: gGroup });
    });

    const gasStations = [
        { x: -BLOCK_SIZE, z: BLOCK_SIZE, name: 'АЗС Kiklaud City' },
        { x: -8 * BLOCK_SIZE, z: -8 * BLOCK_SIZE, name: 'АЗС Emerald Park' },
        { x: 4 * BLOCK_SIZE, z: -5 * BLOCK_SIZE, name: 'АЗС Ильинское ш.' },
        { x: -4 * BLOCK_SIZE, z: 10 * BLOCK_SIZE, name: 'АЗС ЖК Южный' },
        { x: 16 * BLOCK_SIZE, z: 1 * BLOCK_SIZE, name: 'АЗС Novograd Bay' },
        { x: -10 * BLOCK_SIZE, z: -18 * BLOCK_SIZE, name: 'АЗС Трасса Север' },
        { x: -11 * BLOCK_SIZE, z: -26 * BLOCK_SIZE, name: 'АЗС Severny Grad' }
    ];

    const tuningStations = [
        { x: 2 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'Автомойка и СТО (ул. Королёва)' },
        { x: -9 * BLOCK_SIZE, z: -2 * BLOCK_SIZE, name: 'СТО Chrome Valley' },
        { x: 17 * BLOCK_SIZE, z: 5 * BLOCK_SIZE, name: 'СТО Novograd Tuning' },
        { x: -9 * BLOCK_SIZE, z: -25 * BLOCK_SIZE, name: 'СТО Severny Tuning' }
    ];

    const roofOrangeMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.4 });
    const gasSignTex = createSignBoardTex('#431407', '#fb923c', 'KIKLAUD FUEL', 'АИ-95 · АИ-100 · ДТ');
    const stoSignTex = createSignBoardTex('#082f49', '#38bdf8', 'АВТОМОЙКА И СТО', 'ЧИП-ТЮНИНГ · ПОДВЕСКА · ДЕТЕЙЛИНГ');

    gasStations.forEach(gs => {
        const canopy = new THREE.Mesh(new THREE.BoxGeometry(22, 1.1, 15), roofOrangeMat); canopy.position.set(gs.x, 5.6, gs.z - 2);
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(22.3, 0.25, 15.3), new THREE.MeshBasicMaterial({ color: 0xfacc15 })); stripe.position.set(gs.x, 5.2, gs.z - 2);
        [-7, 7].forEach(px => {
            [-5, 3].forEach(pz => {
                const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.6, 10), portalSteelMat); col.position.set(gs.x + px, 2.8, gs.z - 2 + pz);
                const pump = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.8), new THREE.MeshStandardMaterial({ color: 0xf8fafc })); pump.position.set(gs.x + px * 0.6, 1.05, gs.z - 2 + pz);
                scene.add(col, pump);
            });
        });
        const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(14, 3.2), new THREE.MeshBasicMaterial({ map: gasSignTex })); signBoard.position.set(gs.x, 7.6, gs.z + 5.6);
        const ring = new THREE.Mesh(new THREE.RingGeometry(3.4, 4.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })); ring.position.set(gs.x, 0.28, gs.z + 8.5);
        scene.add(canopy, stripe, signBoard, ring);
    });

    tuningStations.forEach(ts => {
        const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 6.4, 1.2), salonDarkMat); backWall.position.set(ts.x, 3.2, ts.z - 9);
        const leftWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.4, 13), salonDarkMat); leftWall.position.set(ts.x - 9.4, 3.2, ts.z - 3);
        const rightWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6.4, 13), salonDarkMat); rightWall.position.set(ts.x + 9.4, 3.2, ts.z - 3);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(21, 1.0, 14.5), new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.5 })); roof.position.set(ts.x, 6.8, ts.z - 3);
        const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(16, 3.4), new THREE.MeshBasicMaterial({ map: stoSignTex })); signBoard.position.set(ts.x, 8.8, ts.z + 4.3);
        const zoneRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.8, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide })); zoneRing.position.set(ts.x, 0.28, ts.z + 8.5);
        scene.add(backWall, leftWall, rightWall, roof, signBoard, zoneRing);
    });

    // 3D-КОМНАТА ИНТЕРЬЕРА
    const INTERIOR_Y = 400;
    const interiorRoomGroup = new THREE.Group();
    interiorRoomGroup.position.set(0, INTERIOR_Y, 0);
    interiorRoomGroup.visible = false;
    scene.add(interiorRoomGroup);

    const intFloorMat = new THREE.MeshStandardMaterial({ map: createInteriorFloorTex('#cbd5e1', '#94a3b8'), roughness: 0.35 });
    const intWallMat = new THREE.MeshStandardMaterial({ map: createInteriorWallTex('#e2e8f0', '#334155'), roughness: 0.65 });
    const intFloor = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 22), intFloorMat); intFloor.position.set(0, -0.25, 0);
    const intCeil = new THREE.Mesh(new THREE.BoxGeometry(26, 0.5, 22), new THREE.MeshStandardMaterial({ color: 0xf8fafc })); intCeil.position.set(0, 6.2, 0);
    const wBack = new THREE.Mesh(new THREE.BoxGeometry(26, 6.2, 0.5), intWallMat); wBack.position.set(0, 3.1, -11);
    const wFront = new THREE.Mesh(new THREE.BoxGeometry(26, 6.2, 0.5), intWallMat); wFront.position.set(0, 3.1, 11);
    const wLeft = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.2, 22), intWallMat); wLeft.position.set(-13, 3.1, 0);
    const wRight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.2, 22), intWallMat); wRight.position.set(13, 3.1, 0);

    const desk = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.15, 1.8), new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })); desk.position.set(0, 0.58, -6.5);
    const sofa = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.95, 1.8), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 })); sofa.position.set(-7.5, 0.48, 2);
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.65, 1.6), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })); table.position.set(-7.5, 0.33, 4.5);
    const terminalRing = new THREE.Mesh(new THREE.RingGeometry(1.3, 2.0, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
    terminalRing.position.set(0, 0.04, -4.0);
    const exitDoorMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.6, 0.3), new THREE.MeshStandardMaterial({ color: 0x451a03 })); exitDoorMesh.position.set(0, 1.8, 10.7);
    const intLight = new THREE.PointLight(0xffffff, 1.4, 35); intLight.position.set(0, 5.2, 0);
    interiorRoomGroup.add(intFloor, intCeil, wBack, wFront, wLeft, wRight, desk, sofa, table, terminalRing, exitDoorMesh, intLight);
// --- END WORLD PART 2 ---
    // 9. ФАСАДЫ ЗДАНИЙ И ПОЛНАЯ ЗАСТРОЙКА ДО ГРАНИЦ ВСЕЙ КАРТЫ
    function makeFacadeWithGlow(baseColor, glassDark, glassLit, frameColor) {
        const fc = document.createElement('canvas'); fc.width = 256; fc.height = 512;
        const fctx = fc.getContext('2d');
        const ec = document.createElement('canvas'); ec.width = 256; ec.height = 512;
        const ectx2 = ec.getContext('2d');

        fctx.fillStyle = baseColor; fctx.fillRect(0, 0, 256, 512);
        ectx2.fillStyle = '#000000'; ectx2.fillRect(0, 0, 256, 512);
        fctx.fillStyle = frameColor;
        for (let y = 0; y < 512; y += 22) fctx.fillRect(0, y, 256, 2);

        const cols = 8, rows = 22, padX = 7, padY = 5;
        const wW = (256 - padX * (cols + 1)) / cols, wH = (512 - padY * (rows + 1)) / rows;
        for (let r = 0; r < rows; r++) {
            for (let col = 0; col < cols; col++) {
                const wx = padX + col * (wW + padX), wy = padY + r * (wH + padY);
                const isLit = ((r * 11 + col * 19 + r * col) % 7 === 0);
                fctx.fillStyle = isLit ? glassLit : glassDark;
                fctx.fillRect(wx, wy, wW, wH);
                if (isLit) { ectx2.fillStyle = glassLit; ectx2.fillRect(wx, wy, wW, wH); }
            }
        }
        return { map: new THREE.CanvasTexture(fc), emissiveMap: new THREE.CanvasTexture(ec) };
    }

    function makeConstructionFacade() {
        const cc = document.createElement('canvas'); cc.width = 256; cc.height = 512;
        const cctx = cc.getContext('2d');
        cctx.fillStyle = '#475569'; cctx.fillRect(0, 0, 256, 512);
        for (let y = 0; y < 512; y += 36) {
            cctx.fillStyle = '#334155'; cctx.fillRect(0, y, 256, 6);
            cctx.clearRect(14, y + 6, 228, 28);
            cctx.fillStyle = '#1e293b';
            for (let x = 14; x < 242; x += 56) cctx.fillRect(x, y + 6, 7, 28);
        }
        cctx.strokeStyle = '#f97316'; cctx.lineWidth = 3;
        for (let sx = 8; sx < 256; sx += 32) { cctx.beginPath(); cctx.moveTo(sx, 0); cctx.lineTo(sx, 512); cctx.stroke(); }
        const tex = new THREE.CanvasTexture(cc);
        return new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.2, side: THREE.DoubleSide, roughness: 0.85 });
    }

    const fCity = makeFacadeWithGlow('#0c1629', '#1e3a8a', '#bae6fd', '#0284c7');
    const fStalin = makeFacadeWithGlow('#6b5e4c', '#1e293b', '#fef08a', '#3f372c');
    const fPanel = makeFacadeWithGlow('#3b4759', '#0f172a', '#fde68a', '#475569');
    const fBrick = makeFacadeWithGlow('#5c3d33', '#18202c', '#fed7aa', '#291d1a');
    const fCottage = makeFacadeWithGlow('#78553a', '#1e293b', '#fef08a', '#451a03');

    const styles = [
        new THREE.MeshStandardMaterial({ map: fCity.map, emissiveMap: fCity.emissiveMap, emissive: 0x7dd3fc, emissiveIntensity: 0.72, metalness: 0.85, roughness: 0.16 }),
        new THREE.MeshStandardMaterial({ map: fStalin.map, emissiveMap: fStalin.emissiveMap, emissive: 0xfef08a, emissiveIntensity: 0.65, roughness: 0.68 }),
        new THREE.MeshStandardMaterial({ map: fPanel.map, emissiveMap: fPanel.emissiveMap, emissive: 0xfde68a, emissiveIntensity: 0.65, roughness: 0.62 }),
        new THREE.MeshStandardMaterial({ map: fBrick.map, emissiveMap: fBrick.emissiveMap, emissive: 0xfed7aa, emissiveIntensity: 0.65, roughness: 0.72 }),
        new THREE.MeshStandardMaterial({ map: fCottage.map, emissiveMap: fCottage.emissiveMap, emissive: 0xfef08a, emissiveIntensity: 0.60, roughness: 0.75 }),
        makeConstructionFacade()
    ];

    const instBuckets = [[], [], [], [], [], []];
    const corniceList = [];
    const sidewalkList = [];
    const lawnList = [];
    const treeTrunkList = [];
    const treeCrownList = [];
    const pineTrunkList = [];
    const pineTier1List = [];
    const pineTier2List = [];
    const roofList = [];
    const benchList = [];
    const roadNodes = [];
    const trafficLights = [];

    function isNearAnyHill(wx, wz) {
        for (let i = 0; i < hillSpots.length; i++) {
            if (Math.hypot(wx - hillSpots[i].x, wz - hillSpots[i].z) < hillSpots[i].r + 50) return true;
        }
        return false;
    }

    function getCityZone(gx, gz) {
        // Город 1: Kiklaud City (-15..9, -14..15)
        if (gx >= -15 && gx <= 9 && gz >= -14 && gz <= 15) {
            if (Math.abs(gx) <= 3 && Math.abs(gz) <= 3) return 'Kiklaud City';
            if (gx <= -7 && gz >= 5) return 'Oakwood Villas';
            if (gx >= 3 && gz < 0) return 'Skyline Ridge';
            if (gx >= 2 && gz >= 2) return 'Vortex Industrial';
            if (gz >= 6) return 'ЖК Южный';
            return 'Chrome Valley';
        }
        // Город 2: Novograd Bay (13..34, -15..16)
        if (gx >= 13 && gx <= 34 && gz >= -15 && gz <= 16) {
            if (gx <= 22 && Math.abs(gz) <= 5) return 'Novograd Bay';
            if (gz <= -6) return 'Pine Creek';
            return 'Cyber Docks';
        }
        // Город 3: Severny Grad (-24..-4, -38..-18)
        if (gx >= -24 && gx <= -4 && gz >= -38 && gz <= -18) {
            return 'Severny Grad';
        }
        // Город 4: Yuzhny Port (-14..10, 22..38)
        if (gx >= -14 && gx <= 10 && gz >= 22 && gz <= 38) {
            return 'Yuzhny Port';
        }
        // Загородная природа и леса
        return 'Emerald Hills';
    }

    function queueBuilding(x, z, w, d, h, styleIdx, hasGableRoof) {
        instBuckets[styleIdx].push({ x, y: h / 2 + 0.24, z, w, h, d });
        if (styleIdx !== 5) corniceList.push({ x, y: h + 0.45, z, w: w + 0.7, d: d + 0.7 });
        if (hasGableRoof) roofList.push({ x, y: h + 1.9, z, w: w + 1.2, d: d + 1.2 });
        colliders.push({ minX: x - w / 2 - 0.5, maxX: x + w / 2 + 0.5, minZ: z - d / 2 - 0.5, maxZ: z + d / 2 + 0.5 });
        buildingFootprints.push({ x, z, w, d, isPark: false });
    }

    // ЗАСТРОЙКА ДО САМЫХ ГРАНИЦ GRID_RADIUS (НИКАКИХ ПУСТЫХ РАВНИН НА ГОРИЗОНТЕ!)
    const BUILD_RADIUS = GRID_RADIUS - 1;
    for (let gx = -BUILD_RADIUS; gx <= BUILD_RADIUS; gx++) {
        for (let gz = -BUILD_RADIUS; gz <= BUILD_RADIUS; gz++) {
            const cx = gx * BLOCK_SIZE, cz = gz * BLOCK_SIZE;
            if (isNearAnyHill(cx, cz)) continue;

            const areaName = getCityZone(gx, gz);
            const isNature = (areaName === 'Emerald Hills');

            if (!isNature && gx < BUILD_RADIUS && gz < BUILD_RADIUS && (gx + gz) % 2 === 0) {
                const rx = cx + BLOCK_SIZE / 2, rz = cz + BLOCK_SIZE / 2;
                roadNodes.push({
                    x: rx, z: rz,
                    curbX: cx + 22.0, curbZ: rz - 6.8,
                    pedX: cx + 21.5, pedZ: rz - 10.5,
                    area: areaName, gx, gz
                });

                if ((Math.abs(gx) <= 6 && Math.abs(gz) <= 6 && (gx + gz) % 4 === 0) || (gz === HIGHWAY_GZ && gx % 4 === 0)) {
                    if (Math.abs(rx - RIVER_X) > 20) {
                        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 5.2, 6), portalSteelMat); pole.position.set(rx - 9.2, 2.6, rz - 9.2);
                        const boxBody = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.34), salonDarkMat); boxBody.position.set(rx - 9.2, 4.45, rz - 9.05);
                        const redMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
                        const yelMat = new THREE.MeshBasicMaterial({ color: 0x422006 });
                        const grnMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
                        const bRed = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), redMat); bRed.position.set(rx - 9.2, 4.80, rz - 8.86);
                        const bYel = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), yelMat); bYel.position.set(rx - 9.2, 4.45, rz - 8.86);
                        const bGrn = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), grnMat); bGrn.position.set(rx - 9.2, 4.10, rz - 8.86);
                        scene.add(pole, boxBody, bRed, bYel, bGrn);
                        trafficLights.push({ redMat, yelMat, grnMat, x: rx, z: rz, state: 'green' });
                    }
                }
            }

            if (gx === RIVER_GX) continue;

            const hash = Math.abs(gx * 17 + gz * 23);

            // Загородные холмы и леса: зелёные лужайки, густые хвойные леса и редкие загородные коттеджи
            if (isNature) {
                lawnList.push({ x: cx, z: cz });
                if (hash % 2 === 0) {
                    pineTrunkList.push({ x: cx - 10 + (hash % 9), z: cz - 10 + (hash % 11) });
                    pineTier1List.push({ x: cx - 10 + (hash % 9), z: cz - 10 + (hash % 11) });
                    pineTier2List.push({ x: cx - 10 + (hash % 9), z: cz - 10 + (hash % 11) });
                    pineTrunkList.push({ x: cx + 11, z: cz + 9 });
                    pineTier1List.push({ x: cx + 11, z: cz + 9 });
                    pineTier2List.push({ x: cx + 11, z: cz + 9 });
                } else if (hash % 5 === 1) {
                    queueBuilding(cx, cz, 12, 11, 7.5, 4, true);
                    treeTrunkList.push({ x: cx + 12, z: cz - 10 });
                    treeCrownList.push({ x: cx + 12, z: cz - 10 });
                } else {
                    treeTrunkList.push({ x: cx - 8, z: cz + 8 }, { x: cx + 9, z: cz - 9 });
                    treeCrownList.push({ x: cx - 8, z: cz + 8 }, { x: cx + 9, z: cz - 9 });
                }
                continue;
            }

            if (interiorDoors.some(d => Math.hypot(d.buildingX - cx, d.buildingZ - cz) < 28)) {
                sidewalkList.push({ x: cx, z: cz });
                continue;
            }
            if (gasStations.some(g => Math.hypot(g.x - cx, g.z - cz) < 16)) continue;
            if (tuningStations.some(t => Math.hypot(t.x - cx, t.z - cz) < 16)) continue;

            const isPrivateSector = (areaName === 'Oakwood Villas' || areaName === 'Pine Creek');
            if (isPrivateSector) lawnList.push({ x: cx, z: cz });
            else sidewalkList.push({ x: cx, z: cz });

            if (isPrivateSector) {
                buildingFootprints.push({ x: cx, z: cz, w: 46, d: 46, isPark: true });
                queueBuilding(cx - 8, cz - 6, 13, 12, 7.5 + (hash % 3), 4, true);
                queueBuilding(cx + 9, cz + 7, 12, 11, 7.0 + (hash % 3), 4, true);
                pineTrunkList.push({ x: cx + 11, z: cz - 11 });
                pineTier1List.push({ x: cx + 11, z: cz - 11 });
                pineTier2List.push({ x: cx + 11, z: cz - 11 });
            } else if (areaName === 'Kiklaud City' || areaName === 'Novograd Bay' || areaName === 'Severny Grad' || areaName === 'Skyline Ridge') {
                if (hash % 6 === 0) {
                    buildingFootprints.push({ x: cx, z: cz, w: 46, d: 46, isPark: true });
                    pineTrunkList.push({ x: cx - 10, z: cz - 10 }, { x: cx + 10, z: cz + 10 });
                    pineTier1List.push({ x: cx - 10, z: cz - 10 }, { x: cx + 10, z: cz + 10 });
                    pineTier2List.push({ x: cx - 10, z: cz - 10 }, { x: cx + 10, z: cz + 10 });
                } else if (hash % 7 === 2) {
                    queueBuilding(cx, cz - 2, 22, 22, 52 + (hash % 24), 5, false);
                } else if (hash % 3 === 0) {
                    queueBuilding(cx, cz - 2, 24, 24, 74 + (hash % 44), 0, false);
                } else {
                    queueBuilding(cx - 10, cz, 19, 24, 52 + (hash % 30), 0, false);
                    queueBuilding(cx + 11, cz - 2, 18, 22, 40 + (hash % 20), 3, false);
                }
            } else {
                const isStalinka = (hash % 2 === 0);
                const h1 = isStalinka ? (15 + (hash % 4)) : (27 + (hash % 6));
                const h2 = isStalinka ? (15 + ((hash + 1) % 4)) : (26 + ((hash + 1) % 6));
                queueBuilding(cx - 10, cz - 8, 21, 14, h1, isStalinka ? 1 : 2, isStalinka);
                queueBuilding(cx + 10, cz + 7, 20, 14, h2, isStalinka ? 3 : 2, isStalinka);
                benchList.push({ x: cx - 10, z: cz + 1.2 });
            }
        }
    }

    const dummy = new THREE.Object3D();

    if (sidewalkList.length > 0) {
        const swMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(49.2, 0.22, 49.2), sidewalkPavingMat, sidewalkList.length);
        sidewalkList.forEach((p, idx) => { dummy.position.set(p.x, 0.11, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); swMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(swMesh);
    }

    if (lawnList.length > 0) {
        const lawnMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(49.2, 0.22, 49.2), new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }), lawnList.length);
        lawnList.forEach((p, idx) => { dummy.position.set(p.x, 0.11, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); lawnMesh.setMatrixAt(idx, dummy.matrix); });
        scene.add(lawnMesh);
    }

    const boxUnit = new THREE.BoxGeometry(1, 1, 1);
    instBuckets.forEach((list, sIdx) => {
        if (list.length === 0) return;
        const im = new THREE.InstancedMesh(boxUnit, styles[sIdx], list.length);
        list.forEach((b, idx) => { dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, b.h, b.d); dummy.updateMatrix(); im.setMatrixAt(idx, dummy.matrix); });
        scene.add(im);
    });

    if (corniceList.length > 0) {
        const cm = new THREE.InstancedMesh(boxUnit, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }), corniceList.length);
        corniceList.forEach((b, idx) => { dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(b.w, 0.45, b.d); dummy.updateMatrix(); cm.setMatrixAt(idx, dummy.matrix); });
        scene.add(cm);
    }

    if (roofList.length > 0) {
        const roofCone = new THREE.ConeGeometry(0.72, 1, 4).rotateY(Math.PI / 4);
        const rm = new THREE.InstancedMesh(roofCone, new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.65 }), roofList.length);
        roofList.forEach((r, idx) => { dummy.position.set(r.x, r.y, r.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(r.w, 3.2, r.d); dummy.updateMatrix(); rm.setMatrixAt(idx, dummy.matrix); });
        scene.add(rm);
    }

    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3e2723 });
    if (treeTrunkList.length > 0) {
        const tm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.25, 0.38, 3.0, 6), trunkMat, treeTrunkList.length);
        const cm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(2.5, 1), new THREE.MeshStandardMaterial({ color: 0x1b4332 }), treeCrownList.length);
        treeTrunkList.forEach((t, idx) => {
            dummy.position.set(t.x, 1.5, t.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); tm.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(t.x, 3.9, t.z); dummy.updateMatrix(); cm.setMatrixAt(idx, dummy.matrix);
        });
        scene.add(tm, cm);
    }
    if (pineTrunkList.length > 0) {
        const pineMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.8 });
        const ptm = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.35, 2.6, 6), trunkMat, pineTrunkList.length);
        const pt1 = new THREE.InstancedMesh(new THREE.ConeGeometry(2.2, 3.8, 8), pineMat, pineTier1List.length);
        const pt2 = new THREE.InstancedMesh(new THREE.ConeGeometry(1.5, 3.0, 8), pineMat, pineTier2List.length);
        pineTrunkList.forEach((t, idx) => {
            dummy.position.set(t.x, 1.3, t.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); ptm.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(t.x, 3.6, t.z); dummy.updateMatrix(); pt1.setMatrixAt(idx, dummy.matrix);
            dummy.position.set(t.x, 5.5, t.z); dummy.updateMatrix(); pt2.setMatrixAt(idx, dummy.matrix);
        });
        scene.add(ptm, pt1, pt2);
    }

    if (benchList.length > 0) {
        const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(2.1, 0.52, 0.65), new THREE.MeshStandardMaterial({ color: 0x92400e }), benchList.length);
        benchList.forEach((b, idx) => { dummy.position.set(b.x, 0.48, b.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); bm.setMatrixAt(idx, dummy.matrix); });
        scene.add(bm);
    }

    return {
        BLOCK_SIZE, GRID_RADIUS, HALF_CITY, RIVER_GX, RIVER_X, RIVER_WIDTH, BRIDGE_GZ_LIST,
        HIGHWAY_Z, NORTH_HWY_X, INTERIOR_Y, interiorRoomGroup, interiorDoors, giftMeshes,
        taxiBaseCenter, cityHallDoor, carsharingDoor, salonDoor, estateDoor, hospitalDoor, schoolDoor, collegeDoor, logisticsDoor,
        gasStations, tuningStations, colliders, roadNodes, trafficLights, buildingFootprints
    };
}
