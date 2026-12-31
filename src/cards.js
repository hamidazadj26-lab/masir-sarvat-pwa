// Original, deterministic event-card deck for the economic decision loop.
import { DIGITAL_OPPORTUNITIES, PROPERTY_ASSETS } from "./opportunity-library.js";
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

  ,{ id:"handcart",type:"buy",title:"خرید چرخ‌دستی حمل بار",category:"فرصت خرید",description:"وسیله‌ای ساده برای جابه‌جایی سفارش‌های کوچک تهیه کنید.",costMinor:18000,monthlyRevenueMinor:6500,monthlyCostMinor:1800,systemizationCostMinor:3500,sectorId:"trade",risk:"کم",rationale:"سرمایه اولیه کم است؛ ظرفیت درآمد به تعداد سفارش وابسته است." }
  ,{ id:"workbench",type:"buy",title:"خرید میزکار صنعتی",category:"فرصت خرید",description:"میزکار مقاوم برای افزایش ظرفیت تعمیر و مونتاژ.",costMinor:32000,monthlyRevenueMinor:10500,monthlyCostMinor:2800,systemizationCostMinor:6000,sectorId:"operations",risk:"کم",rationale:"دارایی عملیاتی با هزینه نگهداری محدود." }
  ,{ id:"spare-parts-stock",type:"buy",title:"تهیه موجودی قطعات پرمصرف",category:"فرصت خرید",description:"موجودی قطعات پرمصرف برای پاسخ سریع‌تر به سفارش‌ها.",costMinor:39000,monthlyRevenueMinor:12500,monthlyCostMinor:4200,systemizationCostMinor:7000,sectorId:"supply",risk:"متوسط",rationale:"فروش به گردش موجودی و تقاضای واقعی وابسته است." }
  ,{ id:"packing-machine",type:"buy",title:"خرید دستگاه بسته‌بندی",category:"فرصت خرید",description:"دستگاه نیمه‌دستی برای آماده‌سازی سفارش‌ها.",costMinor:57000,monthlyRevenueMinor:17000,monthlyCostMinor:5200,systemizationCostMinor:9500,sectorId:"operations",risk:"متوسط",rationale:"ظرفیت بیشتر در برابر هزینه تعمیر و اپراتور." }
  ,{ id:"market-stall",type:"buy",title:"تجهیز غرفه فروش",category:"فرصت خرید",description:"غرفه کوچک برای عرضه مستقیم محصولات محلی.",costMinor:46000,monthlyRevenueMinor:14500,monthlyCostMinor:6200,systemizationCostMinor:8000,sectorId:"demand",risk:"متوسط",rationale:"فروش مستقیم می‌تواند حاشیه را بهتر کند؛ مکان و تقاضا تعیین‌کننده‌اند." }
  ,{ id:"used-laptop",type:"buy",title:"خرید رایانه کارکرده",category:"فرصت خرید",description:"رایانه‌ای برای ثبت سفارش، حسابداری و پیگیری مشتری.",costMinor:35000,monthlyRevenueMinor:9000,monthlyCostMinor:1800,systemizationCostMinor:5500,sectorId:"general",risk:"کم",rationale:"ابزار پشتیبان کسب‌وکار؛ درآمد غیرمستقیم و وابسته به استفاده." }
  ,{ id:"repair-bench",type:"invest",title:"راه‌اندازی میز تعمیر تخصصی",category:"فرصت سرمایه‌گذاری",description:"تجهیز یک ایستگاه کوچک برای تعمیرات تخصصی.",costMinor:68000,monthlyRevenueMinor:22000,monthlyCostMinor:9500,systemizationCostMinor:12000,sectorId:"operations",risk:"متوسط",rationale:"درآمد بالقوه در برابر مهارت و هزینه جاری." }
  ,{ id:"local-delivery",type:"invest",title:"ایجاد ناوگان پیک محلی",category:"فرصت سرمایه‌گذاری",description:"هماهنگی چند پیک برای تحویل سفارش‌های محلی.",costMinor:92000,monthlyRevenueMinor:29000,monthlyCostMinor:18000,systemizationCostMinor:16000,sectorId:"trade",risk:"زیاد",rationale:"ظرفیت درآمد بیشتر همراه با هزینه نیروی انسانی." }
  ,{ id:"training-course",type:"invest",title:"آموزش مهارت تخصصی",category:"فرصت سرمایه‌گذاری",description:"هزینه آموزش برای ارائه خدمت تخصصی‌تر.",costMinor:24000,monthlyRevenueMinor:11000,monthlyCostMinor:2500,systemizationCostMinor:6500,sectorId:"general",risk:"متوسط",rationale:"بازده به کیفیت یادگیری و جذب مشتری وابسته است." }
  ,{ id:"online-catalog",type:"invest",title:"ساخت کاتالوگ دیجیتال",category:"فرصت سرمایه‌گذاری",description:"کاتالوگ محصولات برای معرفی و دریافت سفارش.",costMinor:21000,monthlyRevenueMinor:8500,monthlyCostMinor:1700,systemizationCostMinor:5000,sectorId:"demand",risk:"کم",rationale:"هزینه ورود محدود؛ فروش تضمین‌شده نیست." }
  ,{ id:"bulk-supplier",type:"invest",title:"قرارداد تأمین عمده",category:"فرصت سرمایه‌گذاری",description:"دسترسی به قیمت بهتر در صورت خرید و گردش منظم.",costMinor:76000,monthlyRevenueMinor:24500,monthlyCostMinor:14500,systemizationCostMinor:11000,sectorId:"supply",risk:"زیاد",rationale:"سرمایه در گردش و تعهد خرید، ریسک اصلی‌اند." }
  ,{ id:"quality-testing",type:"invest",title:"تجهیز میز کنترل کیفیت",category:"فرصت سرمایه‌گذاری",description:"ابزار آزمون برای کاهش خطا و مرجوعی.",costMinor:44000,monthlyRevenueMinor:13500,monthlyCostMinor:3000,systemizationCostMinor:8500,sectorId:"operations",risk:"کم",rationale:"ارزش از کاهش دوباره‌کاری و اعتماد مشتری ایجاد می‌شود." }
  ,{ id:"rent-increase",type:"expense",title:"افزایش اجاره محل",category:"هزینه پیش‌بینی‌نشده",description:"مالک مبلغی بابت تمدید محل کار مطالبه کرده است.",costMinor:22000,deferFeeBps:1400,rationale:"تعویق هزینه ممکن است کارمزد و تعهد بیشتری بسازد."}
  ,{ id:"tool-breakage",type:"expense",title:"شکستگی ابزار اصلی",category:"هزینه عملیاتی",description:"ابزار کلیدی از کار افتاده و باید تعمیر یا جایگزین شود.",costMinor:14500,deferFeeBps:1000,rationale:"توقف کار نیز می‌تواند هزینه فرصت ایجاد کند."}
  ,{ id:"customer-return",type:"expense",title:"مرجوعی سفارش مشتری",category:"هزینه خدمات",description:"یک سفارش به دلیل ایراد باید اصلاح یا جایگزین شود.",costMinor:11500,deferFeeBps:900,rationale:"کیفیت پایین می‌تواند هزینه مستقیم و اعتباری داشته باشد."}
  ,{ id:"utility-bill",type:"expense",title:"قبض انرژی کارگاه",category:"هزینه دوره‌ای",description:"هزینه برق و انرژی دوره جاری سررسید شده است.",costMinor:8200,deferFeeBps:700,rationale:"هزینه جاری برای ادامه فعالیت ضروری است."}
  ,{ id:"vehicle-service",type:"expense",title:"سرویس وسیله حمل",category:"هزینه نگهداری",description:"سرویس دوره‌ای وسیله حمل برای جلوگیری از خرابی بیشتر.",costMinor:10500,deferFeeBps:800,rationale:"نگهداری پیشگیرانه در برابر ریسک توقف کار."}
  ,{ id:"staff-absence",type:"expense",title:"جایگزینی نیروی غایب",category:"هزینه عملیاتی",description:"برای تحویل سفارش، نیروی جایگزین موقت لازم است.",costMinor:13500,deferFeeBps:1000,rationale:"هزینه فوری در برابر حفظ زمان تحویل."}
  ,{ id:"storage-fee",type:"expense",title:"هزینه انبارداری",category:"هزینه دوره‌ای",description:"هزینه نگهداری موجودی در انبار سررسید شده است.",costMinor:6900,deferFeeBps:600,rationale:"انباشت موجودی بدون گردش، هزینه ایجاد می‌کند."}
  ,{ id:"late-delivery",type:"expense",title:"جریمه تأخیر تحویل",category:"هزینه قراردادی",description:"تأخیر در تحویل موجب مطالبه جریمه شده است.",costMinor:17500,deferFeeBps:1200,rationale:"زمان‌بندی و ظرفیت اجرا بر سودآوری اثر می‌گذارند."}
  ,{ id:"marketing-campaign",type:"invest",title:"تبلیغ محلی هدفمند",category:"فرصت سرمایه‌گذاری",description:"اجرای تبلیغ محدود برای جذب مشتریان نزدیک.",costMinor:28000,monthlyRevenueMinor:10500,monthlyCostMinor:3800,systemizationCostMinor:6500,sectorId:"demand",risk:"متوسط",rationale:"اثر تبلیغ به تناسب پیام و نیاز مشتری وابسته است."}
  ,{ id:"solar-backup",type:"buy",title:"خرید برق پشتیبان کوچک",category:"فرصت خرید",description:"تجهیز پشتیبان برای کاهش وقفه هنگام قطعی برق.",costMinor:62000,monthlyRevenueMinor:12000,monthlyCostMinor:2600,systemizationCostMinor:9000,sectorId:"operations",risk:"متوسط",rationale:"ارزش اصلی کاهش وقفه است؛ درآمد مدل‌شده تضمین نیست."}
  ,{ id:"customer-support",type:"invest",title:"راه‌اندازی پشتیبانی مشتری",category:"فرصت سرمایه‌گذاری",description:"سامانه ساده ثبت و پیگیری درخواست مشتریان.",costMinor:33000,monthlyRevenueMinor:12500,monthlyCostMinor:4600,systemizationCostMinor:7500,sectorId:"demand",risk:"متوسط",rationale:"حفظ مشتری و پیگیری منظم به اجرای درست وابسته است."}
  ,{ id:"safety-equipment",type:"buy",title:"تجهیزات ایمنی کارگاه",category:"فرصت خرید",description:"تهیه تجهیزات ایمنی برای کاهش خطرات محیط کار.",costMinor:26000,monthlyRevenueMinor:7000,monthlyCostMinor:1200,systemizationCostMinor:4000,sectorId:"operations",risk:"کم",rationale:"ارزش آن بیشتر در پیشگیری از توقف و خسارت است."},

  // Playable business and property opportunities use explicitly fictional game units.
  ...[...DIGITAL_OPPORTUNITIES, ...PROPERTY_ASSETS].map((item, index) => {
    const isProperty = item.category === "property";
    const costMinor = isProperty ? 105000 + index * 2500 : 28000 + index * 1700;
    const monthlyRevenueMinor = Math.round(costMinor * (isProperty ? 0.19 : 0.27));
    const monthlyCostMinor = Math.round(monthlyRevenueMinor * (isProperty ? 0.48 : 0.42));
    const sectorId = isProperty
      ? (index % 3 === 0 ? "supply" : index % 3 === 1 ? "trade" : "operations")
      : (index % 4 === 0 ? "demand" : index % 4 === 1 ? "trade" : index % 4 === 2 ? "operations" : "general");
    return {
      id: item.id,
      type: isProperty ? "buy" : "invest",
      title: item.title,
      category: isProperty ? "فرصت دارایی ملکی" : "فرصت کسب‌وکار دیجیتال",
      description: item.example,
      costMinor,
      monthlyRevenueMinor,
      monthlyCostMinor,
      systemizationCostMinor: Math.round(costMinor * 0.16),
      sectorId,
      risk: index % 4 === 0 ? "زیاد" : index % 3 === 0 ? "متوسط" : "کم",
      rationale: item.model + "؛ آزمون اولیه: " + item.validation,
      customer: item.customer,
      validation: item.validation,
      risks: item.risks,
      chooseWhen: item.chooseWhen,
      avoidWhen: item.avoidWhen,
      simulationBasis: "ارقام صرفاً واحد فرضی بازی هستند و قیمت، اجاره، سود یا بازده بازار واقعی نیستند."
    };
  })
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
