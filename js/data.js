// 所有行程內容都在這裡。改行程只動這個檔案，改完執行 npm test。
// status：不寫＝已買、已訂或查過正本；tentative＝暫定；todo＝待確認

export const TRIP = { title: '苗場滑雪', start: '2027-02-19', end: '2027-02-25', rate: 0.21, checked: '2026-12-28' };
export const HOLIDAYS = ['2027-02-23']; // 平日遇到的日本國定假日，巴士走假日班表

export const CATS = { ski: '雪場', stay: '住宿', rent: '租雪具', shop: '買裝備', eat: '吃飯', spa: '溫泉', bus: '車站、巴士' };

export const PLACES = {
  slope: { map: 'naeba', cat: 'ski', name: '苗場滑雪場（雪道底）', short: '雪場', lat: 36.7953474, lon: 138.786228, note: '纜車、雪道出發的地方' },
  dorf: { map: 'naeba', cat: 'ski', minor: true, name: 'ドルフ（官方租借、商店）', short: '官方租借', lat: 36.795102, lon: 138.7850776, note: '官方租借一天 ¥7,500，只收網路預約' },
  busPrince: { map: 'naeba', cat: 'bus', name: '苗場王子飯店前（巴士站）', short: '王子飯店前', lat: 36.7919947, lon: 138.784672, note: '2/20 在這裡下車，2/24 從這裡上車' },
  busAsagai: { map: 'naeba', cat: 'bus', name: '浅貝下（巴士站）', short: '浅貝下', lat: 36.7892333, lon: 138.7935072, note: '只有普通車會停' },
  yuzawa: { map: 'naeba', cat: 'bus', icon: 'train', name: '越後湯澤站', short: '越後湯澤站', lat: 36.9359839, lon: 138.8096335, note: '新幹線在這裡下車，站前轉巴士' },
  kinroku: { map: 'naeba', cat: 'rent', name: '金六イレブン PART.1（本店）', short: '金六', lat: 36.788859, lon: 138.793418, note: '只收現金，要帶證件', tel: '080-4322-3726', ja: '金六イレブン PART.1（本店）', addr: '新潟県南魚沼郡湯沢町三国123' },
  tomiyaRental: { map: 'naeba', cat: 'rent', minor: true, name: 'TOMIYA RENTAL', lat: 36.7953131, lon: 138.7870327, note: '在 Tomiya 旁邊，價格沒查到' },
  hiuchi: { map: 'naeba', cat: 'spa', minor: true, name: '火打の湯（日帰りセンター）', short: '火打の湯', lat: 36.7956719, lon: 138.7848437, note: '付費泡湯，雪場旁邊' },
  yukisasa: { map: 'naeba', cat: 'spa', name: '雪ささの湯', short: '雪ささの湯', lat: 36.7887425, lon: 138.795375, note: '日歸溫泉。金六有優惠券' },
  musashi: { map: 'naeba', cat: 'stay', name: '苗場武藏賓館', short: '武藏', lat: 36.7909285, lon: 138.790294, note: '共用衛浴，不含餐。入住 15:00–23:00，退房 7:00–10:00，可以放雪具', tel: '025-789-2123', ja: '苗場ムサシ', addr: '新潟県南魚沼郡湯沢町三国222' },
  yamanoyu: { map: 'naeba', cat: 'stay', name: '苗場 山乃湯', short: '山乃湯', lat: 36.789829, lon: 138.7906465, note: '共用衛浴' },
  petit: { map: 'naeba', cat: 'stay', name: 'Petit Hotel 雪ッ子荘', short: 'Petit', lat: 36.7906698, lon: 138.7894683, note: '共用衛浴，到店付款' },
  tomiya: { map: 'naeba', cat: 'stay', name: 'View Resort Inn Tomiya', short: 'Tomiya', lat: 36.7955434, lon: 138.7871115, note: '離雪場最近' },
  torinojin: { map: 'naeba', cat: 'eat', name: '拉麺酒房 鶏の陣', lat: 36.7942002, lon: 138.7852038, note: '拉麵、居酒屋，近雪場' },
  mscafe: { map: 'naeba', cat: 'eat', name: 'M’s Cafe', lat: 36.7953896, lon: 138.7861087, note: '咖啡廳，雪場邊' },
  prince: { map: 'naeba', cat: 'eat', name: '苗場王子飯店內餐廳', lat: 36.7917645, lon: 138.7847504, note: '價格偏高' },
  kenji: { map: 'naeba', cat: 'eat', name: '焼肉けんじ', lat: 36.7896299, lon: 138.7890971, note: '燒肉' },
  wasabiya: { map: 'naeba', cat: 'eat', name: 'わさびや', lat: 36.7894069, lon: 138.7896227, note: '餐廳' },
  kinsen: { map: 'naeba', cat: 'eat', name: '居酒屋きんせん食事処', lat: 36.7900391, lon: 138.7911801, note: '居酒屋，離武藏近' },
  kotaruko: { map: 'naeba', cat: 'eat', name: '小樽子', lat: 36.7891675, lon: 138.7914905, note: '餐廳' },
  shirakaba: { map: 'naeba', cat: 'eat', name: '旨味処 しらかば', lat: 36.7884566, lon: 138.7947979, note: '餐廳' },
  takenoko: { map: 'naeba', cat: 'eat', name: '釜めし 筍', lat: 36.7882028, lon: 138.7952577, note: '居酒屋、釜飯' },
  toukichi: { map: 'naeba', cat: 'eat', name: '焼肉とうきち', lat: 36.7885261, lon: 138.7939635, note: '燒肉' },
  wakaki: { map: 'naeba', cat: 'eat', name: '若木食堂', lat: 36.7873602, lon: 138.796231, note: '拉麵、食堂' },

  kazusaya: { map: 'tokyo', cat: 'stay', name: 'Hotel Kazusaya（日本橋）', short: 'Kazusaya', lat: 35.68972, lon: 139.7746, note: '雙床、私人衛浴。離小傳馬町站近', tel: '03-3241-1045', ja: 'ホテルかずさや', addr: '東京都中央区日本橋本町4-7-15' },
  tosei: { map: 'tokyo', cat: 'stay', name: 'Tosei Hotel Cocone 上野御徒町', short: 'Tosei Cocone', lat: 35.70645, lon: 139.77315, note: '雙床、私人衛浴' },
  villa: { map: 'tokyo', cat: 'stay', name: 'Villa Fontaine 東京上野御徒町', short: 'Villa Fontaine', lat: 35.7054, lon: 139.7818, note: '雙床、私人衛浴', tel: '03-5833-5550', ja: 'ヴィラフォンテーヌ東京上野御徒町', addr: '東京都台東区小島2-4-4' },
  lio: { map: 'tokyo', cat: 'stay', name: 'LIO HOTEL 東京日暮里', short: 'LIO', lat: 35.73147, lon: 139.7685, note: '雙床、附陽台' },
  victoria: { map: 'tokyo', cat: 'shop', name: 'Victoria 御茶ノ水本店', short: 'Victoria', lat: 35.694909, lon: 139.762531, note: '滑雪、單板用品。平日和週六 11:00–20:00，可免稅', tel: '03-3295-2955' },
  uniqlo: { map: 'tokyo', cat: 'shop', name: 'UNIQLO 御徒町店', short: 'UNIQLO', lat: 35.7073638, lon: 139.774273, note: '每天 10:00–21:00，可免稅。御徒町站旁邊', tel: '050-3096-4811', ja: 'ユニクロ 御徒町店', addr: '東京都台東区上野3-27-12 御徒町吉池本店ビル' },
  ueno: { map: 'tokyo', cat: 'bus', icon: 'train', name: '上野站', short: '上野', lat: 35.71378, lon: 139.77732, note: '新幹線到越後湯澤從這裡搭' },
  keisei: { map: 'tokyo', cat: 'bus', icon: 'train', name: '京成上野站', short: '京成上野', lat: 35.7109, lon: 139.7735, note: 'Skyliner 終點站' },
  okachimachi: { map: 'tokyo', cat: 'bus', icon: 'train', name: '御徒町站', short: '御徒町', lat: 35.70746, lon: 139.7745, note: 'JR 山手線、京濱東北線' },
  nippori: { map: 'tokyo', cat: 'bus', icon: 'train', name: '日暮里站', short: '日暮里', lat: 35.72806, lon: 139.7708, note: 'Skyliner 停靠' },
  akihabara: { map: 'tokyo', cat: 'bus', icon: 'train', name: '秋葉原站', short: '秋葉原', lat: 35.69834, lon: 139.77312, note: 'JR、日比谷線' },
  tokyo: { map: 'tokyo', cat: 'bus', icon: 'train', name: '東京站', short: '東京', lat: 35.68124, lon: 139.76712, note: '新幹線、JR 各線' },
  kodenma: { map: 'tokyo', cat: 'bus', icon: 'train', name: '小傳馬町站', short: '小傳馬町', lat: 35.69011, lon: 139.77795, note: '日比谷線，走到 Kazusaya 約 5 分' },
};

// 換飯店：把 place 改成上面的代號就好，行程、地圖、交通住宿會一起變
export const STAYS = [
  { from: '2027-02-19', to: '2027-02-20', place: 'kazusaya', status: 'tentative' },
  { from: '2027-02-20', to: '2027-02-24', place: 'musashi', status: 'tentative' },
  { from: '2027-02-24', to: '2027-02-25', place: 'villa', status: 'tentative' },
];

// 南越後交通 2026/12/11 改正。只放會搭的和後備的班次
export const BUSES = {
  up: {
    table: 'holiday', from: '越後湯澤站', to: '苗場王子飯店前', fare: 700,
    runs: [
      { dep: '14:15', arr: '15:00', type: '急行' },
      { dep: '14:25', arr: '15:03', type: '普通' },
      { dep: '15:30', arr: '16:08', type: '普通' },
      { dep: '16:45', arr: '17:23', type: '普通' },
      { dep: '17:15', arr: '17:53', type: '普通' },
      { dep: '18:40', arr: '19:18', type: '普通' },
    ],
  },
  down: {
    table: 'weekday', from: '苗場王子飯店前', to: '越後湯澤站', fare: 700,
    runs: [
      { dep: '14:15', arr: '14:58', type: '普通' },
      { dep: '16:10', arr: '16:55', type: '急行' },
      { dep: '16:35', arr: '17:20', type: '急行' },
      { dep: '16:50', arr: '17:33', type: '普通' },
    ],
  },
};
export const BUS_PDF = 'https://www.minamiechigo.co.jp/pdf/news/skibus-jikokuhyo.pdf';

// 出發前要買的，出發前顯示在行程頁最上面，打勾就劃掉。by 是建議最晚哪天買（自己抓的，不是官方期限）
export const BUYS = [
  { by: '2027-02-12', what: '安達旅平險', note: '加買海外旅遊不便險，兩個人要各自投保。生效時間填出門的時間，最晚出發前 1 小時買完。官方寫專業滑雪不賠，一般滑雪賠不賠先打 0800-656-068 問', link: { name: '去投保', url: 'https://www.chubbtravelinsurance.com.tw/cti/tw-zh/home.html' } },
  { by: '2027-02-17', what: 'JCB 日本 eSIM，7 天吃到飽', note: '在 MyJapan+ by JCB App 註冊時一起買，¥1,830。要用台灣發行的 JCB 卡和能收簡訊的台灣門號。先買好、裝好，兌換碼到日本再輸入', link: { name: '看說明', url: 'https://www.specialoffers.jcb/zh-tw/myjapan-app/' } },
];

// ドラゴンドラ停駛時，改搭巴士去神樂。南越後交通 2026/12/11 改正，只放早上去、下午回的班次
export const BACKUP = {
  from: '苗場王子飯店前', to: 'かぐら三俣スキー場前',
  steps: [
    { what: '先看神樂有沒有開', note: '風大時神樂也可能停', link: { name: '神樂纜車', url: 'https://www.princehotels.co.jp/ski/kagura/winter/lift/' } },
    { what: '有開，就搭巴士去かぐら三俣', note: '在苗場王子飯店前上車' },
  ],
  fare: { what: '車資', note: '今年的票價，還有憑雪票能不能免費，都還沒查到。上車前先問', status: 'todo' },
  tables: {
    holiday: {
      pdf: 'https://www.minamiechigo.co.jp/pdf/muikamachi/jikoku/holiday/crystalR8-12-all-h.pdf',
      go: [
        { dep: '08:35', arr: '08:59', type: '急行' },
        { dep: '09:00', arr: '09:19', type: '普通' },
        { dep: '09:25', arr: '09:44', type: '普通' },
        { dep: '09:35', arr: '09:59', type: '急行' },
        { dep: '10:10', arr: '10:34', type: '急行' },
        { dep: '10:45', arr: '11:04', type: '普通' },
      ],
      back: [
        { dep: '15:33', arr: '16:00', type: '急行' },
        { dep: '15:48', arr: '16:08', type: '普通' },
        { dep: '15:58', arr: '16:25', type: '急行' },
        { dep: '16:43', arr: '17:10', type: '急行' },
        { dep: '17:03', arr: '17:23', type: '普通' },
        { dep: '17:33', arr: '17:53', type: '普通' },
        { dep: '18:58', arr: '19:18', type: '普通' },
      ],
    },
    weekday: {
      pdf: 'https://www.minamiechigo.co.jp/pdf/muikamachi/jikoku/weekday/crystalR8-12-all-w.pdf',
      go: [
        { dep: '09:25', arr: '09:44', type: '普通' },
        { dep: '09:35', arr: '09:59', type: '急行' },
        { dep: '10:10', arr: '10:34', type: '急行' },
        { dep: '10:45', arr: '11:04', type: '普通' },
      ],
      back: [
        { dep: '15:33', arr: '16:00', type: '急行' },
        { dep: '15:48', arr: '16:08', type: '普通' },
        { dep: '15:58', arr: '16:25', type: '急行' },
        { dep: '17:33', arr: '17:53', type: '普通' },
        { dep: '18:58', arr: '19:18', type: '普通' },
      ],
    },
  },
};

export const DAYS = [
  {
    date: '2027-02-19', title: '飛東京', area: 'tokyo',
    items: [
      { time: '14:25', at: '15:25', end: '18:30', kind: 'flight', what: '酷航 TR874　桃園 → 成田', note: '起飛是台灣時間，抵達是日本時間。照近期班表，要跟訂位紀錄核對', status: 'todo', papers: ['out'] },
      { when: '入境後', kind: 'do', what: '開通 JCB eSIM', note: '輸入兌換碼就開始算 7 天，再把行動數據切到 Japan SIM' },
      { when: '入境後', kind: 'train', what: 'Skyliner　成田 → 京成上野', note: '來回票已買，約 45 分', place: 'keisei', papers: ['vjw', 'skyliner'] },
      { when: '晚上', kind: 'do', what: '買日本落地保險', note: '東京海上，今天就要買：隔天 0:00 才生效，明天開始才有保障。保到 2/25 是 6 天 ¥3,820，滑雪受傷也賠。人在日本才能買，入境第 5 天截止', link: { name: '去投保', url: 'https://tokiomarinenichido.jp/zh-hant/china2/' } },
    ],
  },
  {
    date: '2027-02-20', title: '買裝備、到苗場', area: 'naeba',
    items: [
      { when: '早上', kind: 'do', what: '行李寄放在上野站', place: 'ueno' },
      { time: '11:00', kind: 'do', what: '御茶水買護甲、手套、安全帽', note: '先去 Victoria，11:00 開門。12:45 離開店裡，最晚 13:00。到上野拿行李、上車約要 50 分', place: 'victoria' },
      { time: '13:46', end: '14:56', kind: 'train', what: '新幹線 とき 323　上野 → 越後湯澤', note: '訂指定席，¥6,690。1/20 台灣早上 9:00 開賣。早點逛完可搭 12:46，沒趕上搭 14:46 或 15:46。訂票前再核對時刻', place: 'ueno', status: 'todo' },
      { time: '14:56', kind: 'food', what: '站前買晚餐、零食', place: 'yuzawa' },
      { time: '15:30', end: '16:08', kind: 'bus', bus: 'up', what: '巴士　越後湯澤 → 苗場', note: '¥700，可以刷卡。車上不能換開大鈔', place: 'yuzawa' },
      { when: '傍晚', kind: 'do', what: '金六租雪具', note: '只收現金，要帶證件。來不及就 2/21 早上租', place: 'kinroku' },
    ],
  },
  {
    date: '2027-02-21', title: '滑雪第一天', area: 'naeba', ski: true, note: '週日，人比平日多',
    items: [{ when: '全天', kind: 'ski', what: '滑雪', place: 'slope' }],
  },
  {
    date: '2027-02-22', title: '滑雪第二天', area: 'naeba', ski: true, note: '平日，三天裡人應該最少',
    items: [{ when: '全天', kind: 'ski', what: '滑雪', place: 'slope' }],
  },
  {
    date: '2027-02-23', title: '滑雪第三天', area: 'naeba', ski: true, note: '日本國定假日，人比較多',
    items: [
      { when: '全天', kind: 'ski', what: '滑雪', place: 'slope' },
      { when: '滑完', kind: 'do', what: '還雪具、收行李', note: '還的時間要跟金六確認', place: 'kinroku', status: 'todo' },
    ],
  },
  {
    date: '2027-02-24', title: '苗場回上野、逛 UNIQLO', area: 'naeba',
    items: [
      { when: '上午', kind: 'ski', what: '想滑的話可以再滑半天', note: '雪票和雪具都要另外加', place: 'slope' },
      { time: '14:15', end: '14:58', kind: 'bus', bus: 'down', what: '巴士　苗場 → 越後湯澤', note: '¥700，可以刷卡', place: 'busPrince' },
      { time: '15:12', end: '16:22', kind: 'train', what: '新幹線　越後湯澤 → 上野', place: 'yuzawa' },
      { when: '晚上', kind: 'do', what: '逛 UNIQLO 御徒町店', note: '先回飯店放行李，大約 17:30 到。開到 21:00。帶護照，免稅品隔天要帶到機場辦退稅', place: 'uniqlo', status: 'tentative' },
    ],
  },
  {
    date: '2027-02-25', title: '回高雄', area: 'tokyo',
    items: [
      { when: '早上', kind: 'train', what: 'Skyliner　京成上野 → 成田', note: '來回票已買。國際線建議提早 2 小時到機場', place: 'keisei', papers: ['skyliner'] },
      { time: '13:00', end: '16:40', kind: 'flight', what: '虎航 IT281　成田 → 高雄', note: '起飛是日本時間，抵達是台灣時間。照近期週四班表，要跟訂位紀錄核對', status: 'todo', papers: ['back'] },
    ],
  },
];

export const SKI = {
  ticket: { what: 'Mt.Naeba 1 日券，每人 3 張', note: '兩人的都買好了。一人一天一張，苗場和神樂都能滑。兌換方式出發前確認', status: 'todo', papers: ['lift'] },
  night: { what: '夜滑', note: '17:00–20:30，開到 2027/3/21，天候差會停。1 日券能不能滑夜場還沒確認', status: 'tentative' },
  gondola: { what: 'ドラゴンドラ（往神樂）', note: 'Mt.Naeba 1 日券可以搭，開到 2027/3/22，強風會停。時間約 8:15–14:30，下行末班 15:30（非官方網站，以現場為準）' },
  lesson: { date: null, what: '教練課一天', note: '哪一天、找誰還沒決定', status: 'todo' },
  rental: { place: 'kinroku', what: '金六イレブン', lines: ['單板加雪靴一天 ¥3,500', '安全帽一天 ¥1,500', '雪靴 29 cm 以上一天加 ¥500', '只收現金，要帶證件'] },
  links: [
    { name: '雪況、雪道圖', url: 'https://www.princehotels.co.jp/ski/naeba/winter/coursemap/' },
    { name: '即時攝影機', url: 'https://www.princehotels.co.jp/ski/naeba/livecamera/' },
    { name: '苗場官網', url: 'https://www.princehotels.co.jp/ski/naeba/' },
    { name: '神樂官網', url: 'https://www.princehotels.co.jp/ski/kagura/' },
    { name: '金六價目表', url: 'https://kin611.com/rental/price/' },
  ],
};

export const CONTACTS = [
  { name: '救護車、火災', tel: '119' },
  { name: '警察', tel: '110' },
  { name: '苗場滑雪場', tel: '025-789-4117', note: '8:00–17:00，夜滑期間到 20:30' },
  { name: '苗場王子大飯店', tel: '025-789-2211' },
  { name: '金六イレブン（中文）', tel: '080-4322-3726' },
  { name: '南越後交通 湯澤營業所', tel: '025-784-3321' },
  { name: '離雪場最近的診所', status: 'todo' },
  { name: '安達海外急難救助', tel: '+886-2-2326-6758', note: '24 小時' },
  { name: '駐日代表處急難救助', tel: '080-1009-7179', note: '只限急難。另一支 080-1009-7436' },
];

// 票券夾的格子。圖片只存在手機裡，這裡只有名稱。行程項目用 papers: ['代號'] 連過來
export const PAPERS = [
  { id: 'vjw', name: 'Visit Japan Web', note: '入境和海關的 QR Code' },
  { id: 'out', name: '去程登機證', note: '2/19 桃園 → 成田' },
  { id: 'back', name: '回程登機證', note: '2/25 成田 → 高雄' },
  { id: 'skyliner', name: 'Skyliner', note: '來回票或兌換憑證' },
  { id: 'lift', name: '雪票', note: '兌換憑證或 QR Code' },
  { id: 'stay', name: '訂房確認', note: '三個住宿都可以放這裡' },
  { id: 'safe', name: '旅遊保險', note: '保單和理賠電話' },
  { id: 'etc', name: '其他' },
];

// 放大給對方看的日文。地址卡由 STAYS 和 PLACES 的 ja、addr 自動產生
export const PHRASES = [
  { id: 'help', name: '求助', items: [
    { ja: 'けがをしました。救急車を呼んでください。', zh: '我受傷了，請叫救護車。' },
    { ja: '動けません。スキーパトロールを呼んでください。', zh: '我動不了，請叫滑雪巡邏隊。' },
    { ja: '頭を打ちました。病院に行きたいです。', zh: '我撞到頭了，想去醫院。' },
    { ja: '中国語か英語が話せる人はいますか？', zh: '有人會說中文或英文嗎？' },
  ] },
  { id: 'rent', name: '租雪具', items: [
    { ja: 'スノーボードとブーツを借りたいです。', zh: '我想租單板和雪靴。' },
    { ja: 'ヘルメットも借りたいです。', zh: '我也想租安全帽。' },
    { ja: 'ブーツを試着してもいいですか？', zh: '可以試穿雪靴嗎？' },
    { ja: 'ブーツがきついです。大きいサイズに替えてください。', zh: '雪靴太緊，請換大一點的。' },
    { ja: 'レギュラーです。左足が前です。', zh: '我是 Regular，左腳在前。' },
    { ja: 'グーフィーです。右足が前です。', zh: '我是 Goofy，右腳在前。' },
    { ja: 'いつまでに返せばいいですか？', zh: '最晚什麼時候要還？' },
  ] },
  { id: 'ride', name: '搭車', items: [
    { ja: 'このバスは「苗場プリンスホテル前」に行きますか？', zh: '這班巴士到苗場王子飯店前嗎？' },
    { ja: 'このバスは越後湯沢駅に行きますか？', zh: '這班巴士到越後湯澤站嗎？' },
  ] },
];

// Claude 的即時翻譯不能嵌進網頁，只能開 Claude 並帶入這句話：請開啟即時翻譯，幫我和說日文的人對話。我說中文。
export const TALK = 'https://claude.ai/new?q=%E8%AB%8B%E9%96%8B%E5%95%9F%E5%8D%B3%E6%99%82%E7%BF%BB%E8%AD%AF%EF%BC%8C%E5%B9%AB%E6%88%91%E5%92%8C%E8%AA%AA%E6%97%A5%E6%96%87%E7%9A%84%E4%BA%BA%E5%B0%8D%E8%A9%B1%E3%80%82%E6%88%91%E8%AA%AA%E4%B8%AD%E6%96%87%E3%80%82';

// 記帳的付款方式，id 會存進紀錄，不要改
export const PAYS = [
  { id: 'cash', name: '現金' },
  { id: 'ic', name: '交通卡' },
  { id: 'card', name: '信用卡' },
];
export const PAY_TIP = '金六只收現金。刷卡時選日圓結帳';

export const CHECKLIST = [
  { id: 'own', name: '自己帶', items: ['護照', '雪衣、雪褲', '護目鏡', '保暖內層、雪襪', '日圓現金（金六只收現金）', '信用卡', '充電器、行動電源', '防曬、護唇膏', '常備藥'] },
  { id: 'rent', name: '現場租', items: ['雪板', '雪靴'] },
  { id: 'buy', name: '要買', items: ['護甲（2/20 御茶水）', '手套（2/20 御茶水）', '安全帽（2/20 御茶水）', '暖暖包', '零食（越後湯澤站前）'] },
];

// 出門前檢查：ski 滑雪日；leave 退房日（STAYS 的 to 那天）
export const PACK = {
  ski: ['雪票', '手套', '護目鏡', '安全帽', '房卡', '手機', '現金', '信用卡', '暖暖包'],
  leave: ['護照', '錢包', '充電器', '行動電源', '常備藥', '雪衣褲', '手套', '護目鏡'],
};

// 在東京會搭的電車，顯示在地圖分頁的「東京地鐵」。line 是 metro-data.js 的代號，站名照現場看板寫，站數自動算。
// stay：只有住那間飯店才用得到，換飯店要重寫。fare 是一個人刷交通卡的票價。toward 是月台看板上的方向，see 是地圖上要一起看到的站
export const RAILS = [
  { id: 'in', date: '2027-02-19', when: '晚上', stay: 'kazusaya', what: '京成上野 → Kazusaya', fare: 178,
    legs: [{ line: 'H', from: '上野', to: '小伝馬町', toward: '中目黒' }],
    see: '京成上野', before: '出京成上野站，走到日比谷線上野站', after: '走路約 5 分到飯店' },
  { id: 'bags', date: '2027-02-20', when: '早上', stay: 'kazusaya', what: 'Kazusaya → 上野', fare: 178,
    legs: [{ line: 'H', from: '小伝馬町', to: '上野', toward: '北千住' }],
    after: '到上野站寄放行李' },
  { id: 'shop', date: '2027-02-20', when: '11:00 前', what: '上野 → 御茶水 Victoria', fare: 155,
    legs: [{ line: 'JY', from: '上野', to: '秋葉原', toward: '東京、品川' }, { line: 'JB', from: '秋葉原', to: '御茶ノ水', toward: '新宿、中野' }],
    after: '走路約 8 分到 Victoria' },
  { id: 'back', date: '2027-02-20', when: '逛完', what: '御茶水 → 上野', fare: 155,
    legs: [{ line: 'JB', from: '御茶ノ水', to: '秋葉原', toward: '千葉' }, { line: 'JY', from: '秋葉原', to: '上野', toward: '上野、池袋' }],
    after: '拿行李，轉新幹線' },
  { id: 'hotel', date: '2027-02-24', when: '傍晚', stay: 'villa', what: '上野 → Villa Fontaine', fare: 155,
    legs: [{ line: 'JY', from: '上野', to: '御徒町', toward: '東京、品川' }],
    after: '從北口走路約 10 分到飯店。UNIQLO 就在御徒町站旁邊' },
  { id: 'out', date: '2027-02-25', when: '早上', stay: 'villa', what: 'Villa Fontaine → 京成上野', fare: 178,
    legs: [{ line: 'E', from: '新御徒町', to: '上野御徒町', toward: '飯田橋、都庁前' }],
    see: '京成上野', before: '飯店走路約 3 分到新御徒町站 A2 出口', after: '走到京成上野站，直線約 400 公尺，接 Skyliner' },
];
export const RAIL_LINKS = [
  { name: '官方地鐵路線圖', url: 'https://www.tokyometro.jp/en/subwaymap/index.html' },
  { name: '各種語言版本', url: 'https://www.gotokyo.org/tc/plan/getting-around/subways/index.html' },
];

export const MAPS = {
  naeba: {
    title: '苗場', img: 'assets/base_osm.jpg', bounds: { w: 138.745, e: 138.835, s: 36.775, n: 36.965 },
    detail: { img: 'assets/village_osm.jpg', bounds: { w: 138.7795, e: 138.8015, s: 36.7835, n: 36.7995 } },
    home: { lat: 36.7917, lon: 138.7903, zoom: 2.06 }, near: 1.6, minorFrom: 5, pickZoom: 6, max: 28,
    hubs: ['slope', 'busPrince', 'busAsagai'], always: ['slope', 'busPrince', 'yuzawa'],
  },
  tokyo: {
    title: '東京上野', img: 'assets/tokyo_osm.jpg', bounds: { w: 139.748, e: 139.798, s: 35.672, n: 35.74 },
    home: { lat: 35.701, lon: 139.777, zoom: 0.74 }, near: 0, minorFrom: 0, pickZoom: 1.6, max: 6,
    hubs: ['ueno', 'keisei', 'nippori'], always: [],
  },
};
