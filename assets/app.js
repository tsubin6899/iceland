const {trip, fallbackImage} = window.ICELAND_DATA;
const $ = (selector) => document.querySelector(selector);
const escapeHtml = (value='') => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[char]));
const emphasizeNote = (value='') => {
  const escaped = escapeHtml(value);
  return escaped.replace(/(務必|必備|注意|確認|建議|避免|不要|提前|封路|結冰|取消|危險|保險|護照|駕照|防水|保暖|現金|充電|藥品|備用)/g, '<strong class="note-em">$1</strong>');
};
const typeClass = (type, title='') => type === '交通' ? 'transport' : /餐|超市|採買/.test(`${type}${title}`) ? 'food' : '';
const fallbackAttr = fallbackImage ? ` onerror="this.onerror=null;this.src='${fallbackImage}'"` : '';
const flightMoment = (dateValue, timeValue) => {
  const date = String(dateValue || '').match(/\d{4}-\d{2}-\d{2}/)?.[0];
  const time = String(timeValue || '').match(/\d{1,2}:\d{2}/)?.[0];
  if (!date || !time) return NaN;
  return new Date(`${date}T${time.padStart(5, '0')}:00`).getTime();
};
const formatFlightDuration = (milliseconds) => {
  const minutes = Math.round(milliseconds / 60000);
  const hours = Math.floor(minutes / 60);
  return hours ? `${hours} 小時 ${minutes % 60} 分` : `${minutes} 分`;
};
const transferAfter = (flight, nextFlight) => {
  if (!nextFlight) return '';
  const arrival = flightMoment(flight.抵達日期, flight.降落時間);
  const departure = flightMoment(nextFlight.搭乘日期, nextFlight.起飛時間);
  const duration = departure - arrival;
  if (!Number.isFinite(duration) || duration < 0 || duration > 36 * 60 * 60 * 1000) return '';
  const airport = flight.抵達機場 || nextFlight.出發機場 || '轉機地';
  return `<aside class="flight-transfer"><span aria-hidden="true">↳</span><div><small>${escapeHtml(airport)}</small><strong>轉機／停留 ${formatFlightDuration(duration)}</strong></div></aside>`;
};
const droneLevel = value => ['prohibited','schedule','restricted','permission','general'].includes(value) ? value : 'general';
const droneSource = drone => drone && drone.sourceUrl ? `<a href="${escapeHtml(drone.sourceUrl)}" target="_blank" rel="noreferrer">${escapeHtml(drone.sourceLabel || '官方規定')}</a>` : '';
const droneInline = drone => !drone ? '' : `<aside class="drone-inline drone-inline--${droneLevel(drone.level)}"><div class="drone-inline__head"><span>空拍限制</span><strong>${escapeHtml(drone.label || '請確認')}</strong></div><p>${escapeHtml(drone.summary || '')}</p>${droneSource(drone)}</aside>`;
const droneAlert = drone => !drone ? '' : `<aside class="drone-alert drone-alert--${droneLevel(drone.level)}"><div class="drone-alert__head"><span>空拍限制</span><strong>${escapeHtml(drone.label || '請確認')}</strong></div><p>${escapeHtml(drone.summary || '')}</p><small>查核日期 ${escapeHtml(drone.checked || '')}</small>${droneSource(drone)}</aside>`;
const droneMini = drone => !drone ? '' : `<span class="drone-mini drone-mini--${droneLevel(drone.level)}">空拍：${escapeHtml(drone.label || '請確認')}</span>`;

const parkingInfo = (parking, expanded=false) => !parking ? '' : `<aside class="parking-info parking-info--${parking.level === 'official' ? 'official' : 'community'}" aria-label="停車與廁所資訊"><div class="parking-info__head"><strong>停車資訊</strong><span>${parking.level === 'official' ? '官方查證' : '群組回報・現場確認'}</span></div><p class="parking-info__price">${escapeHtml(parking.price)}</p><p>${escapeHtml(parking.method)}</p><details ${expanded ? 'open' : ''}><summary>繳費提醒、廁所與資料來源</summary><p>${escapeHtml(parking.note)}</p>${parking.toilet ? `<p><strong>廁所：</strong>${escapeHtml(parking.toilet)}</p>` : ''}<p class="parking-info__date">整理 ${escapeHtml(parking.checked)}${parking.level === 'official' ? '；費率已對照官方頁面' : '；尚未取得現行官方費表'}<br>群組回報 ${escapeHtml(parking.reported)}</p><div class="parking-info__sources">${parking.official ? `<a href="${escapeHtml(parking.official)}" target="_blank" rel="noopener noreferrer">官方費率／繳費</a>` : ''}<a href="${escapeHtml(parking.sourceUrl)}" target="_blank" rel="noopener noreferrer">群組表格對應列</a></div></details></aside>`;

const catalogFacts = catalog => !catalog ? '' : [['停留',catalog.stay],['攝影',catalog.photo],['停車',catalog.parking],['廁所',catalog.toilet],['推薦',catalog.rating]].filter(item => item[1]).map(item => `<span><small>${escapeHtml(item[0])}</small><strong>${escapeHtml(item[1])}</strong></span>`).join('');
const catalogSources = catalog => !catalog ? '' : (catalog.sources || []).map(source => `<a href="${escapeHtml(source.url || '#')}" target="_blank" rel="noreferrer">${escapeHtml(source.label || '總目錄來源')}</a>`).join('');
const catalogInline = catalog => !catalog ? '' : `<aside class="catalog-inline"><div class="catalog-inline__head"><strong>總目錄補充</strong><small>比對 ${escapeHtml(catalog.checked || '')}</small></div><div class="catalog-facts">${catalogFacts(catalog)}</div><p>${escapeHtml(catalog.advice || '')}</p>${catalog.facilities?.length ? `<p class="catalog-facilities"><strong>設施：</strong>${escapeHtml(catalog.facilities.join('、'))}</p>` : ''}<div class="catalog-sources">${catalogSources(catalog)}</div></aside>`;
const catalogAlert = catalog => !catalog ? '' : `<aside class="catalog-alert"><div class="catalog-alert__head"><span>冰島景點總目錄補充</span><small>比對日期 ${escapeHtml(catalog.checked || '')}</small></div><div class="catalog-facts">${catalogFacts(catalog)}</div><p>${escapeHtml(catalog.advice || '')}</p>${catalog.facilities?.length ? `<p class="catalog-facilities"><strong>現場設施：</strong>${escapeHtml(catalog.facilities.join('、'))}</p>` : ''}<div class="catalog-sources">${catalogSources(catalog)}</div></aside>`;
const catalogMini = catalog => !catalog ? '' : `<span class="catalog-mini">總目錄資料已整合</span>`;
const formatTwd = value => `$${Number(value || 0).toLocaleString('zh-TW', {maximumFractionDigits: 0})}`;
const formatStatMoney = value => `$${Number(value || 0).toLocaleString('zh-TW', {maximumFractionDigits: 0})}`;
const paymentStatusClass = (status = '') => {
  if (status === '已付款') return 'status-chip--paid';
  if (status === '已預訂未付款') return 'status-chip--booked';
  if (status === '未預訂未付款') return 'status-chip--planned';
  return 'status-chip--default';
};
const expensePalette = ['#2d6f89', '#b95039', '#287d72', '#bc8330', '#6f5aa8', '#c05a7b', '#4f7f45', '#5c7180', '#9b6542'];
const participantCount = Number(trip.expenses.participantCount || 1);
const knownTotal = Number(trip.expenses.personalTotal || 0) * participantCount;
const paidTotal = Number(trip.expenses.paidPersonalTotal || 0) * participantCount;
const pendingPersonal = Number(trip.expenses.bookedUnpaidPersonalTotal || 0) + Number(trip.expenses.plannedUnpaidPersonalTotal || 0);
const pendingTotal = pendingPersonal * participantCount;
const purchasedTicketTypes = (trip.expenses.categories || []).filter(item => Number(item.ticketQuantity || 0) > 0).length;
const dailyPersonal = trip.summary.dayCount ? Number(trip.expenses.personalTotal || 0) / Number(trip.summary.dayCount || 1) : 0;
const paidPercent = knownTotal ? `${(paidTotal / knownTotal * 100).toFixed(1)}% 已完成付款` : '尚未付款';
const droneMeta = trip.droneMeta || {};
const droneCounts = droneMeta.counts || {};
const droneStopCount = Number(droneCounts.prohibited || 0) + Number(droneCounts.schedule || 0);
document.querySelectorAll('[data-drone-overview]').forEach(node => {
  node.innerHTML = `<div class="drone-overview__head"><strong>空拍限制已逐點標註</strong><small>官方資料查核：${escapeHtml(droneMeta.checked || '')}</small></div><p>紅色代表休閒空拍禁止或你們排定時段禁飛；黃色為區域／時段管制；藍色須事前取得許可。所有地點仍須遵守目視飛行、最高 120 公尺、不得飛越群眾、禮讓載人航空器等一般規則。規定與臨時空域可能變更，起飛當日再查 <a href="${escapeHtml(droneMeta.mapUrl || '#')}" target="_blank" rel="noreferrer">Iceland Drone Map</a>。</p><div class="drone-legend"><span class="drone-chip drone-chip--prohibited">禁止／行程時段禁飛 ${droneStopCount}</span><span class="drone-chip drone-chip--restricted">區域／即時管制 ${Number(droneCounts.restricted || 0)}</span><span class="drone-chip drone-chip--permission">需事前同意 ${Number(droneCounts.permission || 0)}</span><span class="drone-chip drone-chip--general">一般規則 ${Number(droneCounts.general || 0)}</span></div>`;
});
const catalogMeta = trip.catalogMeta || {};
document.querySelectorAll('[data-catalog-overview]').forEach(node => {
  node.innerHTML = `<div><strong>冰島景點總目錄已整合</strong><small>比對日期 ${escapeHtml(catalogMeta.checked || '')}</small></div><p>本次行程有 <b>${Number(catalogMeta.placeCount || 0)}</b> 個停靠站與總目錄直接匹配，共引用 <b>${Number(catalogMeta.sourceCount || 0)}</b> 筆景點資料；每站可快速查看停留時間、攝影預留、停車、廁所、設施與實地建議。</p><a href="${escapeHtml(catalogMeta.databaseUrl || '#')}" target="_blank" rel="noreferrer">開啟 Notion 景點總目錄</a>`;
});
$('#stats').innerHTML = [
  {label:'目前已知總支出', value:formatStatMoney(knownTotal), note:'含交通、住宿、門票及寄放'},
  {label:'已付款', value:formatStatMoney(paidTotal), note:paidPercent, tone:'paid'},
  {label:'待付款', value:formatStatMoney(pendingTotal), note:`每人約 ${formatStatMoney(pendingPersonal)}`, tone:'due'},
  {label:'每人目前費用', value:formatStatMoney(trip.expenses.personalTotal), note:`平均每日約 ${formatStatMoney(dailyPersonal)}`},
  {label:'已購門票', value:`${purchasedTicketTypes} 項`, note:'藍冰洞・Reykjaböð・藍湖｜各 6 位'},
  {label:'內容手冊', value:`${trip.summary.attractionCount} 景點`, note:''}
].map(item => `<article class="stat${item.tone ? ` stat--${item.tone}` : ''}"><span>${item.label}</span><strong>${item.value}</strong>${item.note ? `<small>${item.note}</small>` : ''}</article>`).join('');

function barChart(items, options={}) {
  const rows = items.filter(item => Number(item.amount || 0) > 0);
  const max = Math.max(...rows.map(item => Number(item.amount || 0)), 1);
  const bars = rows.map((item, index) => {
    const share = Math.max(4, Number(item.amount || 0) / max * 100);
    const pct = trip.expenses.total ? `${Math.round(Number(item.amount || 0) / trip.expenses.total * 100)}%` : '';
    return `<article class="budget-bar budget-bar--${index % expensePalette.length}" style="--bar-size:${share.toFixed(2)}%"><div class="budget-bar__head"><span title="${escapeHtml(item.category)}">${escapeHtml(item.category)}</span><strong>${formatTwd(item.amount)}${options.percent ? `<small>${pct}</small>` : ''}</strong></div><div class="budget-bar__track"><i></i></div></article>`;
  }).join('');
  return `<div class="budget-bars" role="img" aria-label="${escapeHtml(options.label || '支出圖表')}">${bars}</div>`;
}

function pieSlice(cx, cy, radius, startAngle, endAngle) {
  const start = {
    x: cx + radius * Math.cos((startAngle - 90) * Math.PI / 180),
    y: cy + radius * Math.sin((startAngle - 90) * Math.PI / 180)
  };
  const end = {
    x: cx + radius * Math.cos((endAngle - 90) * Math.PI / 180),
    y: cy + radius * Math.sin((endAngle - 90) * Math.PI / 180)
  };
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)} Z`;
}

function pieChart(items) {
  const rows = items.filter(item => Number(item.amount || 0) > 0);
  const total = rows.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  if (!total) return '';
  let angle = 0;
  const slices = rows.map((item, index) => {
    const value = Number(item.amount || 0);
    const nextAngle = angle + value / total * 360;
    const path = pieSlice(120, 120, 92, angle, nextAngle);
    angle = nextAngle;
    return `<path d="${path}" fill="${expensePalette[index % expensePalette.length]}"></path>`;
  }).join('');
  const legend = rows.map((item, index) => {
    const percent = Math.round(Number(item.amount || 0) / total * 100);
    return `<li><span style="background:${expensePalette[index % expensePalette.length]}"></span><b>${escapeHtml(item.category)}</b><em>${percent}% · ${formatTwd(item.amount)}</em></li>`;
  }).join('');
  return `<div class="expense-pie-wrap"><svg class="expense-chart expense-pie" viewBox="0 0 240 240" role="img" aria-label="支出分類占比">${slices}<circle cx="120" cy="120" r="46" fill="#f8f8f3"></circle><text x="120" y="116" text-anchor="middle" font-size="18">${formatTwd(total)}</text><text class="muted" x="120" y="138" text-anchor="middle">分類合計</text></svg><ul class="expense-legend">${legend}</ul></div>`;
}

function renderExpenses() {
  const expenses = trip.expenses || {};
  const summary = $('#expenseSummary');
  if (!summary || !expenses.categories) return;
  summary.innerHTML = [
    ['分帳已付款', '$0', 'liveExpenseTotal'],
    ['個人結算合計', expenses.personalTotalDisplay],
    ['已付款/人', expenses.paidPersonalTotalDisplay],
    ['已預訂未付款/人', expenses.bookedUnpaidPersonalTotalDisplay],
    ['未預訂未付款/人', expenses.plannedUnpaidPersonalTotalDisplay]
  ].map(([label,value,id]) => `<article class="expense-kpi"><strong${id ? ` id="${id}"` : ''}>${value}</strong><span${id ? ' id="liveExpenseCount"' : ''}>${label}</span></article>`).join('');
  $('#categoryChart').innerHTML = pieChart(expenses.categoryBreakdown || expenses.categories);
  $('#personalChart').innerHTML = barChart(expenses.personalBreakdown, {personal: true, label: '個人經費估算'});
  const statusGrid = $('#paymentStatusGrid');
  if (statusGrid) {
    statusGrid.innerHTML = (expenses.paymentGroups || []).map(group => `<article class="payment-card"><div class="payment-card__head"><span>${escapeHtml(group.label)}</span><strong>${escapeHtml(group.amountDisplay || formatTwd(group.amount))}</strong><small>每人 ${escapeHtml(group.personalAmountDisplay || formatTwd(group.personalAmount))}</small></div><ul>${(group.items || []).map(item => `<li><b>${escapeHtml(item.category)}</b><span>${escapeHtml(item.amountDisplay || formatTwd(item.amount))}</span><em>${escapeHtml(item.note || item.source || '')}</em></li>`).join('')}</ul></article>`).join('');
  }
  $('#expenseTable').innerHTML = `<thead><tr><th>類別</th><th>狀態</th><th>金額</th><th>來源</th><th>備註</th></tr></thead><tbody>${expenses.categories.map(item => `<tr><td>${escapeHtml(item.category)}</td><td><span class="status-chip ${paymentStatusClass(item.status)}">${escapeHtml(item.status || '')}</span></td><td>${formatTwd(item.amount)}</td><td>${escapeHtml(item.source || '')}</td><td>${escapeHtml(item.note || '')}</td></tr>`).join('')}</tbody>`;
  $('#expenseSource').textContent = `資料來源：${(expenses.sources || []).join('、')}。Notion 個人結算＋停車／柴油／餐飲估算；估算項目為每人預算，尚未付款。`;
}
renderExpenses();

function liveExpenseRates(source={}) {
  return {
    EUR: Number(source.eurRate) || 35.2,
    USD: Number(source.usdRate) || 32,
    ISK: Number(source.iskRate) || 0.23,
    TWD: 1
  };
}

function liveExpenseAmount(expense, rates) {
  const amount = Number(expense && expense.amount || 0);
  const currency = expense && expense.currency || 'TWD';
  return amount * Number(rates[currency] || 1);
}

function renderLiveExpenseTotal(expenses, rates, sourceLabel) {
  const rows = Array.isArray(expenses) ? expenses : [];
  const total = rows.reduce((sum, expense) => sum + liveExpenseAmount(expense, rates), 0);
  const totalNode = $('#liveExpenseTotal');
  const countNode = $('#liveExpenseCount');
  if (totalNode) totalNode.textContent = formatTwd(total);
  if (countNode) countNode.textContent = `已付款帳本 · ${rows.length} 筆 · ${sourceLabel}`;
}

function readLocalExpenseBook() {
  try {
    const raw = localStorage.getItem('iceland-expense-app-v1') || localStorage.getItem('iceland-expense-app-v0');
    const state = raw ? JSON.parse(raw) : {};
    return {
      expenses: Array.isArray(state.expenses) ? state.expenses : [],
      rates: liveExpenseRates(state)
    };
  } catch (error) {
    return {expenses: [], rates: liveExpenseRates()};
  }
}

function startLiveExpenseSync() {
  const localBook = readLocalExpenseBook();
  renderLiveExpenseTotal(localBook.expenses, localBook.rates, '本機帳本');
  const settings = window.TRIP_EXPENSE_FIREBASE || {};
  if (!settings.enabled || !settings.config || !window.firebase) return;
  try {
    if (!window.firebase.apps.length) window.firebase.initializeApp(settings.config);
    const database = window.firebase.firestore();
    database.settings({experimentalAutoDetectLongPolling: true});
    const tripCode = localStorage.getItem('iceland-expense-trip-code') || settings.tripCode;
    if (!tripCode) return;
    const root = database.collection('tripExpenseBooks').doc(String(tripCode).trim().toUpperCase());
    let rates = localBook.rates;
    let cloudExpenses = null;
    const update = () => {
      if (cloudExpenses) renderLiveExpenseTotal(cloudExpenses, rates, '雲端同步');
    };
    root.collection('settings').doc('main').onSnapshot(doc => {
      if (doc.exists) rates = liveExpenseRates(doc.data() || {});
      update();
    });
    root.collection('expenses').onSnapshot(snapshot => {
      cloudExpenses = snapshot.docs.map(doc => doc.data() || {}).filter(expense => expense.deleted !== true);
      update();
    });
  } catch (error) {
    renderLiveExpenseTotal(localBook.expenses, localBook.rates, '本機帳本');
  }
}
startLiveExpenseSync();

const routeCities = [...new Set(trip.days.map(day => day.city).filter(Boolean))];
const route = $('#route');
if (route) route.innerHTML = routeCities.map(city => `<span>${city}</span>`).join('');

function getTripDayForDate(days, now = new Date()) {
  const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return days.find(day => day.items.some(item => String(item.日期 || '').slice(0, 10) === today));
}
const initialTripDay = getTripDayForDate(trip.days);
const initialTimelineFilter = initialTripDay?.day || '全部';
$('#dayFilters').innerHTML = ['全部', ...trip.days.map(day => day.day)].map((value, index) => {
  const day = trip.days.find(item => item.day === value);
  const label = value === '全部' ? '全部日期' : `${day.date}`;
  const sub = value === '全部' ? 'All Days' : day.day;
  return `<button class="${value === initialTimelineFilter ? 'active' : ''}" data-filter="${value}"><strong>${label}</strong><small>${sub}</small></button>`;
}).join('');

function renderTimeline(filter='全部') {
  $('#timelineList').innerHTML = trip.days.map(day => {
    if (filter !== '全部' && day.day !== filter) return '';
    const items = day.items;
    if (!items.length) return '';
    return `<article class="day"><div class="day__label"><strong>${day.day}</strong><span>${day.date}</span><small>${day.city || ''}</small></div><div class="day__items">${items.map(item => `<section class="event"><img class="event__image" src="${item.imageUrl || fallbackImage}" alt="${item.displayTitle || item.行程 || '行程照片'}" loading="lazy"${fallbackAttr}><time>${item.displayTime || ''}</time><span class="pill ${typeClass(item.性質,item.行程)}">${item.性質 || ''}</span><div><h3>${item.displayTitle || item.行程 || ''}</h3><p>${item.說明 || ''}</p>${item.冬季狀況 ? `<p><strong>冬季：</strong>${item.冬季狀況}</p>` : ''}${parkingInfo(item.parking)}${catalogInline(item.catalog)}${droneInline(item.drone)}</div>${item['Google Map位置'] ? `<a class="map" href="${item['Google Map位置']}" target="_blank" rel="noreferrer">Map</a>` : ''}</section>`).join('')}</div></article>`;
  }).join('');
}
renderTimeline(initialTimelineFilter);
document.querySelectorAll('#dayFilters button').forEach(button => button.addEventListener('click', () => {
  document.querySelectorAll('#dayFilters button').forEach(item => item.classList.remove('active'));
  button.classList.add('active');
  renderTimeline(button.dataset.filter);
}));

let routeMapInstance = null;
function renderRouteMap() {
  const node = $('#routeMap');
  const note = $('#routeMapNote');
  if (!node || routeMapInstance || !window.L) {
    if (note && !window.L) note.textContent = '地圖元件目前無法載入，請確認網路連線後再試。';
    return;
  }
  const places = trip.attractions.filter(item => Array.isArray(item.coordinates) && item.coordinates.length === 2);
  const stays = trip.hotels.filter(item => Array.isArray(item.coordinates) && item.coordinates.length === 2);
  if (!places.length && !stays.length) {
    if (note) note.textContent = '目前沒有可定位的行程景點。';
    return;
  }
  routeMapInstance = L.map(node, {scrollWheelZoom: false, zoomControl: true}).setView([64.85, -19.2], 6);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; OpenStreetMap contributors'
  }).addTo(routeMapInstance);
  const bounds = [];
  const route = [];
  places.forEach((place, index) => {
    const coords = place.coordinates;
    const marker = L.circleMarker(coords, {
      radius: 8,
      color: '#fffdf8',
      weight: 2,
      fillColor: ['#287d72', '#bc8330', '#6f5aa8', '#b95039'][index % 4],
      fillOpacity: 1
    }).addTo(routeMapInstance);
    marker.bindPopup(`<div class="map-popup"><small>${escapeHtml(place.day || '行程景點')} · ${escapeHtml(place.city || 'Iceland')}</small><strong>${escapeHtml(place.title)}</strong><a href="${escapeHtml(place.pageUrl)}">閱讀景點介紹 →</a></div>`);
    bounds.push(coords);
    route.push(coords);
  });
  stays.forEach((stay, index) => {
    const coords = stay.coordinates;
    const marker = L.marker(coords, {icon: L.divIcon({
      className: 'stay-map-marker',
      html: `<span>⌂</span><small>${index + 1}</small>`,
      iconSize: [30, 34],
      iconAnchor: [15, 30],
      popupAnchor: [0, -27]
    })}).addTo(routeMapInstance);
    marker.bindPopup(`<div class="map-popup map-popup--stay"><small>住宿 ${String(index + 1).padStart(2, '0')} · ${escapeHtml(stay.城市 || 'Iceland')}</small><strong>${escapeHtml(stay.飯店名稱 || '住宿安排')}</strong><span>${escapeHtml(stay.入住日期顯示 || '')} 入住 · ${escapeHtml(stay.退房日期顯示 || '')} 退房</span>${stay.mapLocationNote ? `<span>${escapeHtml(stay.mapLocationNote)}</span>` : ''}<a href="#stays">查看住宿安排 →</a>${stay['Google Map位置'] ? `<a href="${escapeHtml(stay['Google Map位置'])}" target="_blank" rel="noreferrer">依訂單地址導航</a>` : ''}</div>`);
    bounds.push(coords);
  });
  L.polyline(route, {color:'#287d72', weight:2, opacity:.45, dashArray:'5 7'}).addTo(routeMapInstance);
  routeMapInstance.fitBounds(bounds, {padding:[30, 30], maxZoom:8});
  if (note) note.textContent = `已標示 ${places.length} 處景點與 ${stays.length} 處住宿；圓點為景點、床鋪標記為住宿。地圖資料 © OpenStreetMap contributors。`;
}
renderRouteMap();

const tabLinks = document.querySelectorAll('.topbar a[data-tab]');
const pageTabs = document.querySelectorAll('.page-tab[data-tab]');
const tabPanels = document.querySelectorAll('.tab-panel');
function showTab(id, updateHash=true) {
  const target = document.getElementById(id) || document.getElementById('timeline');
  tabPanels.forEach(panel => panel.classList.toggle('active', panel === target));
  tabLinks.forEach(link => link.classList.toggle('active', link.dataset.tab === target.id));
  pageTabs.forEach(tab => {
    const active = tab.dataset.tab === target.id;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  if (updateHash) history.replaceState(null, '', `#${target.id}`);
  if (target.id === 'map' && routeMapInstance) window.setTimeout(() => routeMapInstance.invalidateSize(), 80);
  const pager = document.getElementById('section-pager');
  (pager || target).scrollIntoView({behavior: 'smooth', block: 'start'});
}
tabLinks.forEach(link => link.addEventListener('click', (event) => {
  event.preventDefault();
  showTab(link.dataset.tab);
}));
pageTabs.forEach(tab => tab.addEventListener('click', () => showTab(tab.dataset.tab)));
if (location.hash) {
  const requestedTab = location.hash.slice(1);
  if (document.getElementById(requestedTab)?.classList.contains('tab-panel')) {
    showTab(requestedTab, false);
  }
}

function openTodayItinerary() {
  showTab('timeline', false);
  requestAnimationFrame(() => {
    $('#dayFilters').scrollIntoView({behavior: 'instant', block: 'start'});
    $('#dayFilters button.active')?.scrollIntoView({behavior: 'instant', block: 'nearest', inline: 'center'});
    const headerHeight = $('.fixed-head')?.getBoundingClientRect().height || 0;
    window.scrollTo({top: $('#dayFilters').getBoundingClientRect().top + window.scrollY - headerHeight - 16, behavior: 'instant'});
  });
}
if (initialTripDay && (!location.hash || location.hash === '#timeline')) {
  if (document.readyState === 'complete') openTodayItinerary();
  else window.addEventListener('load', () => {
    if ($('#timeline').classList.contains('active')) openTodayItinerary();
  }, {once: true});
}

let lastHomeCalendarDate = new Date().toDateString();
function refreshTodayOnReturn() {
  if (document.hidden) return;
  const now = new Date();
  const today = now.toDateString();
  if (today === lastHomeCalendarDate) return;
  lastHomeCalendarDate = today;
  if (!$('#timeline').classList.contains('active')) return;
  const day = getTripDayForDate(trip.days, now);
  const filter = day?.day || '全部';
  document.querySelectorAll('#dayFilters button').forEach(button => button.classList.toggle('active', button.dataset.filter === filter));
  renderTimeline(filter);
  if (day) openTodayItinerary();
}
window.addEventListener('pageshow', refreshTodayOnReturn);
document.addEventListener('visibilitychange', refreshTodayOnReturn);

$('#stayGrid').innerHTML = trip.hotels.map((hotel, index) => `<article class="stay stay--${index % 4}"><div class="stay__image-wrap"><img class="stay__image" src="${hotel.imageUrl || fallbackImage}" alt="${escapeHtml(hotel.飯店名稱 || '住宿照片')}" loading="lazy"${fallbackAttr}><span class="stay__count">住宿 ${String(index + 1).padStart(2, '0')}</span></div><div class="stay__body"><p class="stay__eyebrow">${escapeHtml(hotel.城市 || '冰島住宿安排')}</p><h3>${escapeHtml(hotel.飯店名稱 || '住宿名稱未填')}</h3><div class="stay__dates"><span>入住</span><strong>${escapeHtml(hotel.入住日期顯示 || '')} ${escapeHtml(hotel.入住時間顯示 || '')}</strong><i>→</i><span>退房</span><strong>${escapeHtml(hotel.退房日期顯示 || '')} ${escapeHtml(hotel.退房時間顯示 || '')}</strong></div><p class="stay__address">${escapeHtml(hotel['住宿地址'] || '')}</p><div class="meta"><span>${escapeHtml(hotel.房型 || '房型未填')}</span><span>${escapeHtml(hotel.訂房平台 || '平台未填')}</span><span>${escapeHtml(hotel.金額顯示 || '')}</span><span>${escapeHtml(hotel['入住人數'] || '')}</span><span class="stay__payment">付款：${escapeHtml(hotel['付款／收款'] || (hotel.已付款 === 'Yes' ? '已付款' : '未付款'))}</span></div><div class="stay__details"><p class="stay__rules"><strong>取消／退款</strong>${escapeHtml(hotel['取消／退款規則'] || hotel.免費取消時間 || '依訂單條款')}</p>${hotel.額外說明 ? `<p><strong>補充</strong>${escapeHtml(hotel.額外說明)}</p>` : ''}${hotel['訂單編號'] ? `<p class="stay__booking"><strong>訂單編號</strong>${escapeHtml(hotel['訂單編號'])}</p>` : ''}</div>${hotel['Google Map位置'] ? `<a class="map stay__map" href="${hotel['Google Map位置']}" target="_blank" rel="noreferrer">查看 Google Map <span aria-hidden="true">↗</span></a>` : ''}</div></article>`).join('');

$('#notesList').innerHTML = trip.notes.map((note, index) => {
  const figure = note.image ? `<figure class="note-figure"><div class="note-figure-scroll"><a href="${escapeHtml(note.image)}" target="_blank" rel="noopener"><img src="${escapeHtml(note.image)}" alt="${escapeHtml(note.imageAlt || note.項目)}" loading="lazy" width="1000" height="590"></a></div><figcaption>原創流程示意圖・手機可橫向滑動，點圖放大。位置請以官方機場地圖為準。</figcaption></figure>` : '';
  const sources = (note.sources || []).map(source => `<a href="${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source.label)} ↗</a>`).join('');
  return `<article class="note-card note-card--${index % 4}${note.image ? ' note-card--illustrated' : ''}"><div class="note-card__head"><span>行前提醒 ${String(index + 1).padStart(2, '0')}</span><i aria-hidden="true"></i></div><h3>${escapeHtml(note.項目 || '行前提醒')}</h3><p>${emphasizeNote(note.備註內容 || '')}</p>${figure}${sources ? `<div class="note-sources">${sources}</div>` : ''}${note.checked ? `<small class="note-checked">查核：${escapeHtml(note.checked)}・2027 出發前請再次確認</small>` : ''}</article>`;
}).join('');

$('#flightList').innerHTML = trip.flights.map((flight, index) => `<div class="flight-leg flight-leg--${index % 4}"><article class="flight"><div class="flight__image-wrap"><img class="flight__image" src="${flight.imageUrl || fallbackImage}" alt="${flight.出發機場 || '航班'} 到 ${flight.抵達機場 || '目的地'}" loading="lazy"${fallbackAttr}><span>航段 ${String(index + 1).padStart(2, '0')}</span></div><div class="flight__info"><div class="flight__head"><span class="pill transport">${escapeHtml(flight.航空公司 || '航空公司')}</span><strong>${escapeHtml(flight.班機號碼 || '')}</strong></div><div class="flight__route"><div><small>出發</small><b>${escapeHtml(flight.出發機場 || '')}</b><time>${escapeHtml(flight.搭乘日期顯示 || '')} ${escapeHtml(flight.起飛時間顯示 || '')}</time></div><i aria-hidden="true">✈</i><div><small>抵達</small><b>${escapeHtml(flight.抵達機場 || '')}</b><time>${escapeHtml(flight.抵達日期顯示 || '')} ${escapeHtml(flight.降落時間顯示 || '')}</time></div></div><div class="flight__meta"><span>行李 ${escapeHtml(flight.行李重量 || '依訂單')}</span><span>${escapeHtml(flight.已付款顯示 || '') ? `付款：${escapeHtml(flight.已付款顯示)}` : ''}</span><span>${escapeHtml(flight.已預訂顯示 || '') ? `預訂：${escapeHtml(flight.已預訂顯示)}` : ''}</span></div></div></article>${transferAfter(flight, trip.flights[index + 1])}</div>`).join('');

function renderAttractions() {
  const filter = $('#spotFilter');
  const grid = $('#spotGrid');
  const reader = $('#spotReader');
  if (!filter || !grid || !reader) return;
  const regions = ['全部', ...trip.attractions.reduce((values, item) => {
    const region = item.city || '未分類';
    if (!values.includes(region)) values.push(region);
    return values;
  }, [])];
  let visible = trip.attractions;
  filter.innerHTML = regions.map((region, index) => `<button class="spot-button${index === 0 ? ' active' : ''}" data-region="${escapeHtml(region)}">${escapeHtml(region)}</button>`).join('');

  function openArticle(item, activeIndex) {
    if (!item) {
      reader.innerHTML = '';
      return;
    }
    const image = item.imageUrl || fallbackImage;
    const mapLink = item.map ? `<a class="map" href="${item.map}" target="_blank" rel="noreferrer">Google Map</a>` : '';
    const pageLink = item.pageUrl ? `<a class="map" href="${item.pageUrl}">開啟景點分頁</a>` : '';
    reader.innerHTML = `<figure class="spot-photo"><img loading="lazy" src="${image}" alt="${escapeHtml(item.title)}景點照片"${fallbackAttr}></figure><header class="reading-head"><p class="eyebrow">${escapeHtml(item.city || 'Iceland')}</p><h3>${escapeHtml(item.title)}</h3><span>${escapeHtml(item.day || '')} · ${escapeHtml(item.date || '')}</span></header>${parkingInfo(item.parking,true)}${droneAlert(item.drone)}${catalogAlert(item.catalog)}<div class="markdown">${item.fullHtml || `<section class="reading-block reading-block--supplement"><h2>補充資訊</h2><p>${escapeHtml(item.description || '')}</p></section>`}</div><div class="reader-actions">${pageLink}${mapLink}</div>`;
    grid.querySelectorAll('.spot-card').forEach((card, index) => card.classList.toggle('active', index === activeIndex));
  }

  function showAttractions(region) {
    visible = region === '全部' ? trip.attractions : trip.attractions.filter(item => (item.city || '未分類') === region);
    grid.innerHTML = visible.map((item, index) => `<button class="spot-card${index === 0 ? ' active' : ''}" data-index="${index}"><img loading="lazy" src="${item.imageUrl || fallbackImage}" alt="${escapeHtml(item.title)}縮圖"${fallbackAttr}><span>${escapeHtml(item.city || 'Iceland')}</span><strong>${escapeHtml(item.title)}</strong>${catalogMini(item.catalog)}${droneMini(item.drone)}<em>閱讀完整介紹</em></button>`).join('');
    openArticle(visible[0], 0);
  }

  filter.addEventListener('click', event => {
    if (!event.target.matches('.spot-button')) return;
    filter.querySelectorAll('.spot-button').forEach(button => button.classList.toggle('active', button === event.target));
    showAttractions(event.target.dataset.region);
  });
  grid.addEventListener('click', event => {
    const button = event.target.closest('.spot-card');
    if (!button) return;
    openArticle(visible[Number(button.dataset.index)], Number(button.dataset.index));
  });
  showAttractions('全部');
}
renderAttractions();

$('#winterGrid').innerHTML = trip.winter.map(item => `<article class="winter"><h3>${item.行程}</h3><p>${item.注意事項}</p></article>`).join('');
const revealObserver = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, {threshold: 0.12}) : null;
document.querySelectorAll('.reveal, .hero').forEach(element => {
  element.classList.add('reveal');
  if (revealObserver) {
    revealObserver.observe(element);
  } else {
    element.classList.add('visible');
  }
});
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}
