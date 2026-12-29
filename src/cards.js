// Original, deterministic event-card deck for the economic decision loop.
// Values are fictional game units (minor units), not real market prices.
export const CARD_DECK = Object.freeze([
  { id:"used-van", type:"buy", title:"خرید خودروی حمل‌ونقل", category:"فرصت خرید", description:"یک خودروی کارکرده برای تحویل سفارش‌ها عرضه شده است.", costMinor:65000, monthlyRevenueMinor:18000, monthlyCostMinor:6500, systemizationCostMinor:12000, sectorId:"trade", risk:"متوسط", rationale:"هزینه اولیه در برابر درآمد تکرارشونده و هزینه نگهداری." },
  { id:"repair-tools", type:"buy", title:"خرید ابزار تعمیرگاهی", category:"فرصت خرید", description:"مجموعه ابزار با امکان گرفتن سفارش‌های تعمیر بیشتر.", costMinor:48000, monthlyRevenueMinor:15000, monthlyCostMinor:4000, systemizationCostMinor:10000, sectorId:"operations", risk:"کم", rationale:"دارایی مولد است؛ درآمد به تقاضا و اجرای سفارش وابسته است." },
  { id:"small-franchise", type:"invest", title:"مشارکت در واحد خدماتی", category:"فرصت سرمایه‌گذاری", description:"برای خرید سهمی از یک واحد خدماتی شریک می‌پذیرند.", costMinor:85000, monthlyRevenueMinor:26000, monthlyCostMinor:11000, systemizationCostMinor:14000, sectorId:"general", risk:"متوسط", rationale:"بازده بالقوه بالاتر با ریسک اجرا و هزینه جاری." },
  { id:"cold-storage", type:"invest", title:"سرمایه‌گذاری در سردخانه کوچک", category:"فرصت سرمایه‌گذاری", description:"ظرفیت نگهداری کالا برای قراردادهای فصلی فراهم است.", costMinor:110000, monthlyRevenueMinor:34000, monthlyCostMinor:17000, systemizationCostMinor:18000, sectorId:"supply", risk:"زیاد", rationale:"درآمد بیشتر اما سرمایه قفل‌شده و هزینه عملیاتی بالاتر." },
  { id:"online-sales", type:"invest", title:"راه‌اندازی فروش آنلاین", category:"فرصت سرمایه‌گذاری", description:"راه‌اندازی کانال فروش با هزینه اولیه و نگهداری محدود.", costMinor:38000, monthlyRevenueMinor:16000, monthlyCostMinor:5000, systemizationCostMinor:9000, sectorId:"demand", risk:"متوسط", rationale:"هزینه ورود کمتر؛ فروش به تقاضا و بازاریابی وابسته است." },
  { id:"delivery-contract", type:"buy", title:"خرید حق بهره‌برداری مسیر توزیع", category:"فرصت خرید", description:"حق بهره‌برداری یک مسیر توزیع محلی با مشتریان اولیه.", costMinor:72000, monthlyRevenueMinor:23000, monthlyCostMinor:9000, systemizationCostMinor:13000, sectorId:"trade", risk:"متوسط", rationale:"درآمد تکرارشونده در برابر هزینه نیروی انسانی و اجرا." },
  { id:"equipment-repair", type:"expense", title:"خرابی تجهیزات", category:"هزینه پیش‌بینی‌نشده", description:"برای ادامه فعالیت، تعمیر فوری تجهیزات لازم است.", costMinor:16000, deferFeeBps:1200, rationale:"پرداخت فوری نقدینگی را کم می‌کند؛ تعویق، بدهی و کارمزد می‌سازد." },
  { id:"permit-renewal", type:"expense", title:"تمدید مجوز فعالیت", category:"هزینه دوره‌ای", description:"مجوز فعالیت باید تمدید شود تا وقفه عملیاتی ایجاد نشود.", costMinor:9000, deferFeeBps:800, rationale:"هزینه جاری است و دارایی جدید ایجاد نمی‌کند." },
  { id:"urgent-shipment", type:"expense", title:"هزینه حمل فوری", category:"هزینه عملیاتی", description:"برای تحویل به‌موقع سفارش، حمل جایگزین لازم شده است.", costMinor:12500, deferFeeBps:1000, rationale:"هزینه برای حفظ قرارداد است؛ تعویق ممکن است گران‌تر تمام شود." },
  { id:"insurance-premium", type:"expense", title:"حق‌بیمه دوره‌ای", category:"هزینه محافظتی", description:"پرداخت حق‌بیمه برای حفظ پوشش دارایی‌های عملیاتی.", costMinor:7500, deferFeeBps:500, rationale:"هزینه قطعی در برابر کاهش بخشی از زیان‌های احتمالی آینده." },
  { id:"quality-upgrade", type:"invest", title:"ارتقای کنترل کیفیت", category:"فرصت سرمایه‌گذاری", description:"تجهیزات کنترل کیفیت می‌تواند دوباره‌کاری و مرجوعی را کاهش دهد.", costMinor:54000, monthlyRevenueMinor:12000, monthlyCostMinor:2500, systemizationCostMinor:11000, sectorId:"operations", risk:"کم", rationale:"اثر اقتصادی از کاهش خطا و افزایش ظرفیت می‌آید، نه سود تضمینی." },
  { id:"warehouse-rack", type:"buy", title:"خرید قفسه انبار", category:"فرصت خرید", description:"قفسه‌بندی ظرفیت نگهداری و آماده‌سازی سفارش را افزایش می‌دهد.", costMinor:42000, monthlyRevenueMinor:13000, monthlyCostMinor:3500, systemizationCostMinor:8000, sectorId:"supply", risk:"کم", rationale:"سرمایه‌گذاری کوچک با هزینه نگهداری پایین." }
]);

export function drawCard(seed, counter, previousId = null, nodeId = "local-market") {
  const nodePools = {
    "supplier-lane": CARD_DECK.filter(card => card.type === "buy"),
    "trade-hub": CARD_DECK.filter(card => card.type === "invest"),
    workshop: CARD_DECK.filter(card => card.type === "expense"),
    "customer-square": CARD_DECK.filter(card => card.type !== "expense"),
    "local-market": CARD_DECK.filter(card => card.type !== "expense")
  };
  const pool = nodePools[nodeId] || CARD_DECK;
  const first = randomIndex(seed, counter, pool.length);
  let card = pool[first];
  if (card.id === previousId && pool.length > 1) card = pool[(first + 1) % pool.length];
  return { ...card, drawnAtNodeId: nodeId };
}

function randomIndex(seed, counter, length) {
  // Keep the deck deterministic and independent of market/deal RNG streams.
  let x = (seed ^ Math.imul(counter + 1, 0x9e3779b1)) >>> 0;
  x ^= x >>> 16; x = Math.imul(x, 0x7feb352d);
  x ^= x >>> 15; x = Math.imul(x, 0x846ca68b);
  x ^= x >>> 16;
  return (x >>> 0) % length;
}
