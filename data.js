let isPlaying = false;
let money = 15000;
let todayEarnings = 0;
let todayTips = 0;
let coins = 100;
let playerXP = 0;
let bpPremium = false;
let bpClaimedFree = [];
let bpClaimedPrem = [];
let bpActiveSubTab = 'main';

let currentJobId = 'taxi';
let questProgress = { trips: 0, distanceKm: 0, interiorsVisited: 0, earnedMoney: 0, stuntsDone: 0 };
let claimedQuests = [];

let cursorStyle = 'arrow';
let autoAcceptOrders = false;
let autoTaxEnabled = true;
let dailyGoalDone = false;
let collectedGiftIds = [];

let activeOutfitId = 'casual';
let unlockedOutfits = ['casual'];
let activePhoneStyle = 'default';
let unlockedPhoneStyles = ['default'];
let businessUpgrades = {};
let freeTuningCoupons = 0;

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
    { author: 'Анна', stars: 5, text: 'Доехали аккуратно по Московскому проспекту до Аэропорта!', tag: 'Аккуратность' },
    { author: 'Дмитрий', stars: 5, text: 'Отлично знает квартал Canary Wharf и набережную Темзы.', tag: 'Знание города' },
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

const OUTFITS_DB = [
    { id: 'casual',   name: 'Повседневный гражданин', shirt: 0x0284c7, pants: 0x0f172a, hat: false, price: 0,     desc: 'Синяя куртка и тёмные джинсы' },
    { id: 'taxi_pro', name: 'Униформа Киклауд Про',   shirt: 0xfacc15, pants: 0x18181b, hat: true,  price: 12000, desc: 'Фирменное жёлтое поло и кепка' },
    { id: 'sport',    name: 'Спортивный костюм',      shirt: 0xef4444, pants: 0x1e293b, hat: true,  price: 25000, desc: 'Красный олимпийский костюм' },
    { id: 'suit',     name: 'Деловой костюм Бизнес',  shirt: 0x1e293b, pants: 0x090d16, hat: false, price: 65000, desc: 'Строгий костюм для владельцев бизнеса' },
    { id: 'cyber',    name: 'Неон Кибер-Куртка',      shirt: 0xa855f7, pants: 0x0f172a, hat: true,  price: 0,     desc: 'Эксклюзивный костюм из Battle Pass' },
    { id: 'champion', name: 'Форма чемпиона Арены',   shirt: 0x22c55e, pants: 0xf8fafc, hat: false, price: 0,     desc: 'Эксклюзивная форма футболиста из Battle Pass' }
];

const PHONE_STYLES_DB = [
    { id: 'default', name: 'Классический Графит',  cssClass: '',             price: 0 },
    { id: 'cyber',   name: 'Кибер-Неон Blue',      cssClass: 'style-cyber',  price: 35000 },
    { id: 'carbon',  name: 'Спорт Карбон Red',     cssClass: 'style-carbon', price: 55000 },
    { id: 'gold',    name: 'Золотой VIP Titanium', cssClass: 'style-gold',   price: 0 }
];

const JOBS_DB = [
    { id: 'taxi',      name: 'Водитель такси «Киклауд Про»', payInfo: 'От 300 ₽ до 6 500 ₽ за заказ', desc: 'Перевозка пассажиров по 5 городам, в Аэропорт и Canary Wharf.' },
    { id: 'logistics', name: 'Логист / Доставка ВкусВилл',   payInfo: '2 800 ₽ – 7 500 ₽ за рейс',    desc: 'Перевозка партий грузов на фургонах Sprinter.' },
    { id: 'cash',      name: 'Инкассатор «СберБанка»',        payInfo: '4 200 ₽ – 8 500 ₽ за маршрут', desc: 'Перевозка кассет между отделениями СберБанка.' },
    { id: 'medic',     name: 'Водитель Скорой помощи',       payInfo: '3 500 ₽ – 7 800 ₽ за вызов',   desc: 'Экстренная доставка пациентов в Современный Госпиталь.' },
    { id: 'builder',   name: 'Строитель на стройплощадке',   payInfo: '1 800 ₽ за смену пешком',      desc: 'Работа пешком на строительных объектах.' }
];

// АВТОПАРК ИЗ ВАШИХ РЕФЕРЕНСОВ
const CARS_DB = [
    { id: 'bmwm4',      name: 'BMW M4 F82 Competition',     tariff: 'Бизнес',   price: 0,        rentPerMin: 0,    maxSpd: 65, accel: 44, fuelRate: 1.15, color: 0x0284c7, bodyType: 'sport',      grill: 'bmw',      owned: true },
    { id: 'sprinter',   name: 'Mercedes-Benz Sprinter VIP', tariff: 'Комфорт+', price: 4200000,  rentPerMin: 1200, maxSpd: 46, accel: 26, fuelRate: 1.10, color: 0xf8fafc, bodyType: 'van',        grill: 'mercedes', owned: false },
    { id: 'cybertruck', name: 'Tesla Cybertruck AWD',       tariff: 'Бизнес',   price: 12500000, rentPerMin: 2950, maxSpd: 64, accel: 48, fuelRate: 0.50, color: 0x94a3b8, bodyType: 'cybertruck', grill: 'tesla',    owned: false },
    { id: 'audir8',     name: 'Audi R8 V10 Spyder',         tariff: 'Премиум',  price: 19500000, rentPerMin: 4400, maxSpd: 73, accel: 52, fuelRate: 1.35, color: 0xdc2626, bodyType: 'cabrio',     grill: 'audi',     owned: false },
    { id: 'g63',        name: 'Mercedes-Benz G63 AMG',      tariff: 'Премиум',  price: 27500000, rentPerMin: 5800, maxSpd: 66, accel: 46, fuelRate: 1.40, color: 0x111827, bodyType: 'suv',        grill: 'mercedes', owned: false },
    { id: 'jesko',      name: 'Koenigsegg Jesko [KC]',      tariff: 'Премиум',  price: 0,        rentPerMin: 0,    maxSpd: 78, accel: 56, fuelRate: 1.00, color: 0xfacc15, bodyType: 'coupe',      grill: 'porsche',  owned: false, kcOnly: true }
];
let activeCarId = 'bmwm4';

const USED_CARS_MARKET_DB = [
    { id: 'used_sprinter', carId: 'sprinter',   title: 'Mercedes-Benz Sprinter (2020 · Пробег 92 000 км)',  price: 2850000,  seller: 'Логист_МСК', note: 'VIP-салон, идеален для трансфера в Аэропорт' },
    { id: 'used_cyber',    carId: 'cybertruck', title: 'Tesla Cybertruck AWD (2024 · Пробег 18 000 км)',    price: 9400000,  seller: 'Илон_777',   note: 'Бронированный кузов, запас хода 100%' },
    { id: 'used_audir8',   carId: 'audir8',     title: 'Audi R8 V10 Spyder (2021 · Пробег 24 000 км)',      price: 14800000, seller: 'Артём_R8',   note: 'Открытый верх, идеальное состояние' },
    { id: 'used_g63',      carId: 'g63',        title: 'Mercedes-Benz G63 AMG (2022 · Пробег 31 000 км)',   price: 21500000, seller: 'Гелик_01',   note: 'Полный пакет AMG, без ДТП' }
];

const KC_SHOP_DB = [
    { id: 'gold_wrap', name: 'Эксклюзивный золотой винил',  cost: 180, desc: 'Зеркальный золотой хром-покрас для любого вашего авто' },
    { id: 'vip_tax',   name: 'VIP-Лицензия перевозчика',    cost: 300, desc: '+25% к оплате всех заказов и рейсов на любой работе' },
    { id: 'eco_chip',  name: 'Эко-чип нулевого расхода',    cost: 420, desc: 'Снижает расход топлива на 65% на всех автомобилях' },
    { id: 'jesko',     name: 'Гиперкар Koenigsegg Jesko',   cost: 750, desc: 'Эксклюзивный гиперкар (280 км/ч), недоступный за рубли' }
];

const BP_QUESTS_DB = [
    { id: 'q_trips_3',   title: 'Рабочая смена',        desc: 'Выполните 3 заказа или рабочих рейса',      key: 'trips',            target: 3,     xp: 180, coins: 35 },
    { id: 'q_dist_10',   title: 'Междугородний пробег', desc: 'Проедьте 10 км по проспектам и шоссе',      key: 'distanceKm',       target: 10,    xp: 220, coins: 45 },
    { id: 'q_int_2',     title: 'Пешая прогулка',       desc: 'Выйдите из авто и зайдите в 2 здания',      key: 'interiorsVisited', target: 2,     xp: 150, coins: 30 },
    { id: 'q_stunt_2',   title: 'Каскадёр Kiklaud',     desc: 'Совершите 2 прыжка с трюковых трамплинов',  key: 'stuntsDone',       target: 2,     xp: 200, coins: 40 },
    { id: 'q_earn_15k',  title: 'Первый капитал',       desc: 'Заработайте 15 000 ₽ на любой работе',      key: 'earnedMoney',      target: 15000, xp: 260, coins: 60 }
];

const ESTATE_DB = [
    { id: 'house_south',  type: 'Квартира', name: 'ЖК Гагарина · 1-комн. кв. (пр-т Гагарина)',   price: 3800000,  income: 1200,  gx: -2,  gz: 8,   desc: 'Уютная квартира рядом со стадионом Kiklaud Arena' },
    { id: 'biz_coffee',   type: 'Бизнес',   name: 'Кофейня «Kiklaud Coffee & Donuts»',          price: 5200000,  income: 2200,  gx: 2,   gz: 3,   desc: 'Стильная кофейня на Московском проспекте' },
    { id: 'biz_gallery',  type: 'Бизнес',   name: 'Галерея Искусств «Kiklaud Art Gallery»',     price: 7800000,  income: 3400,  gx: -4,  gz: -2,  desc: 'Выставочный зал современного искусства' },
    { id: 'house_villa',  type: 'Дом',      name: 'Особняк №7 · Набережная Темзы',              price: 10500000, income: 4500,  gx: -11, gz: 8,   desc: 'Частный особняк с зелёным газоном в тихом районе' },
    { id: 'house_canary', type: 'Квартира', name: 'Апартаменты «Canary Wharf Tower» · 32 эт.',   price: 14500000, income: 6400,  gx: 4,   gz: -2,  desc: 'Панорамные апартаменты в деловом квартале Canary Wharf' },
    { id: 'biz_dc',       type: 'Бизнес',   name: 'Дата-центр «Kiklaud Cloud Server»',          price: 19500000, income: 9200,  gx: 5,   gz: 5,   desc: 'Высокотехнологичный серверный кластер на бульваре Космонавтов' },
    { id: 'biz_cafe',     type: 'Бизнес',   name: 'Ресторан «Красногорск» (Ленинградское ш.)',  price: 24000000, income: 12500, gx: 3,   gz: -4,  desc: 'Популярный ресторан на Ленинградском шоссе' },
    { id: 'house_novo',   type: 'Дом',      name: 'Вилла №3 · г. Новоград',                     price: 29500000, income: 15200, gx: 15,  gz: -6,  desc: 'Загородная резиденция во втором городе за рекой' },
    { id: 'biz_airport',  type: 'Бизнес',   name: 'VIP-Терминал «Kiklaud International Airport»', price: 45000000, income: 25000, gx: -16, gz: -16, desc: 'Бизнес-зал и дьюти-фри в Международном Аэропорту' },
    { id: 'biz_taxipark', type: 'Бизнес',   name: 'Таксопарк · Novograd Fleet',                 price: 55000000, income: 32000, gx: 13,  gz: 4,   desc: 'Крупнейший автопарк в городе Новоград' }
];

const BATTLEPASS_DB = [];
(function build50BattlePassLevels() {
    const specialFree = {
        3:  { type: 'outfit', val: 'taxi_pro',   label: '👕 Форма Киклауд Про' },
        5:  { type: 'tune',   val: 'tint',       label: '🔧 Тонировка стёкол 95%' },
        10: { type: 'car',    val: 'sprinter',   label: '🚐 Mercedes-Benz Sprinter' },
        15: { type: 'phone',  val: 'cyber',      label: '📱 Стиль: Кибер-Неон' },
        20: { type: 'biz_up', val: 1,            label: '📈 Купон улучшения бизнеса' },
        25: { type: 'outfit', val: 'sport',      label: '👕 Спортивный костюм' },
        30: { type: 'tune',   val: 'spoiler',    label: '🔧 Карбоновый спойлер' },
        35: { type: 'outfit', val: 'champion',   label: '⚽ Форма чемпиона Арены' },
        40: { type: 'biz_up', val: 1,            label: '📈 Купон улучшения бизнеса' },
        50: { type: 'car',    val: 'cybertruck', label: '🚘 Tesla Cybertruck AWD' }
    };
    const specialPrem = {
        2:  { type: 'tune',   val: 'neon',       label: '✨ Неон подсветка днища' },
        5:  { type: 'phone',  val: 'carbon',     label: '📱 Стиль: Спорт Карбон' },
        10: { type: 'outfit', val: 'suit',       label: '👔 Деловой костюм Бизнес' },
        15: { type: 'tune',   val: 'susp',       label: '🔧 Спорт-подвеска' },
        20: { type: 'phone',  val: 'gold',       label: '📱 Стиль: Золотой VIP' },
        25: { type: 'outfit', val: 'cyber',      label: '🧥 Неон Кибер-Куртка' },
        30: { type: 'car',    val: 'audir8',     label: '🏎️ Audi R8 V10 Spyder' },
        40: { type: 'tune',   val: 'engine',     label: '⚡ Чип-тюнинг Stage +1' },
        50: { type: 'car',    val: 'g63',        label: '🚙 Mercedes-Benz G63 AMG' }
    };

    for (let lvl = 1; lvl <= 50; lvl++) {
        let fObj = specialFree[lvl] || (lvl % 2 === 1
            ? { type: 'money', val: lvl * 7500, label: `${(lvl * 7500).toLocaleString('ru-RU')} ₽` }
            : { type: 'coins', val: 25 + lvl * 3, label: `${25 + lvl * 3} KC` });
        let pObj = specialPrem[lvl] || (lvl % 2 === 0
            ? { type: 'money', val: lvl * 19000, label: `${(lvl * 19000).toLocaleString('ru-RU')} ₽` }
            : { type: 'coins', val: 60 + lvl * 6, label: `${60 + lvl * 6} KC` });
        BATTLEPASS_DB.push({ lvl, freeType: fObj.type, freeVal: fObj.val, freeLabel: fObj.label, premType: pObj.type, premVal: pObj.val, premLabel: pObj.label });
    }
})();

function getPlayerLevelInfo() {
    const xpPerLvl = 220;
    const lvl = Math.min(50, Math.floor(playerXP / xpPerLvl) + 1);
    const curLvlXp = playerXP % xpPerLvl;
    const pct = lvl >= 50 ? 100 : Math.round((curLvlXp / xpPerLvl) * 100);
    return { lvl, curLvlXp, xpPerLvl, pct };
}

let carTuningMap = {};
function getCarTuning(carId) {
    if (!carTuningMap[carId]) carTuningMap[carId] = { engineStage: 0, sportSusp: false, spoiler: false, tint: false, neon: false };
    return carTuningMap[carId];
}

const SAVE_KEY = 'kiklaud_rp_v31';

function saveGameProgress() {
    try {
        const ownedIds = CARS_DB.filter(c => c.owned).map(c => c.id);
        const carColors = {};
        CARS_DB.forEach(c => { carColors[c.id] = c.color; });
        localStorage.setItem(SAVE_KEY, JSON.stringify({
            driverName, money, todayEarnings, todayTips, coins, playerXP, bpPremium,
            bpClaimedFree: bpClaimedFree.map(Number), bpClaimedPrem: bpClaimedPrem.map(Number),
            currentJobId, questProgress, claimedQuests, cursorStyle, autoAcceptOrders, autoTaxEnabled, dailyGoalDone, collectedGiftIds,
            activeOutfitId, unlockedOutfits, activePhoneStyle, unlockedPhoneStyles, businessUpgrades,
            kcShopOwned, rentedCarId, leasedOutEstateIds, leasedOutCarIds, boughtUsedCarIds, marketSiteUrl,
            ownedEstateIds, pendingPassiveIncome, bankDebt, fuel: Math.round(fuel * 10) / 10,
            driverRating, completedTrips, driverReviews: driverReviews.slice(0, 20),
            activeCarId, ownedIds, carColors, carTuningMap, trafficCount, showFps, currentGfxPreset, currentSteerType
        }));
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
        if (typeof data.activeOutfitId === 'string') activeOutfitId = data.activeOutfitId;
        if (Array.isArray(data.unlockedOutfits)) unlockedOutfits = data.unlockedOutfits;
        if (typeof data.activePhoneStyle === 'string') activePhoneStyle = data.activePhoneStyle;
        if (Array.isArray(data.unlockedPhoneStyles)) unlockedPhoneStyles = data.unlockedPhoneStyles;
        if (data.businessUpgrades && typeof data.businessUpgrades === 'object') businessUpgrades = data.businessUpgrades;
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
        if (Array.isArray(data.ownedIds)) CARS_DB.forEach(c => { c.owned = data.ownedIds.includes(c.id) || c.id === 'bmwm4'; });
        if (data.carColors) CARS_DB.forEach(c => { if (typeof data.carColors[c.id] === 'number') c.color = data.carColors[c.id]; });
        if (typeof data.activeCarId === 'string' && CARS_DB.some(c => c.id === data.activeCarId && (c.owned || c.id === rentedCarId))) activeCarId = data.activeCarId;
        if (typeof data.trafficCount === 'number') trafficCount = data.trafficCount;
        if (typeof data.showFps === 'boolean') showFps = data.showFps;
        if (typeof data.currentGfxPreset === 'string') currentGfxPreset = data.currentGfxPreset;
        if (typeof data.currentSteerType === 'string') currentSteerType = data.currentSteerType;
    } catch (e) {}
}
loadGameProgress();

window.syncAllWalletUI = function() {
    const elHud = document.getElementById('hud-money'); if (elHud) elHud.textContent = money.toLocaleString('ru-RU') + ' ₽';
    const elTMon = document.getElementById('title-money'); if (elTMon) elTMon.textContent = money.toLocaleString('ru-RU') + ' ₽';
    const elTCoin = document.getElementById('title-coins'); if (elTCoin) elTCoin.textContent = coins + ' KC';
    const elTName = document.getElementById('title-driver-name'); if (elTName) elTName.textContent = driverName;
    const elTRat = document.getElementById('title-rating'); if (elTRat) elTRat.textContent = '★ ' + driverRating.toFixed(2);
    const elTAss = document.getElementById('title-assets'); if (elTAss) elTAss.textContent = 'Имущество: ' + ownedEstateIds.length;
};

window.updateDriverName = function(val) {
    driverName = (val || '').trim() || 'Гражданин #01';
    if (window.updateShowcaseUI) window.updateShowcaseUI();
    saveGameProgress();
};

window.toggleFpsCounter = function(enabled) {
    showFps = !!enabled;
    const box = document.getElementById('fps-stat-box'), sel = document.getElementById('fps-toggle-select');
    if (box) box.style.display = showFps ? 'flex' : 'none';
    if (sel) sel.value = showFps ? '1' : '0';
    saveGameProgress();
};

window.resetAccountSave = function() { localStorage.removeItem(SAVE_KEY); location.reload(); };

let audioCtx = null, engineOsc = null, engineGain = null, soundEnabled = true;

function initAudio() {
    if (audioCtx) return;
    try {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        engineOsc = audioCtx.createOscillator();
        const filter = audioCtx.createBiquadFilter();
        engineGain = audioCtx.createGain();
        engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 46;
        filter.type = 'lowpass'; filter.frequency.value = 155;
        engineGain.gain.value = 0.0;
        engineOsc.connect(filter); filter.connect(engineGain); engineGain.connect(audioCtx.destination);
        engineOsc.start();
    } catch (e) {}
}

window.enterGame = function(mode) {
    initAudio();
    try { if (!document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {}
    isPlaying = true;
    document.getElementById('title-overlay').classList.add('hidden');
    document.getElementById('hud-layer').classList.add('active');
    if (window.setGameMode) window.setGameMode(mode, true);
};

window.returnToTitle = function() {
    saveGameProgress(); isPlaying = false;
    if (window.closeGameModal) window.closeGameModal();
    document.getElementById('hud-layer').classList.remove('active');
    document.getElementById('title-overlay').classList.remove('hidden');
    if (window.updateShowcaseUI) window.updateShowcaseUI();
};

window.openSettingsFromTitle = function(tab) { if (window.openGameModal) window.openGameModal(tab); };

window.playHorn = function() {
    initAudio();
    if (!audioCtx || !soundEnabled) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const now = audioCtx.currentTime;
    [330, 415].forEach(freq => {
        const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
        osc.type = 'triangle'; osc.frequency.setValueAtTime(freq, now);
        g.gain.setValueAtTime(0.12, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
        osc.connect(g); g.connect(audioCtx.destination); osc.start(now); osc.stop(now + 0.36);
    });
};

function playRelayClick() {
    if (!audioCtx || !soundEnabled) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = 'square'; osc.frequency.setValueAtTime(950, now);
    g.gain.setValueAtTime(0.025, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(g); g.connect(audioCtx.destination); osc.start(now); osc.stop(now + 0.03);
}

function playCashSound() {
    if (!audioCtx || !soundEnabled) return;
    const now = audioCtx.currentTime;
    [523, 659, 784].forEach((f, idx) => {
        const o = audioCtx.createOscillator(), g = audioCtx.createGain();
        o.type = 'sine'; o.frequency.setValueAtTime(f, now + idx * 0.08);
        g.gain.setValueAtTime(0.12, now + idx * 0.08); g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.25);
        o.connect(g); g.connect(audioCtx.destination); o.start(now + idx * 0.08); o.stop(now + idx * 0.08 + 0.26);
    });
}

function showToast(text, isGood = false) {
    const el = document.getElementById('toast-alert');
    if (!el) return;
    el.textContent = text;
    el.style.background = isGood ? 'rgba(22, 163, 74, 0.92)' : 'rgba(220, 38, 38, 0.92)';
    el.style.display = 'block';
    clearTimeout(el._timer);
    el._timer = setTimeout(() => { el.style.display = 'none'; }, 2800);
}
