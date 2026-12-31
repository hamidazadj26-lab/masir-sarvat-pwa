import { createInitialGameState, reduceGame, PROJECT_CATALOG } from "./game-engine.js";
import { encodeSave, decodeSave, detectLegacySave } from "./save-data.js";
import { CARD_DECK, drawCard } from "./cards.js";
import { FINANCING_INSTRUMENTS } from "./financing.js";

const SAVE_KEY = "masirSarvatEngineV1";
const BACKUP_KEY = SAVE_KEY + ".lastKnownGood";
const LEGACY_KEYS = ["masirSarvatV4", "masirSarvatV2"];
const $ = (selector) => document.querySelector(selector);
const money = (value) => new Intl.NumberFormat("fa-IR").format(value || 0);
const ICON_PATHS = {
 store:'<path d="M3 10h18l-1.5-6h-15L3 10Z"/><path d="M5 10v10h14V10M9 20v-6h6v6"/><path d="M3 10a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0"/>',
 package:'<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="M3 8v9l9 5 9-5V8M12 13v9M7.5 5.5l9 5"/>',
 tools:'<path d="m14 7 3-3 4 4-3 3M4 20l9-9M8 5a5 5 0 0 0 6 6l-7 7-4-4 7-7"/>',
 handshake:'<path d="m3 12 4-4 4 2 3-2 7 4-7 7-4-3-3 2-4-6Z"/><path d="m11 10 4 3M8 8l3-3 4 1 2 2"/>',
 cart:'<path d="M3 4h2l2.2 11h11.5L21 8H6"/><circle cx="9" cy="19" r="1.5"/><circle cx="18" cy="19" r="1.5"/>',
 wallet:'<rect x="3" y="6" width="18" height="14" rx="2"/><path d="M3 9V6a2 2 0 0 1 2-2h13M16 13h5"/><circle cx="16" cy="13" r=".7"/>',
 chart:'<path d="M4 19V5M4 19h17"/><path d="m7 15 4-4 3 2 6-7"/>',
 shield:'<path d="M12 3 20 6v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6l8-3Z"/><path d="m9 12 2 2 4-4"/>',
 compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
 cards:'<rect x="5" y="4" width="13" height="16" rx="2"/><path d="M8 2h11a2 2 0 0 1 2 2v13M9 9h5M9 13h5"/>',
 scale:'<path d="M12 3v18M5 6h14M7 6l-4 8h8L7 6ZM17 6l-4 8h8l-4-8ZM8 21h8"/>',
 book:'<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M4 17a2.5 2.5 0 0 1 2.5-2.5H20"/>',
 refresh:'<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.5 9A7 7 0 0 1 18 6l2 6M4 12l2 6a7 7 0 0 0 12.5-3"/>',
 arrowLeft:'<path d="M19 12H5M12 19l-7-7 7-7"/>',
 arrowRight:'<path d="M5 12h14M12 5l7 7-7 7"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5"/><path d="M4 17v4h16v-4"/>',
 eye:'<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 coin:'<circle cx="12" cy="12" r="9"/><path d="M15 8.5c-.7-.7-1.7-1-3-1-1.8 0-3 .9-3 2.2 0 3.2 6 1.4 6 4.3 0 1.3-1.2 2.5-3.2 2.5-1.4 0-2.6-.5-3.4-1.3M12 5.5v13"/>',
 bank:'<path d="m3 9 9-6 9 6H3ZM5 10v8m4-8v8m6-8v8m4-8v8M3 21h18M2 18h20"/>',
 profit:'<path d="M4 18 10 12l4 3 6-8"/><path d="M14 7h6v6"/><path d="M4 21h16"/>',
 loss:'<path d="m4 7 6 6 4-3 6 8"/><path d="M14 18h6v-6"/><path d="M4 3v18"/>',
 percent:'<circle cx="7" cy="7" r="3"/><circle cx="17" cy="17" r="3"/><path d="m19 5-14 14"/>',
 invoice:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
 truck:'<path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z"/><circle cx="7" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
 factory:'<path d="M3 21V9l6 3V8l6 4V5h6v16H3Z"/><path d="M17 8h1M17 12h1M7 17h2m3 0h2"/>',
 people:'<circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1H3Z"/><path d="M16 5a3 3 0 0 1 0 6m2 3a5 5 0 0 1 3 5v1h-3"/>',
 target:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
 briefcase:'<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V4h8v3M3 12h18M10 12v2h4v-2"/>',
 building:'<path d="M4 21V4l8-2v19M12 8h8v13M2 21h20"/><path d="M7 7h2m-2 4h2m-2 4h2m7-3h2m-2 4h2"/>',
 receipt:'<path d="M5 3h14v18l-3-2-4 2-4-2-3 2V3Z"/><path d="M8 8h8M8 12h8M8 16h4"/>',
 alert:'<path d="m12 3 10 18H2L12 3Z"/><path d="M12 9v5m0 3h.01"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>'
};
function iconSvg(name){
 const paths=ICON_PATHS[name]||ICON_PATHS.compass;
 return '<svg class="ui-icon-svg" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+paths+'</svg>';
}
function iconBadge(name, extra=''){
 return '<span class="economic-icon-badge '+extra+'" aria-hidden="true">'+iconSvg(name)+'</span>';
}
function enhanceIconography(){
 const controls={startGame:'compass',bookPrev:'arrowRight',bookNext:'arrowLeft',endTurn:'refresh',openDecision:'scale',returnToMap:'compass',verifyActor:'shield',collectDue:'wallet',paySupplier:'wallet',inspectMarket:'search',exportSave:'download',startNew:'refresh',fontToggle:'eye',contrastToggle:'eye',motionToggle:'refresh'};
 Object.entries(controls).forEach(([id,icon])=>{const el=document.getElementById(id);if(el&&!el.dataset.iconEnhanced){el.insertAdjacentHTML('afterbegin','<span class="ui-icon" aria-hidden="true">'+iconSvg(icon)+'</span>');el.dataset.iconEnhanced='true';}});
 const tabIcons={guide:'book',coach:'scale',journal:'cards',learn:'compass',forecast:'chart',compare:'scale',history:'refresh',report:'chart'};
 document.querySelectorAll('[data-panel-tab]').forEach(el=>{const icon=tabIcons[el.dataset.panelTab];if(icon&&!el.dataset.iconEnhanced){el.insertAdjacentHTML('afterbegin','<span class="ui-icon" aria-hidden="true">'+iconSvg(icon)+'</span>');el.dataset.iconEnhanced='true';}});
 const metricIcons={cash:'wallet',equity:'chart',inventory:'package',receivables:'invoice',payables:'receipt',debt:'bank'};
 Object.entries(metricIcons).forEach(([id,icon])=>{const value=document.getElementById(id),label=value?.previousElementSibling;if(label&&!label.dataset.iconEnhanced){label.insertAdjacentHTML('afterbegin','<span class="metric-icon" aria-hidden="true">'+iconSvg(icon)+'</span>');label.dataset.iconEnhanced='true';}});
 const actionIcons={purchaseForm:'package',saleForm:'cart',loanForm:'bank',debtForm:'invoice'};
 Object.entries(actionIcons).forEach(([id,icon])=>{const button=document.querySelector('#'+id+' button[type="submit"]');if(button&&!button.dataset.iconEnhanced){button.insertAdjacentHTML('afterbegin','<span class="ui-icon" aria-hidden="true">'+iconSvg(icon)+'</span>');button.dataset.iconEnhanced='true';}});
}


const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const nodeNames = {
  "local-market": "بازار محلی",
  "supplier-lane": "راسته تأمین‌کنندگان",
  "customer-square": "میدان مشتریان",
  workshop: "کارگاه و عملیات",
  "trade-hub": "مرکز مبادلات"
};
const sectorNames = {
  general: "عمومی", supply: "تأمین", demand: "تقاضا",
  operations: "عملیات", trade: "تجارت"
};
let state;
let noticeTimer;
let recoveryRaw = null;
let bookPage = 'welcome';
let activeInteractionPanel = 'guide';
const bookPageOrder = ['welcome','map','event','decision','result','finance'];
const bookPageNames = {welcome:'شروع بازی',map:'نقشه و ایستگاه',event:'رویداد',decision:'تصمیم',result:'پیامد',finance:'وضعیت مالی'};
function flipBook(page) {
  if (!bookPageOrder.includes(page)) return;
  const oldIndex = bookPageOrder.indexOf(bookPage);
  const newIndex = bookPageOrder.indexOf(page);
  bookPage = page;
  document.querySelectorAll('[data-book-page]').forEach((element) => {
    const active = element.dataset.bookPage === page;
    element.hidden = !active;
    element.classList.remove('turn-next','turn-prev','is-active');
    if (active) { void element.offsetWidth; element.classList.add('is-active', newIndex >= oldIndex ? 'turn-next' : 'turn-prev'); }
  });
  const index = bookPageOrder.indexOf(page);
  $('#bookPageLabel').textContent = 'صفحه ' + (index + 1) + ' از ۶ · ' + bookPageNames[page];
  $('#bookPrev').disabled = index === 0;
  $('#bookNext').disabled = index === bookPageOrder.length - 1 || (page === 'event' && !state?.market.currentCard);
  $('#bookNext').textContent = page === 'welcome' ? 'شروع بازی ←' : page === 'event' ? 'ورق بزن و تصمیم بگیر ←' : page === 'result' ? 'بازگشت به نقشه ←' : 'ورق بزن ←';
}

function setRecoveryLock(locked) {
  document.querySelectorAll("button, input, select").forEach((element) => {
    if (element.id === "importSave" || element.id === "exportSave") return;
    element.disabled = locked;
  });
}

function showNotice(message, type) {
  const box = $("#notice");
  box.textContent = message;
  box.className = "notice " + (type || "info");
  box.hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => { box.hidden = true; }, 5000);
}

function save({ replaceCorrupt = false } = {}) {
  try {
    const existing = localStorage.getItem(SAVE_KEY);
    if (existing !== null) {
      let existingIsValid = false;
      try {
        decodeSave(existing);
        existingIsValid = true;
      } catch {
        recoveryRaw = existing;
      }
      if (!existingIsValid && !replaceCorrupt) {
        throw new Error("ذخیره موجود خراب است؛ برای جلوگیری از حذف داده، ابتدا آن را صادر یا یک فایل معتبر وارد کنید.");
      }
      // Preserve the exact previous bytes before any replacement.
      localStorage.setItem(BACKUP_KEY, existing);
    }
    const encoded = encodeSave(state);
    localStorage.setItem(SAVE_KEY, encoded);
    recoveryRaw = null;
    $("#saveState").textContent = "ذخیره خودکار فعال";
  } catch (error) {
    $("#saveState").textContent = "ذخیره در این مرورگر ناموفق بود";
    showNotice("ذخیره‌سازی انجام نشد: " + error.message, "error");
    throw error;
  }
}

function dispatch(type, payload) {
  try {
    const result = reduceGame(state, { type, payload: payload || {} });
    state = result.state;
    save();
    render(result.events);
    return true;
  } catch (error) {
    showNotice(error.message || "این اقدام انجام نشد.", "error");
    return false;
  }
}

function fmtEvent(event) {
  const labels = {
    "node-visited": "جابجایی به " + (nodeNames[event.nodeId] || event.nodeId),
    "market-inspected": "بررسی بازار انجام شد.",
    "counterparty-verified": "ریسک طرف معامله آشکار شد: " + event.knownRisk + " از ۱۰۰",
    "project-acquired": "فرصت کسب‌وکار خریداری شد.",
    "project-systemized": "فرایند کسب‌وکار سیستم‌سازی شد.",
    "project-monthly-settlement": "تسویه ماهانه یک پروژه: " + money(event.netMinor) + " واحد خرد",
    "card-drawn": "کارت تازه: " + event.title,
    "card-declined": "فرصت رد شد: " + event.title,
    "card-opportunity-accepted": "فرصت پذیرفته شد؛ سرمایه اولیه: " + money(event.costMinor),
    "card-expense-resolved": "هزینه کارت ثبت شد: " + money(event.amountMinor) + (event.deferred ? " · با تعویق و کارمزد" : " · پرداخت نقدی"),
    "contract-negotiated": "پیش‌نویس قرارداد ثبت شد: " + money(event.totalMinor) + " واحد خرد",
    "inventory-purchased": "موجودی خریداری شد: " + money(event.amountMinor) + " واحد خرد",
    "inventory-sold": "فروش ثبت شد؛ سود ناخالص: " + money(event.grossProfitMinor) + " واحد خرد",
    "receivables-assessed": "وصول مطالبات: " + money(event.collectedMinor) + "؛ نکول: " + money(event.defaultedMinor),
    "bad-debt-recovered": "بخشی از طلب سوخت‌شده بازیابی شد: " + money(event.amountMinor),
    "bad-debt-recovery-failed": "تلاش بازیابی بدهی ناموفق بود.",
    "bad-debt-written-off": "مانده طلب پس از سه تلاش ناموفق بسته شد.",
    "supplier-payables-paid": "بدهی سررسیدشده تأمین‌کننده پرداخت شد.",
    "supplier-payable-restructured": "سررسید بدهی تمدید شد؛ کارمزد: " + money(event.feeMinor),
    "loan-drawn": "وام دریافت شد: " + money(event.amountMinor),
    "debt-paid": "بازپرداخت بدهی ثبت شد.",
    "loan-interest-accrued": "بهره این دور انباشته شد: " + money(event.amountMinor),
    "supplier-arrears": "هشدار معوقه تأمین‌کننده: " + event.status,
    "campaign-failed": "کمپین به دلیل تداوم معوقه تأمین‌کننده شکست خورد.",
    "turn-ended": "دور جدید آغاز شد."
  };
  return labels[event.type] || event.type;
}

function renderEvents(events) {
  const recent = (events || []).map(fmtEvent);
  const old = state.history.outcomes.slice(-7).reverse().map(fmtEvent);
  const items = recent.length ? recent : old;
  $("#eventLog").innerHTML = items.length
    ? items.map((item) => "<li>" + esc(item) + "</li>").join("")
    : "<li>هنوز رویدادی ثبت نشده است.</li>";
}

function renderMap() {
  const current = state.map.nodes[state.map.currentNodeId];
  const route = [
    { id: "local-market", position: "north", step: "۱", role: "بازار", icon: "store" },
    { id: "supplier-lane", position: "east", step: "۲", role: "خرید", icon: "package" },
    { id: "workshop", position: "south-east", step: "۳", role: "عملیات", icon: "tools" },
    { id: "trade-hub", position: "south-west", step: "۴", role: "سرمایه‌گذاری", icon: "handshake" },
    { id: "customer-square", position: "west", step: "۵", role: "فروش", icon: "cart" }
  ];
  $("#currentPlace").textContent = nodeNames[current.id] || current.title;
  $("#mapLinks").innerHTML = route.map((node) => {
    const active = node.id === current.id;
    const reachable = current.links.includes(node.id);
    const disabled = !reachable || !!state.market.currentCard || state.player.actionPoints < 1 || state.campaign.status !== "active";
    const visited = state.map.visitedNodeIds.includes(node.id);
    return '<button class="map-link cycle-node ' + node.position + (active ? ' is-current' : '') +
      (visited ? ' is-visited' : '') + '" data-move="' + node.id + '"' +
      (active ? ' aria-current="step"' : '') + (disabled ? ' disabled' : '') +
      '><span class="node-number">' + node.step + '</span><span class="node-icon" aria-hidden="true">' + iconSvg(node.icon) + '</span><strong>' + nodeNames[node.id] +
      '</strong><small>' + node.role + '</small></button>';
  }).join("");
  $("#mapVisited").textContent = state.map.visitedNodeIds.map((id) => nodeNames[id] || id).join(" ← ");
}

function renderMarket() {
  const sectors = Object.entries(state.market.sectors).map(([id, sector]) => {
    const range = sector.revealedDemandRange
      ? " · بازه برآوردشده: " + sector.revealedDemandRange[0] + " تا " + sector.revealedDemandRange[1]
      : " · هنوز بررسی نشده";
    return '<div class="list-row"><div><strong>' + esc(sectorNames[id] || id) +
      '</strong><small>شاخص تقاضای فعلی: ' + sector.demand + range + '</small></div></div>';
  }).join("");
  $("#marketInfo").innerHTML = sectors;
}

function renderCounterparty() {
  const actorId = state.map.currentNodeId === "supplier-lane" ? "supplierNorth" :
    state.map.currentNodeId === "customer-square" ? "customerLocal" : null;
  if (!actorId) {
    $("#counterpartyPanel").hidden = true;
    return;
  }
  $("#counterpartyPanel").hidden = false;
  const actor = state.market.actors[actorId];
  $("#counterpartyName").textContent = actor.name;
  $("#counterpartyRisk").textContent = actor.verified
    ? "ریسک آشکارشده: " + actor.knownRisk + " از ۱۰۰"
    : "ریسک هنوز بررسی نشده است.";
  $("#verifyActor").dataset.actor = actorId;
  $("#verifyActor").disabled = actor.verified || state.player.actionPoints < 1;
  $("#verifyActor").textContent = actor.verified ? "بررسی انجام شده" : "بررسی طرف معامله (۱ امتیاز)";
}

function renderProjects() {
  $("#projectCatalog").innerHTML = Object.values(PROJECT_CATALOG).map((project) => {
    const owned = state.player.projects.some((item) => item.templateId === project.id);
    return '<article class="mini-card"><h3>' + esc(project.title) + '</h3><p>' +
      esc(project.description) + '</p><p class="muted">ورود: ' + money(project.entryCostMinor) +
      ' · درآمد: ' + money(project.monthlyRevenueMinor) + ' · هزینه: ' +
      money(project.monthlyCostMinor) + '</p><button data-project="' + esc(project.id) +
      '"' + (owned || state.player.actionPoints < 1 ? " disabled" : "") + ">" +
      (owned ? "در اختیار شماست" : "شروع این کسب‌وکار · ۱ امتیاز") + "</button></article>";
  }).join("");
  $("#ownedProjects").innerHTML = state.player.projects.length
    ? state.player.projects.map((project) => {
      const ready = project.status === "active" && project.ownerDependencyBps > 4000 &&
        state.campaign.turn > project.startTurn;
      return '<div class="list-row"><div><strong>' + esc(project.title) +
        '</strong><small>وابستگی به حضور مالک: ' +
        Math.round(project.ownerDependencyBps / 100) + "%</small></div>" +
        '<button data-systemize="' + esc(project.id) + '"' +
        (ready && state.player.actionPoints > 0 ? "" : " disabled") +
        ">سیستم‌سازی · " + money(project.systemizationCostMinor) + "</button></div>";
    }).join("")
    : '<p class="muted">هنوز پروژه‌ای شروع نکرده‌اید.</p>';
}

function renderContracts() {
  const open = state.player.contracts.filter((item) => item.status === "negotiated");
  $("#contractList").innerHTML = open.length ? open.map((item) =>
    '<div class="list-row"><div><strong>' +
    (item.kind === "purchase" ? "قرارداد خرید" : "قرارداد فروش") +
    " · " + money(item.totalMinor) + '</strong><small>تعداد: ' + item.quantity +
    " · مهلت: " + item.paymentTermsTurns + " دور</small></div>" +
    '<button data-fulfill="' + esc(item.id) + '"' +
    (state.player.actionPoints > 0 ? "" : " disabled") + ">" +
    (item.kind === "purchase" ? "تحویل و خرید موجودی" : "ثبت فروش موجودی") +
    "</button></div>"
  ).join("") : '<p class="muted">قرارداد مذاکره‌شده‌ای برای اجرا ندارید.</p>';
}

function renderReceivables() {
  const due = state.player.receivableItems.filter((item) => item.status === "open" && item.dueTurn <= state.campaign.turn);
  const bad = state.player.receivableItems.filter((item) => item.status === "defaulted" && item.recoveryAttempts < 3);
  $("#receivableSummary").textContent = "مطالبات باز: " + money(state.player.receivablesMinor) +
    " · طلب‌های سررسیدشده: " + due.length + " · بدهی سوخت‌شده: " + money(state.player.badDebtMinor);
  $("#collectDue").disabled = !due.length || state.player.actionPoints < 1;
  $("#badDebtList").innerHTML = bad.length ? bad.map((item) =>
    '<div class="list-row"><div><strong>' + money(item.amountMinor) +
    " واحد خرد</strong><small>تلاش بازیابی: " + (item.recoveryAttempts || 0) + " از ۳</small></div>" +
    '<button data-recover="' + esc(item.id) + '"' +
    (state.player.actionPoints > 0 ? "" : " disabled") + ">تلاش برای بازیابی</button></div>"
  ).join("") : '<p class="muted">طلب سوخت‌شده قابل بازیابی ندارید.</p>';
}

function renderPayables() {
  const due = state.player.payableItems.filter((item) => item.status === "open" && item.dueTurn <= state.campaign.turn);
  $("#payableSummary").textContent = "بدهی عملیاتی: " + money(state.player.operatingPayablesMinor) +
    " · بدهی سررسیدشده: " + due.length + " · وضعیت: " + state.player.distress.status;
  $("#paySupplier").disabled = !due.length || state.player.actionPoints < 1;
  $("#payableList").innerHTML = due.length ? due.map((item) =>
    '<div class="list-row"><div><strong>' + money(item.amountMinor) +
    " واحد خرد</strong><small>سررسید دور " + item.dueTurn + "</small></div>" +
    '<button data-restructure="' + esc(item.id) + '"' +
    (state.player.actionPoints > 0 ? "" : " disabled") + ">تمدید ۲ دور با کارمزد ۵٪</button></div>"
  ).join("") : '<p class="muted">بدهی سررسیدشده‌ای ندارید.</p>';
}


const OPPORTUNITY_GUIDES = Object.fromEntries([
["used-van","فروشگاه‌های دارای سفارش تحویل|تعداد سفارش هفتگی، مسیر، سوخت، تعمیر و مشتریان متعهد را پیش از خرید ثبت کن.|خرابی خودروی دست‌دوم، سوخت، بیمه و روزهای کم‌سفارش|وقتی سفارش تکراری و درآمد هر مسیر از هزینه کامل آن بیشتر باشد.|وقتی سفارش قطعی نداری یا هزینه تعمیر و سوخت نقدینگی را می‌بلعد."],
["repair-tools","مشتریان محلی با ابزار یا دستگاه خراب|مهارت لازم، قیمت رقبا، قطعات و تعداد سفارش واقعی ماهانه را بررسی کن.|کمبود مهارت یا قطعه و مسئولیت خسارت به وسیله مشتری|وقتی مهارت فنی و تقاضای واقعی وجود دارد و ابزار ظرفیت خدمت را بالا می‌برد.|وقتی مهارت، مشتری یا مسیر تأمین قطعه مشخص نیست."],
["small-franchise","مشتریان واحد خدماتی موجود|فروش و هزینه واقعی، بدهی‌ها، قرارداد شراکت، حق نظارت و روش تقسیم سود را بررسی کن.|اطلاعات مالی ناقص، اختلاف شرکا و تعهد پنهان|وقتی اسناد قابل راستی‌آزمایی و قرارداد روشن داری.|وقتی فروش فقط شفاهی اعلام می‌شود یا سهم و اختیار مبهم است."],
["cold-storage","تولیدکنندگان و توزیع‌کنندگان کالای نیازمند سردخانه|ظرفیت اشغال، فصل افت تقاضا، تعرفه، برق، تعمیر و قرارداد مشتری را بسنج.|سرمایه سنگین، قطعی برق، خرابی سرمایش و هزینه انرژی|وقتی مشتری لنگر، قرارداد ظرفیت و برق پشتیبان داری.|وقتی ظرفیت بدون مشتری می‌ماند یا تقاضا فقط حدس زده شده است."],
["online-sales","خریداران یک گروه کالایی مشخص|با فهرست محدود کالا و سفارش‌گیری دستی، نرخ تبدیل و خرید تکراری را آزمایش کن.|هزینه جذب مشتری، مرجوعی، موجودی راکد و رقابت قیمتی|وقتی تأمین قابل اتکا و مشتری قابل دسترس داری و حاشیه پس از هزینه‌ها مثبت است.|وقتی فقط وب‌سایت داری و مسیر جذب مشتری یا مزیت عرضه نداری."],
["delivery-contract","فروشگاه‌های دارای سفارش تکراری|حق واگذاری مسیر، مشتریان فعال، حجم سفارش و شرایط فسخ را تأیید کن.|مشتریان غیرفعال، تمرکز درآمد و هزینه نیروی انسانی|وقتی سفارش واقعی و قابل انتقال و قرارداد روشن است.|وقتی ارزش مسیر فقط بر اساس ادعای فروشنده تعیین شده است."],
["handcart","بازارها، انبارها و فروشندگان خرد|تعداد جابه‌جایی روزانه، نرخ قابل دریافت، دوام و محدودیت مسیر را آزمایش کن.|ظرفیت محدود، فرسودگی، ایمنی و تقاضای کم|وقتی چند مشتری یا محل پرتردد نزدیک وجود دارد.|وقتی مشتری برای حمل پولی نمی‌پردازد یا بار از ظرفیت وسیله بیشتر است."],
["workbench","تعمیرکاران، مونتاژکاران و کارگاه‌های کوچک|ابعاد، تحمل بار، ایمنی و سفارش‌هایی را که به علت کمبود میز رد می‌شوند مشخص کن.|خرید نامتناسب با فضا یا نبود سفارش اضافی|وقتی کمبود میز گلوگاه واقعی عملیات است.|وقتی ظرفیت فعلی خالی است و خرید فقط هزینه را بالا می‌برد."],
["spare-parts-stock","تعمیرگاه‌ها و مصرف‌کنندگان قطعات پرمصرف|اقلام پرتکرار را از سوابق سفارش و تعمیرکاران استخراج و موجودی محدود آزمایش کن.|قطعه تقلبی یا ناسازگار، خواب سرمایه و نوسان تأمین|وقتی گردش هر قلم و اصالت تأمین‌کننده قابل بررسی است.|وقتی مشخصات فنی و اصالت کالا روشن نیست یا اقلام کندگردش‌اند."],
["packing-machine","تولیدکنندگان و فروشندگان نیازمند بسته‌بندی|سرعت واقعی، مواد مصرفی، اپراتور، خرابی و سفارش قابل‌افزایش را اندازه بگیر.|توقف دستگاه، قطعات مصرفی و ظرفیت بلااستفاده|وقتی بسته‌بندی گلوگاه فعلی است و دستگاه با محصول سازگار است.|وقتی حجم سفارش کافی یا خدمات پس از فروش وجود ندارد."],
["market-stall","رهگذران و خریداران محلی همان گروه محصول|رفت‌وآمد محل را در چند ساعت بشمار؛ فروش آزمایشی، مجوز و اجاره را بررسی کن.|مکان نامناسب، اجاره، مجوز و تقاضای فصلی|وقتی تقاضای حضوری و شرایط محل با آزمون میدانی تأیید شده است.|وقتی مکان فقط شلوغ به نظر می‌رسد و فروش آزمایشی نداری."],
["used-laptop","کاربران داخلی کسب‌وکار برای ثبت سفارش و حسابداری|سلامت باتری و قطعات، هزینه تعمیر و کارهایی که بهبود می‌یابند را بسنج.|خرابی دستگاه دست‌دوم و نبود اثر اقتصادی روشن|وقتی کار اداری گلوگاه است و دستگاه سالم و متناسب است.|وقتی ابزار موجود نیاز را پوشش می‌دهد و اثر اقتصادی مشخصی وجود ندارد."],
["repair-bench","مشتریان دارای دستگاه نیازمند تعمیر تخصصی|مهارت تخصصی، قطعات، نرخ خرابی رایج و سفارش‌های واقعی را بررسی کن.|خطای تعمیر، مسئولیت خسارت و وابستگی به مهارت فرد|وقتی تخصص قابل اثبات و سفارش تکراری وجود دارد.|وقتی تجربه کافی یا قطعه قابل اتکا نداری."],
["local-delivery","فروشگاه‌های دارای سفارش پرتعداد در محدوده کوچک|اجرای دستی آزمایشی؛ زمان تحویل، سفارش به‌ازای پیک و هزینه هر توقف را ثبت کن.|هزینه نیروی انسانی، تأخیر، بیمه و پراکندگی سفارش|وقتی تراکم سفارش و حاشیه هر تحویل مثبت است.|وقتی سفارش‌ها پراکنده‌اند یا هزینه پیک از کرایه بیشتر است."],
["training-course","افراد نیازمند مهارت کاربردی مشخص|پیش‌ثبت‌نام، پیش‌فروش، نمونه جلسه و نتیجه یادگیری را بسنج.|اعتبار مدرس، جذب هنرجو و عدم تکمیل دوره|وقتی مدرس صلاحیت دارد و افراد حاضرند ثبت‌نام کنند.|وقتی فقط علاقه شفاهی وجود دارد و تعهد پرداخت یا حضور نیست."],
["online-catalog","خریداران و همکاران نیازمند مشخصات و قیمت کالا|درخواست قیمت، تماس مؤثر و سفارش منتسب به کاتالوگ را ثبت کن.|اطلاعات قدیمی، موجودی نادرست و نبود بازدیدکننده|وقتی محصول مشخص و کانال توزیع کاتالوگ داری.|وقتی اطلاعات مرتب تغییر می‌کند و مسئول به‌روزرسانی نداری."],
["bulk-supplier","خریداران عمده با سفارش یا مصرف تکراری|پیش از خرید، سفارش مشتری، حداقل خرید، کیفیت، زمان تحویل و حمل را تأیید کن.|قفل‌شدن سرمایه، افت قیمت و کیفیت نامطمئن|وقتی خریدار واقعی و مسیر فروش پیش از تعهد خرید روشن است.|وقتی تخفیف حجمی تنها دلیل تصمیم است و مشتری قطعی نداری."],
["quality-testing","کارگاه‌هایی که خطا و مرجوعی برایشان پرهزینه است|نرخ خطای فعلی و هزینه مرجوعی را با یک دوره آزمایشی مقایسه کن.|دقت ناکافی، کالیبراسیون و پذیرش‌نشدن نتیجه آزمون|وقتی هزینه خطا از هزینه آزمون بیشتر است و ابزار دقت کافی دارد.|وقتی خطا نادر است یا ابزار معیار فنی معتبر ندارد."],
["marketing-campaign","مشتریان بالقوه یک محصول در محدوده مشخص|با بودجه محدود، سرنخ واجدشرایط، سفارش پرداخت‌شده و هزینه جذب را بسنج.|بازدید بدون خرید و هزینه جذب بالاتر از حاشیه سود|وقتی پیشنهاد فروش و ثبت سفارش آماده و نتیجه قابل ردیابی است.|وقتی محصول یا پاسخ‌گویی آماده نیست و نتیجه قابل انتساب نیست."],
["solar-backup","کارگاه‌هایی که قطعی برق متوقفشان می‌کند|مدت قطعی، توان بار ضروری، ظرفیت، نصب و ارزش سفارش ازدست‌رفته را محاسبه کن.|هزینه اولیه، باتری، نگهداری و ظرفیت ناکافی|وقتی خسارت توقف مستند و ظرفیت متناسب انتخاب شده است.|وقتی قطعی نادر است یا هزینه سامانه از زیان قابل پیشگیری بیشتر است."],
["customer-support","مشتریان فعلی و خریداران بالقوه کسب‌وکار|زمان پاسخ، درخواست ازدست‌رفته، شکایت و خرید مجدد را قبل و بعد ثبت کن.|هزینه نیروی پاسخ‌گو و پیچیدگی ابزار|وقتی درخواست‌ها زیادند و پیگیری دستی باعث از دست رفتن فروش می‌شود.|وقتی حجم درخواست کم است یا فرایند پاسخ‌گویی تعریف نشده."],
["safety-equipment","کارکنان و افراد حاضر در محیط عملیاتی|خطر محل، استاندارد مرتبط، تناسب تجهیز و بازرسی را بررسی کن.|تجهیز نامتناسب، استفاده نادرست و حس امنیت کاذب|وقتی خطر مشخص و تجهیز متناسب انتخاب شده است.|وقتی وسیله جایگزین آموزش و کنترل خطر شده است."],
["quality-upgrade","تولیدکنندگان و مشتریانی که کیفیت یکنواخت و مرجوعی کمتر می‌خواهند|هزینه دوباره‌کاری و مرجوعی را قبل و بعد از ارتقا اندازه بگیر؛ افزایش ظرفیت را با سفارش واقعی بسنج.|خرابی ابزار، هزینه کالیبراسیون و تقاضای کمتر از ظرفیت|وقتی خطای کیفیت هزینه‌ساز و بهبود قابل‌اندازه‌گیری است.|وقتی علت خطا فرایند یا مهارت است و ابزار جدید آن را حل نمی‌کند."],
["warehouse-rack","فروشندگان و انبارهایی که کالا را نگهداری و آماده ارسال می‌کنند|فضای قابل استفاده، تعداد برداشت روزانه، آسیب کالا و زمان آماده‌سازی را پیش و پس از قفسه‌بندی مقایسه کن.|ظرفیت بلااستفاده، نصب ناایمن و خرید ابعاد نامناسب|وقتی کمبود فضای منظم، گلوگاه واقعی انبار است.|وقتی موجودی کم‌گردش است یا فضای فعلی کفایت می‌کند."]
].map(([id,line])=>[id,(()=>{const [customer,test,risk,fit,avoid]=line.split("|");return{customer,test,risk,fit,avoid}})()]));
function renderOpportunityGuide(card, net) {
 const g=OPPORTUNITY_GUIDES[card.id] || (card.customer ? {
   customer: esc(card.customer),
   test: esc(card.validation || "پیش از سرمایه‌گذاری، تقاضای واقعی و سفارش پرداخت‌شده را در مقیاس کوچک آزمایش کنید."),
   risk: esc(card.risks || "ریسک اجرا، هزینه‌های پیش‌بینی‌نشده و عدم تحقق درآمد مدل‌شده."),
   fit: esc(card.chooseWhen || "وقتی مشتری پرداخت‌کننده، توان اجرا و حاشیه اقتصادی پس از هزینه‌ها تأیید شده باشد."),
   avoid: esc(card.avoidWhen || "وقتی تقاضا صرفاً حدس است یا هزینه‌ها و تعهدات روشن نیستند.")
 } : null);
 if(!g) return '<p class="guide-warning">پرونده تشریحی این فرصت هنوز تکمیل نشده است.</p>';
 const recovery=net>0?new Intl.NumberFormat("fa-IR",{maximumFractionDigits:1}).format(card.costMinor/net)+" دوره":"با ارقام فعلی بازگشت ساده محاسبه نمی‌شود";
 const tile=(label,value,ico)=>'<div class="decision-number"><span>'+iconSvg(ico)+'</span><small>'+label+'</small><strong>'+value+'</strong></div>';
 const indirectValueCards=new Set(["workbench","used-laptop","online-catalog","quality-testing","solar-backup","safety-equipment","quality-upgrade","warehouse-rack"]);
 const revenue=indirectValueCards.has(card.id)?"ارزش واقعی این فرصت عمدتاً غیرمستقیم است (صرفه‌جویی، کاهش خطا/ریسک یا ایجاد سرنخ). اما موتور فعلی بازی برای ساده‌سازی، درآمد دوره‌ای "+money(card.monthlyRevenueMinor)+" را به‌صورت فرضی در جریان نقدی ثبت می‌کند؛ این ساده‌سازی باید هنگام تصمیم‌گیری به‌عنوان محدودیت مدل دیده شود.":"در مدل بازی برای این کارت درآمد دوره‌ای "+money(card.monthlyRevenueMinor)+" و هزینه دوره‌ای "+money(card.monthlyCostMinor)+" فرض شده است. این فرض آموزشی است و باید با سفارش، قیمت و هزینه واقعی اعتبارسنجی شود.";
 return '<section class="opportunity-guide" aria-label="پرونده تشریحی فرصت"><div class="guide-heading">'+iconSvg("book")+'<div><b>پرونده تصمیم این فرصت</b><small>سناریوی آموزشی فرضی؛ نه داده بازار واقعی</small></div></div>'+
 '<div class="guide-story"><b>منطق کارت</b><p>'+esc(card.rationale)+'</p></div>'+
 '<div class="guide-story"><b>مشتری هدف پیشنهادی</b><p>'+g.customer+'</p></div>'+
 '<div class="guide-story"><b>راه ایجاد درآمد یا ارزش</b><p>'+revenue+'</p></div>'+
 '<div class="guide-numbers">'+tile("خالص دوره‌ای مدل",money(net),"chart")+tile("بازگشت ساده سرمایه اولیه",recovery,"clock")+'</div>'+
 '<p class="guide-caveat">'+(card.simulationBasis ? esc(card.simulationBasis)+" " : "")+'بازگشت ساده = سرمایه اولیه ÷ خالص دوره‌ای مدل‌شده؛ فقط شاخص آموزشی است. مالیات، استهلاک، سرمایه در گردش، زمان رسیدن به فروش، تأمین مالی و هزینه سیستم‌سازی بعدی در آن نیستند؛ تضمین بازده نیست.</p>'+
 '<div class="guide-story"><b>آزمون کم‌هزینه پیش از انتخاب</b><p>'+g.test+'</p></div>'+
 '<div class="guide-columns"><div class="guide-good"><b>'+iconSvg("profit")+' انتخاب وقتی منطقی‌تر است</b><p>'+g.fit+'</p></div><div class="guide-bad"><b>'+iconSvg("alert")+' مکث یا رد وقتی منطقی‌تر است</b><p>'+g.avoid+'</p></div></div>'+
 '<div class="guide-risk"><b>'+iconSvg("shield")+' ریسک‌های اصلی</b><p>'+g.risk+'</p></div></section>';
}
function renderCard() {
  const card = state.market.currentCard;
  const host = $("#currentCard");
  $("#stageTitle").textContent = nodeNames[state.map.currentNodeId] || state.map.nodes[state.map.currentNodeId]?.title || "ایستگاه فعلی";
  if (!card) {
    host.innerHTML = '<p class="muted">در این ایستگاه کارت رویداد تازه‌ای وجود ندارد. می‌توانید به نقشه برگردید یا وضعیت مالی را ببینید.</p>';
    $("#decisionActions").innerHTML = '<p class="muted">برای این ایستگاه تصمیم کارتی در دسترس نیست.</p>';
    $("#openDecision").disabled = true;
    return;
  }
  $("#openDecision").disabled = false;
  const isExpense = card.type === "expense";
  const cardIcon = isExpense ? "receipt" : card.type === "invest" ? "briefcase" : "package";
  const net = (card.monthlyRevenueMinor || 0) - (card.monthlyCostMinor || 0);
  const details = isExpense
    ? '<div class="economic-facts"><span>'+iconSvg("receipt")+'<b>هزینه</b><strong>' + money(card.costMinor) + '</strong></span><span>'+iconSvg("percent")+'<b>کارمزد تعویق</b><strong>' + (card.deferFeeBps / 100) + '%</strong></span></div>'
    : '<div class="economic-facts"><span>'+iconSvg("coin")+'<b>سرمایه اولیه</b><strong>' + money(card.costMinor) + '</strong></span><span>'+iconSvg("profit")+'<b>درآمد دوره‌ای مدل</b><strong>' + money(card.monthlyRevenueMinor) + '</strong></span><span>'+iconSvg("receipt")+'<b>هزینه دوره‌ای مدل</b><strong>' + money(card.monthlyCostMinor) + '</strong></span><span>'+iconSvg("chart")+'<b>خالص دوره‌ای مدل</b><strong>' + money(net) + '</strong></span><span>'+iconSvg("shield")+'<b>ریسک مدل</b><strong>' + esc(card.risk) + '</strong></span></div>';
  const actions = isExpense
    ? '<button data-card-decision="accept"' + (state.player.actionPoints < 1 || state.player.cashMinor - state.player.reservedCashMinor < card.costMinor ? " disabled" : "") + '>پرداخت هزینه · ۱ اقدام</button><button class="muted-button" data-card-decision="defer"' + (state.player.actionPoints < 1 ? " disabled" : "") + '>تعویق با کارمزد · ۱ اقدام</button>'
    : '<button data-card-decision="accept"' + (state.player.actionPoints < 1 || state.player.cashMinor - state.player.reservedCashMinor < card.costMinor ? " disabled" : "") + '>پذیرش فرصت · ۱ اقدام</button>';
  host.innerHTML = '<article class="economic-card card-' + esc(card.type) + '"><div class="card-topline"><span class="tag">' + esc(card.category) + '</span><span class="card-type">' + (isExpense ? "هزینه" : card.type === "invest" ? "سرمایه‌گذاری" : "خرید دارایی") + '</span></div><div class="economic-card-heading">'+iconBadge(cardIcon)+'<div><h3>' + esc(card.title) + '</h3><p>' + esc(card.description) + '</p></div></div>' + details + (isExpense ? '<p class="card-rationale">منطق تصمیم: ' + esc(card.rationale) + '</p>' : renderOpportunityGuide(card, net)) + '</article>';
  $("#decisionActions").innerHTML = '<label class="decision-reflection-label" for="decisionReflection">دلیل انتخاب (اختیاری)</label><textarea id="decisionReflection" rows="2" maxlength="280" placeholder="مثلاً نقدینگی را برای فرصت بعدی نگه می‌دارم..."></textarea><div class="decision-choice-list">' + actions + (isExpense ? "" : '<button class="ghost-button" data-card-decision="decline">رد کردن فرصت</button>') + '</div>';
}

function ensureCardState() {
  state.market.previousCardId ??= null;
  state.rng.streams.cards ??= 0;
  state.history.turnReports ??= [];
  state.history.reflections ??= [];
  state.history.turnStarts ??= [{ turn: state.campaign.turn, cashMinor: state.player.cashMinor, equityMinor: state.player.equityMinor, debtMinor: state.player.debtPrincipalMinor + state.player.interestPayableMinor }];
  if (state.market.currentCard?.id) {
    const canonical = CARD_DECK.find(item => item.id === state.market.currentCard.id);
    state.market.currentCard = canonical ? { ...canonical } : null;
  }

}


function escapeHtml(value) { return String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;"); }
function escapeAttr(value) { return escapeHtml(value); }

function renderFinancing() {
  const root = $("#financingAgreements");
  if (!root) return;
  const items = state.player.financing ?? [];
  const labels = Object.fromEntries(FINANCING_INSTRUMENTS.map(item => [item.id, item.name]));
  if (!items.length) {
    root.innerHTML = '<p class="muted">هنوز قرارداد تأمین مالی ثبت نشده است.</p>';
    return;
  }
  root.innerHTML = items.map(item => {
    const title = labels[item.instrumentId] || item.instrumentId;
    const status = item.status === "active" ? "فعال" : item.status === "fulfilled" ? "تحویل‌شده" : item.status === "called" ? "فراخوان‌شده" : "تسویه‌شده";
    let action = "";
    if (item.status === "active" && item.mechanism === "debt") {
      action = '<div class="finance-action-fields"><label>اصل بازپرداخت<input type="number" min="0" max="' + item.principalMinor + '" value="' + item.principalMinor + '" data-principal></label><label>بهره پرداختی<input type="number" min="0" max="' + (state.player.interestPayableMinor || 0) + '" value="0" data-interest></label><button type="button" data-finance-settle="' + escapeAttr(item.id) + '" data-finance-kind="debt">ثبت بازپرداخت</button></div>';
    } else if (item.status === "active" && item.mechanism === "lease") {
      const due = Math.min(item.periodicPaymentMinor, item.liabilityMinor);
      action = '<p>قسط برنامه‌ریزی‌شده: <b>' + money(due) + '</b> واحد خرد · مانده تعهد: ' + money(item.liabilityMinor) + '</p><button type="button" data-finance-settle="' + escapeAttr(item.id) + '" data-finance-kind="lease" data-amount="' + due + '">پرداخت قسط برنامه‌ریزی‌شده</button>';
    } else if (item.status === "active" && item.mechanism === "contingent") {
      action = '<label>مبلغ فراخوان<input type="number" min="1" max="' + item.coverageMinor + '" value="' + item.coverageMinor + '" data-amount-input></label><button type="button" data-finance-settle="' + escapeAttr(item.id) + '" data-finance-kind="contingent">ثبت فراخوان ضمانت</button>';
    } else if (item.status === "active" && item.mechanism === "preorder") {
      action = '<label>ارزش تحویل‌شده<input type="number" min="1" max="' + item.remainingDeliveryMinor + '" value="' + item.remainingDeliveryMinor + '" data-amount-input></label><button type="button" data-finance-settle="' + escapeAttr(item.id) + '" data-finance-kind="preorder">ثبت تحویل سفارش</button>';
    } else if (item.status === "active" && item.mechanism === "profit-share") {
      action = '<label>سود دوره برای محاسبه سهم<input type="number" min="0" value="0" data-profit-input></label><button type="button" data-finance-settle="' + escapeAttr(item.id) + '" data-finance-kind="profit-share">محاسبه و پرداخت سهم سود</button>';
    } else if (item.status === "active" && item.mechanism === "supplier-credit") {
      action = '<p class="muted">تسویه از بخش «تعهدات تأمین‌کننده» و با دکمه پرداخت بدهی‌های سررسیدشده انجام می‌شود.</p>';
    } else if (item.status === "active" && item.mechanism === "equity") {
      action = '<p class="muted">سرمایه مالکانه در مدل بازی بازپرداخت زمان‌بندی‌شده ندارد.</p>';
    }
    const balance = item.mechanism === "debt" ? "مانده اصل: " + money(item.principalMinor) :
      item.mechanism === "lease" ? "مانده اجاره: " + money(item.liabilityMinor) :
      item.mechanism === "contingent" ? "تعهد باقیمانده: " + money(item.coverageMinor) :
      item.mechanism === "preorder" ? "مانده تحویل: " + money(item.remainingDeliveryMinor) :
      item.mechanism === "profit-share" ? "سهم پرداخت‌شده: " + money(item.paidMinor) :
      "مبلغ اولیه: " + money(item.amountMinor);
    return '<article class="finance-agreement"><div class="finance-agreement-head"><strong>' + escapeHtml(title) + '</strong><span class="finance-status">' + status + '</span></div><p>' + balance + ' واحد خرد · کارمزد اولیه: ' + money(item.feeMinor) + '</p>' + action + '</article>';
  }).join("");
}

function render() {
  document.querySelectorAll("button, input, select").forEach((element) => {
    if (element.id !== "exportSave" && element.id !== "importSave" && !element.closest("#currentCard") && !element.closest("#decisionActions")) element.disabled = false;
  });
  const p = state.player;
  $("#turn").textContent = money(state.campaign.turn);
  $("#actionPoints").textContent = p.actionPoints + " / " + p.maxActionPoints;
  $("#cash").textContent = money(p.cashMinor);
  $("#inventory").textContent = money(p.inventoryMinor);
  $("#receivables").textContent = money(p.receivablesMinor);
  $("#payables").textContent = money(p.operatingPayablesMinor);
  $("#debt").textContent = money(p.debtPrincipalMinor + p.interestPayableMinor);
  $("#equity").textContent = money(p.equityMinor);
  $("#campaignStatus").textContent = state.campaign.status === "active" ? "در جریان" : "پایان‌یافته";
  $("#endTurn").disabled = state.campaign.status !== "active";
  $("#actionHint").textContent = p.actionPoints
    ? "برای این دور " + p.actionPoints + " امتیاز اقدام باقی مانده است."
    : "امتیاز اقدام تمام شده؛ دور را به پایان برسانید.";
  renderCard();
  renderMap();
  renderMarket();
  renderCounterparty();
  renderProjects();
  renderContracts();
  renderReceivables();
  renderPayables();
  renderFinancing();
  renderInteractionPanels();
  if (state.market.currentCard) {
    document.querySelectorAll("button, input, select").forEach((element) => {
      if (element.id === "exportSave" || element.id === "importSave" || element.closest("#currentCard") || element.closest("#decisionActions") || element.closest("#gameBook .book-navigation") || element.closest("#interactionCenter") || element.id === "openDecision" || element.id === "returnToMap") return;
      element.disabled = true;
    });
  }
  enhanceIconography();
}

function renderInteractionPanels() {
 state.history.turnReports ??= [];
 state.history.reflections ??= [];
 const current=state.map.nodes[state.map.currentNodeId], visited=state.map.visitedNodeIds.length, remaining=state.player.actionPoints, card=state.market.currentCard;
 $("#guideObjective").textContent=card?"کارت «"+card.title+"» را بررسی و تعیین تکلیف کنید.":remaining>0?"ایستگاه بعدی را از نقشه انتخاب کنید.":"دور را ببندید و تسویه ماهانه را ببینید.";
 $("#guideDescription").textContent="موقعیت: "+(nodeNames[current.id]||current.title)+" · اقدام باقی‌مانده: "+remaining+" از "+state.player.maxActionPoints+(card?" · یک کارت فعال منتظر تصمیم شماست.":" · هر حرکت یک امتیاز اقدام مصرف می‌کند.");
 $("#guideProgressBar").style.width=Math.min(100,visited/5*100)+"%"; $("#guideProgressText").textContent=visited+" از ۵ ایستگاه بازدید شده";
 if(!card){ $("#coachTitle").textContent="هنوز کارتی برای بررسی ندارید."; $("#coachChecks").innerHTML="<p>پس از ورود به ایستگاهی که کارت دارد، هزینه، درآمد، ریسک و توان پرداخت در اینجا نمایش داده می‌شود.</p>";}
 else {
 const expense=card.type==="expense", net=(card.monthlyRevenueMinor||0)-(card.monthlyCostMinor||0), available=state.player.cashMinor-state.player.reservedCashMinor, canPay=available>=card.costMinor;
 $("#coachTitle").textContent="بررسی پیش از «"+card.title+"»";
 const rows=[["وجه نقد قابل استفاده",money(available)+" واحد خرد"],[expense?"مبلغ هزینه":"سرمایه اولیه",money(card.costMinor)+" واحد خرد"],[expense?"توان پرداخت":"مانده پس از پرداخت",expense?(canPay?"کافی است":"کافی نیست"):money(available-card.costMinor)+" واحد خرد"],...(expense?[["هزینه تعویق",(card.deferFeeBps/100)+"%"]]:[["درآمد دوره‌ای",money(card.monthlyRevenueMinor)+" واحد خرد"],["هزینه دوره‌ای",money(card.monthlyCostMinor)+" واحد خرد"],["خالص دوره‌ای محاسباتی",money(net)+" واحد خرد"],["ریسک اعلام‌شده",String(card.risk)]]),["امتیاز اقدام باقی‌مانده",String(remaining)]];
 $("#coachChecks").innerHTML=rows.map(([label,value])=>'<div class="coach-row"><span>'+esc(label)+'</span><strong>'+esc(value)+'</strong></div>').join("");
 }
 const events=state.history.outcomes.slice(-8).reverse().map(fmtEvent);
 $("#interactionJournal").innerHTML=events.length?events.map(item=>"<li>"+esc(item)+"</li>").join(""):"<li>هنوز رویدادی ثبت نشده است.</li>";
 const decisions=state.history.reflections.slice(-12).reverse();
 $("#decisionHistory").innerHTML=decisions.length?decisions.map(item=>"<li><strong>دور "+esc(String(item.turn))+" · "+esc(item.title)+"</strong><br>"+esc(item.choice)+(item.reason?"<br><span>"+esc(item.reason)+"</span>":"<br><span>دلیلی ثبت نشده است.</span>")+"</li>").join(""):"<li>هنوز تصمیم کارتی ثبت نشده است.</li>";
 const reports=state.history.turnReports.slice(-6).reverse();
 $("#roundReportRows").innerHTML=reports.length?reports.map(report=>'<article class="round-report-card"><strong>دور '+esc(String(report.turn))+'</strong><div class="coach-row"><span>وجه نقد</span><strong>'+money(report.startCashMinor)+' ← '+money(report.endCashMinor)+' ('+(report.endCashMinor-report.startCashMinor>=0?"+":"")+money(report.endCashMinor-report.startCashMinor)+')</strong></div><div class="coach-row"><span>ارزش مالکانه</span><strong>'+money(report.startEquityMinor)+' ← '+money(report.endEquityMinor)+' ('+(report.endEquityMinor-report.startEquityMinor>=0?"+":"")+money(report.endEquityMinor-report.startEquityMinor)+')</strong></div><div class="coach-row"><span>بدهی و بهره</span><strong>'+money(report.startDebtMinor)+' ← '+money(report.endDebtMinor)+'</strong></div><div class="coach-row"><span>اقدام‌ها / فرصت‌ها</span><strong>'+report.actionCount+' اقدام · '+report.accepted+' پذیرش · '+report.declined+' رد</strong></div></article>').join(""):"<p>پس از پایان اولین دور، گزارش مقایسه ابتدا و انتهای دور ساخته می‌شود.</p>";
 const activeCard=state.market.currentCard, availableCash=state.player.cashMinor-state.player.reservedCashMinor;
 if(!activeCard){$("#forecastTitle").textContent="کارت فعالی وجود ندارد.";$("#forecastRows").innerHTML="<p>برای مشاهده پیش‌نمایش، از نقشه وارد یک ایستگاه شوید.</p>";$("#compareTitle").textContent="گزینه‌ای برای مقایسه نیست.";$ ("#compareRows").innerHTML="<p>گزینه‌های مجاز کارت فعلی اینجا ظاهر می‌شوند.</p>";}
 else {
  const expense=activeCard.type==="expense", fee=expense?Math.round(activeCard.costMinor*activeCard.deferFeeBps/10000):0, net=(activeCard.monthlyRevenueMinor||0)-(activeCard.monthlyCostMinor||0);
  $("#forecastTitle").textContent=activeCard.title;
  const forecastRows=expense?[["اثر فوری · پرداخت", "-"+money(activeCard.costMinor)+" نقدینگی"],["اثر فوری · تعویق","بدون پرداخت نقدی اکنون"],["بدهی پس از تعویق",money(activeCard.costMinor+fee)],["کارمزد تعویق",money(fee)],["برچسب","هزینه قطعی؛ انتخاب زمان پرداخت"]]:[["اثر فوری بر نقدینگی","-"+money(activeCard.costMinor)],["مانده نقدی در صورت پذیرش",money(availableCash-activeCard.costMinor)],["تغییر دارایی ثابت","+ "+money(activeCard.costMinor)],["خالص دوره‌ای مدل",money(net)],["درآمد / هزینه دوره‌ای",money(activeCard.monthlyRevenueMinor)+" / "+money(activeCard.monthlyCostMinor)],["ریسک اعلام‌شده",String(activeCard.risk)],["برچسب","خالص دوره‌ای برآوردی؛ تحقق نامطمئن"]];
  $("#forecastRows").innerHTML=forecastRows.map(([k,v])=>'<div class="coach-row"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>').join("");
  $("#compareTitle").textContent=expense?"پرداخت فوری در برابر تعویق":"پذیرش فرصت در برابر رد آن";
  const options=expense?[{name:"پرداخت فوری",cash:availableCash-activeCard.costMinor,debt:state.player.operatingPayablesMinor,fee:0,description:"کاهش نقدینگی؛ بدون کارمزد تعویق"},{name:"تعویق",cash:availableCash,debt:state.player.operatingPayablesMinor+activeCard.costMinor+fee,fee,description:"حفظ نقدینگی فعلی؛ ایجاد بدهی و کارمزد"}]:[{name:"پذیرش",cash:availableCash-activeCard.costMinor,asset:state.player.fixedAssetsMinor+activeCard.costMinor,net,description:"تبدیل نقدینگی به دارایی؛ درآمد آینده تضمین نیست"},{name:"رد فرصت",cash:availableCash,asset:state.player.fixedAssetsMinor,net:0,description:"بدون تغییر مالی از این کارت؛ حفظ نقدینگی"}];
  $("#compareRows").innerHTML=options.map(option=>'<article class="comparison-option"><strong>'+esc(option.name)+'</strong><p>'+esc(option.description)+'</p><div class="coach-row"><span>وجه نقد آزاد</span><strong>'+money(option.cash)+'</strong></div>'+(expense?'<div class="coach-row"><span>بدهی عملیاتی مدل</span><strong>'+money(option.debt)+'</strong></div><div class="coach-row"><span>کارمزد</span><strong>'+money(option.fee)+'</strong></div>':'<div class="coach-row"><span>دارایی ثابت مدل</span><strong>'+money(option.asset)+'</strong></div><div class="coach-row"><span>خالص دوره‌ای</span><strong>'+money(option.net)+'</strong></div>')+'</article>').join("");
 }

}
function setInteractionPanel(name){activeInteractionPanel=name;document.querySelectorAll("[data-panel-tab]").forEach(button=>{const active=button.dataset.panelTab===name;button.classList.toggle("is-selected",active);button.setAttribute("aria-selected",String(active));});document.querySelectorAll("[data-panel-content]").forEach(panel=>{panel.hidden=panel.dataset.panelContent!==name;});}
function act(type, payload) {
  const cardBefore = type === "RESOLVE_CARD" && state.market.currentCard ? { ...state.market.currentCard } : null;
  const reflectionReason = cardBefore ? ($("#decisionReflection")?.value || "").trim().slice(0, 280) : "";
  const turnBefore = type === "END_TURN" ? (state.history.turnStarts.find(item => item.turn === state.campaign.turn) || {
    turn: state.campaign.turn,
    cashMinor: state.player.cashMinor,
    equityMinor: state.player.equityMinor,
    debtMinor: state.player.debtPrincipalMinor + state.player.interestPayableMinor
  }) : null;
  const ok = dispatch(type, payload);
  if (ok) {
    if (cardBefore) {
      const choice = payload.defer ? "تعویق با کارمزد" : payload.decision === "decline" ? "رد فرصت" : cardBefore.type === "expense" ? "پرداخت هزینه" : "پذیرش فرصت";
      const outcome = state.history.outcomes.filter(item => item.turn === state.campaign.turn && item.cardId === cardBefore.id).slice(-1)[0];
      state.history.reflections.push({
        turn: state.campaign.turn,
        cardId: cardBefore.id,
        title: cardBefore.title,
        choice,
        reason: reflectionReason,
        outcomeType: outcome?.type || null
      });
      save();
      renderInteractionPanels();
    }
    if (turnBefore) {
      const turnEvents = state.history.outcomes.filter(item => item.turn === turnBefore.turn);
      const turnActions = state.history.actions.filter(item => item.turn === turnBefore.turn);
      state.history.turnReports.push({
        turn: turnBefore.turn,
        startCashMinor: turnBefore.cashMinor,
        endCashMinor: state.player.cashMinor,
        startEquityMinor: turnBefore.equityMinor,
        endEquityMinor: state.player.equityMinor,
        startDebtMinor: turnBefore.debtMinor,
        endDebtMinor: state.player.debtPrincipalMinor + state.player.interestPayableMinor,
        actionCount: turnActions.length,
        accepted: turnEvents.filter(item => item.type === "card-opportunity-accepted" || item.type === "card-expense-resolved").length,
        declined: turnEvents.filter(item => item.type === "card-declined").length,
        eventCount: turnEvents.length
      });
      state.history.turnStarts.push({ turn: state.campaign.turn, cashMinor: state.player.cashMinor, equityMinor: state.player.equityMinor, debtMinor: state.player.debtPrincipalMinor + state.player.interestPayableMinor });
      save();
      renderInteractionPanels();
    }
    showNotice("اقدام ثبت شد.", "success");
    if (type === "MOVE_TO_NODE") flipBook("event");
    if (type === "RESOLVE_CARD") {
      const last = state.history.outcomes[state.history.outcomes.length - 1];
      $("#bookResult").textContent = last ? fmtEvent(last) : "تصمیم ثبت شد و وضعیت مالی به‌روزرسانی شد.";
      flipBook("result");
    }
    if (type === "END_TURN") flipBook("map");
  }
}

function startNew() {
  state = createInitialGameState({ seed: Math.floor(Date.now() % 2147483647), cashMinor: 500000 });
  state.history.turnReports = [];
  state.history.turnStarts = [{ turn: state.campaign.turn, cashMinor: state.player.cashMinor, equityMinor: state.player.equityMinor, debtMinor: state.player.debtPrincipalMinor + state.player.interestPayableMinor }];
  save();
  render();
  renderEvents([]);
  showNotice("کمپین تازه آغاز شد؛ با حرکت در مسیر، کارت‌های خرید، سرمایه‌گذاری و هزینه دریافت می‌کنید.", "info");
}

function loadSaved() {
  const raw = localStorage.getItem(SAVE_KEY);
  if (raw) {
    try {
      state = decodeSave(raw);
      ensureCardState();
      render();
      renderEvents([]);
      return "loaded";
    } catch (error) {
      recoveryRaw = raw;
      setRecoveryLock(true);
      $("#saveState").textContent = "ذخیره خراب است؛ داده حفظ شده";
      $("#legacyWarning").hidden = false;
      $("#legacyWarning").textContent = "ذخیره فعلی قابل خواندن نیست. برای جلوگیری از حذف اطلاعات، کمپین تازه به‌صورت خودکار ساخته نمی‌شود. ابتدا از دکمه «خروجی ذخیره» نسخه خام را دریافت کنید یا یک فایل ذخیره معتبر وارد کنید. ذخیره اصلی تا آن زمان دست‌نخورده می‌ماند.";
      showNotice("ذخیره نسخه جدید قابل خواندن نیست؛ داده اصلی حفظ شد. " + error.message, "error");
      return "blocked";
    }
  }
  for (const key of LEGACY_KEYS) {
    const legacy = localStorage.getItem(key);
    if (legacy) {
      try {
        detectLegacySave(legacy, key);
        $("#legacyWarning").hidden = false;
        $("#legacyWarning").textContent = "یک ذخیره قدیمی (" + key + ") پیدا شد. این نسخه هنوز مهاجرت امن آن را پشتیبانی نمی‌کند؛ داده قدیمی حذف یا بازنویسی نمی‌شود. برای حفظ آن، از صفحه نسخه قبلی استفاده کنید.";
      } catch (error) {
        $("#legacyWarning").hidden = false;
        $("#legacyWarning").textContent = "یک داده قدیمی یا ناشناخته در " + key + " وجود دارد. آن را حذف یا بازنویسی نمی‌کنیم.";
      }
    }
  }
  return "empty";
}

$("#interactionCenter").addEventListener("click",event=>{const tab=event.target.closest("[data-panel-tab]");if(tab)setInteractionPanel(tab.dataset.panelTab);});
$("#fontToggle").addEventListener("click",event=>{const on=document.body.classList.toggle("large-game-text");event.currentTarget.setAttribute("aria-pressed",String(on));event.currentTarget.textContent=on?"اندازه نوشته عادی":"بزرگ‌کردن نوشته";});
$("#contrastToggle").addEventListener("click",event=>{const on=document.body.classList.toggle("high-game-contrast");event.currentTarget.setAttribute("aria-pressed",String(on));event.currentTarget.textContent=on?"کنتراست عادی":"کنتراست بیشتر";});
$("#motionToggle").addEventListener("click",event=>{const on=document.body.classList.toggle("reduced-game-motion");event.currentTarget.setAttribute("aria-pressed",String(on));event.currentTarget.textContent=on?"حرکت عادی":"کاهش حرکت";});
$("#bookPrev").addEventListener("click", () => {
  const index = bookPageOrder.indexOf(bookPage);
  if (index > 0) flipBook(bookPageOrder[index - 1]);
});
$("#bookNext").addEventListener("click", () => {
  if (bookPage === "welcome") return flipBook("map");
  if (bookPage === "event") return flipBook(state.market.currentCard ? "decision" : "finance");
  if (bookPage === "result") return flipBook("map");
  const index = bookPageOrder.indexOf(bookPage);
  if (index < bookPageOrder.length - 1) flipBook(bookPageOrder[index + 1]);
});
$("#startGame").addEventListener("click", () => flipBook("map"));
$("#openDecision").addEventListener("click", () => {
  if (state.market.currentCard) flipBook("decision");
  else showNotice("در این ایستگاه کارت فعالی برای تصمیم‌گیری وجود ندارد.", "info");
});
$("#returnToMap").addEventListener("click", () => flipBook("map"));
$("#startNew").addEventListener("click", () => {
  if (!state) return showNotice("برای شروع کمپین تازه، ابتدا یک ذخیره معتبر وارد کنید.", "error");
  if (confirm("کمپین تازه بسازیم؟ ذخیره فعلی نسخه جدید جایگزین می‌شود.")) startNew();
});
$("#endTurn").addEventListener("click", () => act("END_TURN"));
$("#decisionActions").addEventListener("click", (event) => {
  const button = event.target.closest("[data-card-decision]");
  if (!button || !state.market.currentCard) return;
  const decision = button.dataset.cardDecision;
  act("RESOLVE_CARD", { cardId: state.market.currentCard.id, decision: decision === "defer" ? "accept" : decision, defer: decision === "defer" });
});
$("#mapLinks").addEventListener("click", (event) => {
  const button = event.target.closest("[data-move]");
  if (button) act("MOVE_TO_NODE", { nodeId: button.dataset.move });
});
$("#verifyActor").addEventListener("click", (event) => act("VERIFY_COUNTERPARTY", { actorId: event.currentTarget.dataset.actor }));
$("#projectCatalog").addEventListener("click", (event) => {
  const button = event.target.closest("[data-project]");
  if (button) act("ACQUIRE_PROJECT", { projectId: button.dataset.project });
});
$("#ownedProjects").addEventListener("click", (event) => {
  const button = event.target.closest("[data-systemize]");
  if (button) act("SYSTEMIZE_PROJECT", { projectId: button.dataset.systemize });
});
$("#contractList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-fulfill]");
  if (!button) return;
  const contract = state.player.contracts.find((item) => item.id === button.dataset.fulfill);
  if (!contract) return;
  if (contract.kind === "purchase") act("BUY_INVENTORY", { contractId: contract.id });
  else act("SELL_INVENTORY", {
    contractId: contract.id,
    cashReceivedMinor: Math.min(contract.totalMinor, Math.max(0, Number($("#cashReceived").value) || 0))
  });
});
$("#collectDue").addEventListener("click", () => act("COLLECT_RECEIVABLES"));
$("#badDebtList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-recover]");
  if (button) act("RECOVER_BAD_DEBT", { receivableId: button.dataset.recover });
});
$("#paySupplier").addEventListener("click", () => act("PAY_SUPPLIER"));
$("#payableList").addEventListener("click", (event) => {
  const button = event.target.closest("[data-restructure]");
  if (button) act("RESTRUCTURE_PAYABLE", { payableId: button.dataset.restructure, extraTurns: 2 });
});
$("#inspectMarket").addEventListener("click", () => act("INSPECT_MARKET", { sectorId: $("#sector").value }));
$("#purchaseForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.map.currentNodeId !== "supplier-lane") return showNotice("برای خرید باید در راسته تأمین‌کنندگان باشید.", "error");
  const data = new FormData(event.currentTarget);
  const id = "buy-" + state.campaign.turn + "-" + (state.history.actions.length + 1);
  act("NEGOTIATE_CONTRACT", {
    contractId: id, kind: "purchase", actorId: "supplierNorth",
    unitPriceMinor: Number(data.get("unitPrice")), quantity: Number(data.get("quantity")),
    paymentTermsTurns: Number(data.get("terms"))
  });
});
$("#saleForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (state.map.currentNodeId !== "customer-square") return showNotice("برای فروش باید در میدان مشتریان باشید.", "error");
  const data = new FormData(event.currentTarget);
  const id = "sell-" + state.campaign.turn + "-" + (state.history.actions.length + 1);
  act("NEGOTIATE_CONTRACT", {
    contractId: id, kind: "sale", actorId: "customerLocal",
    unitPriceMinor: Number(data.get("unitPrice")), quantity: Number(data.get("quantity")),
    paymentTermsTurns: Number(data.get("terms"))
  });
});
$("#loanForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  act("TAKE_LOAN", {
    loanId: "loan-" + state.campaign.turn + "-" + (state.history.actions.length + 1),
    amountMinor: Number(data.get("amount")), rateBps: Number(data.get("rate"))
  });
});
$("#debtForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  act("PAY_DEBT", {
    principalMinor: Number(data.get("principal")) || 0,
    interestMinor: Number(data.get("interest")) || 0
  });
});

$("#financingOpenForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const id = "fin-" + state.campaign.turn + "-" + (state.history.actions.length + 1);
  dispatch("OPEN_FINANCING", {
    id, instrumentId: String(data.get("instrumentId")), amountMinor: Number(data.get("amountMinor")),
    feeBps: Number(data.get("feeBps") || 0), rateBps: Number(data.get("rateBps") || 100),
    termTurns: Number(data.get("termTurns") || 6), periodicPaymentMinor: Number(data.get("periodicPaymentMinor") || 0),
    dilutionBps: Number(data.get("dilutionBps") || 1000), shareBps: Number(data.get("shareBps") || 2000),
    capMinor: Number(data.get("capMinor") || 0), dueTurns: Number(data.get("dueTurns") || 2)
  });
});
$("#financingAgreements").addEventListener("click", (event) => {
  const button = event.target.closest("[data-finance-settle]");
  if (!button) return;
  const id = button.dataset.financeSettle;
  const card = button.closest(".finance-agreement");
  const kind = button.dataset.financeKind;
  if (kind === "debt") {
    dispatch("SETTLE_FINANCING", { id, principalMinor: Number(card.querySelector("[data-principal]").value), interestMinor: Number(card.querySelector("[data-interest]").value) });
  } else if (kind === "lease") {
    dispatch("SETTLE_FINANCING", { id, amountMinor: Number(button.dataset.amount) });
  } else if (kind === "contingent") {
    dispatch("SETTLE_FINANCING", { id, called: true, amountMinor: Number(card.querySelector("[data-amount-input]").value) });
  } else if (kind === "preorder") {
    dispatch("FULFILL_PREORDER", { id, amountMinor: Number(card.querySelector("[data-amount-input]").value) });
  } else if (kind === "profit-share") {
    dispatch("SETTLE_FINANCING", { id, profitMinor: Number(card.querySelector("[data-profit-input]").value) });
  }
});

$("#exportSave").addEventListener("click", () => {
  const content = state ? encodeSave(state) : recoveryRaw;
  if (typeof content !== "string" || content.length === 0) {
    return showNotice("ذخیره‌ای برای خروجی گرفتن در دسترس نیست.", "error");
  }
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = state ? "masir-sarvat-save-v1.json" : "masir-sarvat-recovery-raw.txt";
  link.click();
  URL.revokeObjectURL(url);
});
$("#importSave").addEventListener("change", async (event) => {
  const file = event.target.files?.[0];
  if (!file) return;
  try {
    const imported = decodeSave(await file.text());
    if (!confirm("ذخیره واردشده جایگزین کمپین فعلی نسخه جدید شود؟")) return;
    state = imported;
    ensureCardState();
    save({ replaceCorrupt: true });
    setRecoveryLock(false);
    render();
    renderEvents([]);
    showNotice("ذخیره نسخه جدید وارد شد.", "success");
  } catch (error) {
    showNotice("فایل ذخیره معتبر نیست: " + error.message, "error");
  } finally {
    event.target.value = "";
  }
});

const startupStatus = loadSaved();
if (startupStatus === "empty") startNew();
else if (startupStatus === "loaded" && state.market.currentCard) flipBook("event");
setInteractionPanel("guide");
