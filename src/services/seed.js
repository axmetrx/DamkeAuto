// Предзаполненные демо-данные: 6 реальных для рынка Бишкека автомобилей + 2 заявки.
import { DAY } from '../utils/format.js';

const ago = (days) => new Date(Date.now() - days * DAY).toISOString();

// Демо-фото лежат в public/cars (Wikimedia Commons, авторы — public/cars/credits.html).
// Перед запуском замените их снимками своих машин через админку.
const photos = (key) => [1, 2, 3].map((n) => ({ src: `cars/${key}-${n}.jpg`, watermarked: false }));

export function buildSeedCars() {
  return [
    {
      id: 'camry-70-2019',
      brand: 'Toyota', model: 'Camry 70', year: 2019,
      engine: 2.5, fuel: 'Бензин', transmission: 'Автомат', drive: 'Передний',
      body: 'Седан', color: 'Белый перламутр', steering: 'Левый', mileage: 98000,
      price: 21500, ownerPrice: 20500, status: 'sale',
      deal: { cash: true, exchange: true, credit: true }, urgent: false,
      reelUrl: '', demoVideo: true,
      photos: photos('c70'),
      comment: {
        body: 'Родной окрас по кругу, кроме заднего бампера (подкрас после парковки). Толщиномер покажем на месте.',
        engine: 'Двигатель и коробка в отличном состоянии, масло не берёт. ТО у официального дилера каждые 10 000 км.',
        legal: 'Учёт КР, один хозяин, без залогов и ограничений. Генеральная доверенность не нужна — оформление напрямую.',
        general: 'Ухоженная «семидесятка» для семьи: тихая, экономичная, без вложений.',
      },
      owner: { name: 'Нурлан', phone: '996555112233' },
      createdAt: ago(12), updatedAt: ago(2), soldAt: null,
    },
    {
      id: 'kia-k5-2021',
      brand: 'Kia', model: 'K5', year: 2021,
      engine: 2.0, fuel: 'Газ / бензин', transmission: 'Автомат', drive: 'Передний',
      body: 'Седан', color: 'Серый графит', steering: 'Левый', mileage: 74000,
      price: 17800, ownerPrice: 17000, status: 'reserved',
      deal: { cash: true, exchange: false, credit: true }, urgent: false,
      reelUrl: '', demoVideo: true,
      photos: photos('k5'),
      comment: {
        body: 'Кузов без ДТП, пара сколов на капоте. Салон чистый, кожа без потёртостей.',
        engine: 'Заводское ГБО (LPI), расход газа ~10 л/100 км. Мотор работает ровно.',
        legal: 'Учёт КР с 2022 года, документы в порядке, проверено по базе.',
        general: 'Экономичный седан на газу — отличный вариант для города и такси-комфорт.',
      },
      owner: { name: 'Айбек', phone: '996700445566' },
      createdAt: ago(20), updatedAt: ago(1), soldAt: null,
    },
    {
      id: 'sonata-dn8-2020',
      brand: 'Hyundai', model: 'Sonata DN8', year: 2020,
      engine: 2.0, fuel: 'Газ / бензин', transmission: 'Автомат', drive: 'Передний',
      body: 'Седан', color: 'Белый', steering: 'Левый', mileage: 120000,
      price: 15900, ownerPrice: 15200, status: 'sold',
      deal: { cash: true, exchange: true, credit: false }, urgent: false,
      reelUrl: '', demoVideo: true,
      photos: photos('dn8'),
      comment: {
        body: 'Перекрашено левое заднее крыло, остальное родное.',
        engine: 'Мотор и АКПП без замечаний, ГБО обслужено.',
        legal: 'Учёт КР, чистая.',
        general: 'Продана за 9 дней после выхода обзора.',
      },
      owner: { name: 'Эрмек', phone: '996772778899' },
      createdAt: ago(16), updatedAt: ago(4), soldAt: ago(4),
    },
    {
      id: 'lexus-rx350-2016',
      brand: 'Lexus', model: 'RX 350', year: 2016,
      engine: 3.5, fuel: 'Бензин', transmission: 'Автомат', drive: 'Полный',
      body: 'Кроссовер', color: 'Чёрный', steering: 'Левый', mileage: 142000,
      price: 33500, ownerPrice: 32000, status: 'sale',
      deal: { cash: true, exchange: true, credit: true }, urgent: false,
      reelUrl: '', demoVideo: true,
      photos: photos('rx'),
      comment: {
        body: 'Кузов в хорошем состоянии, полировка свежая. Мелкие следы эксплуатации на порогах.',
        engine: 'V6 3.5 работает идеально, подвеска перебрана полгода назад (чеки есть).',
        legal: 'Учёт КР, второй хозяин. Растаможка и все платежи пройдены.',
        general: 'Надёжный премиальный кроссовер для дороги на Иссык-Куль и в горы.',
      },
      owner: { name: 'Талант', phone: '996555998877' },
      createdAt: ago(8), updatedAt: ago(8), soldAt: null,
    },
    {
      id: 'honda-fit-2014',
      brand: 'Honda', model: 'Fit Hybrid', year: 2014,
      engine: 1.5, fuel: 'Гибрид', transmission: 'Робот', drive: 'Передний',
      body: 'Хэтчбек', color: 'Синий', steering: 'Правый', mileage: 165000,
      price: 7300, ownerPrice: 6900, status: 'sale',
      deal: { cash: true, exchange: true, credit: false }, urgent: true,
      reelUrl: '', demoVideo: false,
      photos: photos('fit'),
      comment: {
        body: 'Есть мелкие царапины, бампер подкрашен. Не бит по силовым элементам.',
        engine: 'Гибридная батарея проверена на сканере — в норме. Расход 4–5 л/100 км.',
        legal: 'Учёт КР, правый руль. Срочная продажа — хозяин уезжает.',
        general: 'Самый экономичный вариант для города. Торг у машины.',
      },
      owner: { name: 'Гулзат', phone: '996709334455' },
      createdAt: ago(3), updatedAt: ago(3), soldAt: null,
    },
    {
      id: 'lixiang-l7-2023',
      brand: 'LiXiang', model: 'L7 Pro', year: 2023,
      engine: 1.5, fuel: 'Гибрид (EREV)', transmission: 'Автомат', drive: 'Полный',
      body: 'Кроссовер', color: 'Серый металлик', steering: 'Левый', mileage: 38000,
      price: 36900, ownerPrice: 35500, status: 'sale',
      deal: { cash: true, exchange: false, credit: true }, urgent: false,
      reelUrl: '', demoVideo: true,
      photos: photos('l7'),
      comment: {
        body: 'Как новая: без окрасов, плёнка на передней части кузова.',
        engine: 'Батарея 100% ёмкости, запас хода на электричестве ~180 км. Русифицирован.',
        legal: 'Учёт КР, первый хозяин в КР, все документы на руках.',
        general: 'Семейный кроссовер с массажем, холодильником и пневмоподвеской.',
      },
      owner: { name: 'Азамат', phone: '996550667788' },
      createdAt: ago(15), updatedAt: ago(5), soldAt: null,
    },
  ];
}

export function buildSeedLeads() {
  return [
    {
      id: 'lead-demo-1',
      carName: 'Toyota Prius 30', year: 2012, price: 9500, mileage: 210000,
      tariff: 'commission', name: 'Бакыт', phone: '996777123123',
      comment: 'Машина в Бишкеке, могу пригнать в выходные.',
      status: 'new', createdAt: ago(0.2), carId: null,
    },
    {
      id: 'lead-demo-2',
      carName: 'Mercedes-Benz E 200', year: 2017, price: 26000, mileage: 96000,
      tariff: 'review', name: 'Алина', phone: '996555404040',
      comment: '',
      status: 'in_work', createdAt: ago(1.5), carId: null,
    },
  ];
}
