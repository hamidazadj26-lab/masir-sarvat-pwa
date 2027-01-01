import { OPPORTUNITY_LIBRARY, validateOpportunityLibrary } from "./opportunity-library.js";

const labels = {
  all: "همه ۶۰ مورد",
  digital: "کسب‌وکار دیجیتال",
  finance: "تأمین مالی",
  property: "املاک و مستغلات"
};

const advisors = [
  {
    id: "musk", name: "ایلان ماسک", lens: "تفکر از اصول اولیه، مهندسی و مقیاس‌پذیری",
    source: "https://lexfridman.com/elon-musk-3-transcript/",
    sourceLabel: "گفت‌وگو درباره اصول اولیه و تولید",
    analyze: item => ({
      focus: item.category === "property" ? "هزینه واقعی ساخت، تجهیز، نگهداری و بهره‌برداری را از اجزای پایه محاسبه کن؛ فرض نکن قیمت بازار الزاماً هزینه بهینه است."
        : item.category === "finance" ? "نیاز مالی را به اجزای واقعی بشکن: چه مقدار برای چه مرحله‌ای لازم است و آیا با حذف مراحل غیرضروری می‌توان اصل نیاز به تأمین مالی را کم کرد؟"
        : "مسئله مشتری را به اجزای پایه بشکن و بررسی کن کدام بخش واقعاً ارزش ایجاد می‌کند؛ سپس فرایند ارائه خدمت را ساده و قابل تکرار کن.",
      test: "یک نمونه کوچک بساز یا یک چرخه واقعی را دستی اجرا کن؛ زمان، هزینه هر واحد، خطا و گلوگاه را اندازه بگیر. فقط بعد از اثبات فرایند، به اتوماسیون و مقیاس فکر کن.",
      question: "اگر از صفر و بدون تقلید از رقبا طراحی می‌کردی، کدام فرض را اول زیر سؤال می‌بردی؟",
      caution: "سرعت و مقیاس‌پذیری جایگزین تقاضای واقعی، کنترل کیفیت یا سرمایه در گردش نیست."
    })
  },
  {
    id: "buffett", name: "وارن بافت", lens: "جریان نقدی، مزیت رقابتی و حاشیه اطمینان",
    source: "https://www.berkshirehathaway.com/letters/letters.html",
    sourceLabel: "نامه‌های سالانه برکشایر",
    analyze: item => ({
      focus: item.category === "property" ? "درآمد خالص اجاره یا بهره‌برداری را پس از خالی‌ماندن، تعمیر، مالیات، بیمه و هزینه سرمایه بسنج؛ رشد قیمت ملک را قطعی فرض نکن."
        : item.category === "finance" ? "هزینه نهایی پول، سررسیدها و توان بازپرداخت از جریان نقدی محافظه‌کارانه را بسنج؛ بدهی ارزان هم اگر سررسید نامتناسب داشته باشد خطرناک است."
        : "ببین آیا مشتری دوباره برمی‌گردد، حاشیه سود پایدار است و مزیتی داری که رقبا به‌سادگی نتوانند تقلید کنند.",
      test: "سناریوی بدبینانه بساز: فروش کمتر، هزینه بیشتر و تأخیر در وصول. اگر مدل در این سناریو دوام نمی‌آورد، سرمایه‌گذاری را کوچک‌تر یا متوقف کن.",
      question: "مزیت ماندگار این فرصت چیست و چه شواهدی نشان می‌دهد جریان نقدی آن قابل اتکاست؟",
      caution: "این لنز بر حفظ سرمایه و فهم کسب‌وکار تأکید دارد؛ هیچ بازدهی را تضمین نمی‌کند."
    })
  },
  {
    id: "bezos", name: "جف بزوس", lens: "وسواس مشتری، تجربه و افق بلندمدت",
    source: "https://www.aboutamazon.com/news/company-news/amazon-shareholder-letters",
    sourceLabel: "نامه‌های سهام‌داران آمازون",
    analyze: item => ({
      focus: "از نیاز و اصطکاک مشتری شروع کن: مشتری دقیقاً چه مشکلی دارد، اکنون چگونه آن را حل می‌کند و چرا راه‌حل تو بهتر، ساده‌تر یا قابل اعتمادتر است؟",
      test: "با چند مشتری واقعی مصاحبه کن و یک پیشنهاد مشخص با قیمت واقعی ارائه بده؛ معیار اصلی را سفارش، پیش‌پرداخت یا استفاده تکراری قرار بده، نه تعریف و تمجید.",
      question: "کدام بخش تجربه مشتری را می‌توانی به‌طور پایدار سریع‌تر، ارزان‌تر یا مطمئن‌تر کنی؟",
      caution: "تمرکز بلندمدت نباید بهانه‌ای برای نادیده گرفتن زیان نقدی، هزینه جذب مشتری یا اقتصاد واحد باشد."
    })
  },
  {
    id: "jobs", name: "استیو جابز", lens: "سادگی، کیفیت محصول و تجربه کاربر",
    source: "https://news.stanford.edu/stories/2005/06/youve-got-find-love-jobs-says",
    sourceLabel: "سخنرانی استنفورد و مسیر حرفه‌ای",
    analyze: item => ({
      focus: "پیشنهاد را ساده و متمایز کن؛ کاربر باید در چند لحظه بفهمد چه ارزشی می‌گیرد و چرا تجربه استفاده از این راه‌حل بهتر است.",
      test: "یک نسخه حداقلی اما باکیفیت از مهم‌ترین بخش تجربه بساز و مشاهده کن کاربر بدون راهنمایی چطور از آن استفاده می‌کند؛ نقاط سردرگمی را حذف کن.",
      question: "اگر فقط یک ویژگی یا خدمت را می‌توانستی عالی اجرا کنی، کدام بیشترین ارزش را برای مشتری می‌سازد؟",
      caution: "زیبایی و کیفیت طراحی به‌تنهایی مدل درآمدی، تقاضا یا توان اجرایی ایجاد نمی‌کند."
    })
  },
  {
    id: "zanjani", name: "بابک زنجانی", lens: "پرونده هشدار تجاری؛ نه الگوی موفقیت یا توصیه‌گر",
    source: "https://home.treasury.gov/news/press-releases/sb0375",
    sourceLabel: "اطلاعیه رسمی وزارت خزانه‌داری آمریکا (OFAC)",
    riskCase: true,
    analyze: item => ({
      focus: "این پرونده فقط برای بررسی خطرهای تمرکز اختیار، شفافیت منشأ وجوه، واسطه‌گری پیچیده، طرف معامله و انطباق با تحریم‌ها و مقررات به کار می‌رود؛ نه برای تقلید از روش‌ها.",
      test: "پیش از هر معامله، مالک ذی‌نفع، منشأ پول، اختیار امضا، مسیر پرداخت، اسناد تحویل، تعارض منافع و وضعیت تحریمی طرف‌ها را مستقل و مستند بررسی کن.",
      question: "اگر فردا بانک، شریک یا نهاد ناظر مدارک کامل معامله را بخواهد، آیا تمام جریان پول و کالا قابل ردیابی و دفاع قانونی است؟",
      caution: "وزارت خزانه‌داری آمریکا در اطلاعیه رسمی خود بابک مرتضی زنجانی را در چارچوب تحریم‌های آمریکا معرفی کرده و به پرونده محکومیت و موضوع وجوه شرکت ملی نفت اشاره کرده است. وضعیت حقوقی و تحریمی تابع تاریخ و حوزه قضایی است؛ پیش از هر اقدام واقعی باید از مشاور حقوقی و منابع رسمی روز استعلام شود."
    })
  }
];

const root = document.getElementById("opportunityLibrary");
if (root) {
  const status = validateOpportunityLibrary();
  if (!status.uniqueIds || !status.complete || status.total !== 60) {
    root.innerHTML = '<p class="library-error">کتابخانه فرصت‌ها کامل نیست؛ لطفاً نسخه را بررسی کنید.</p>';
  } else {
    let active = "all";
    let query = "";
    const tabs = root.querySelectorAll("[data-library-filter]");
    const search = root.querySelector("#librarySearch");
    const grid = root.querySelector("#libraryCards");
    const count = root.querySelector("#libraryCount");
    const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    const opportunityIllustration = item => {
      const n = Number(item.id.slice(-2)) || 1;
      const palette = item.category === "digital"
        ? { base: "#e8d9b9", ink: "#416b70", accent: "#d18a45", light: "#fff4dc" }
        : item.category === "finance"
          ? { base: "#f0d8a5", ink: "#76502c", accent: "#bd8738", light: "#fff6df" }
          : { base: "#e4d0ad", ink: "#52705a", accent: "#a96b3d", light: "#fff4df" };
      const motif = n % 5;
      const decoration = [
        `<path d="M8 18h10l5 5h8M64 46H53l-5-5h-8" fill="none" stroke="${palette.accent}" stroke-width="2.2" stroke-linecap="round"/><circle cx="8" cy="18" r="3" fill="${palette.accent}"/><circle cx="64" cy="46" r="3" fill="${palette.accent}"/>`,
        `<path d="M12 48 22 38l7 5 13-17 8 7 10-13" fill="none" stroke="${palette.accent}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 53h48" stroke="${palette.ink}" opacity=".35" stroke-width="2"/>`,
        `<circle cx="15" cy="17" r="5" fill="${palette.accent}" opacity=".8"/><circle cx="56" cy="45" r="8" fill="none" stroke="${palette.accent}" stroke-width="2"/><path d="M15 28v12m-6-6h12M52 45h8m-4-4v8" stroke="${palette.ink}" stroke-width="2" stroke-linecap="round"/>`,
        `<path d="M10 15h15v8H10zM47 41h15v8H47z" fill="${palette.accent}" opacity=".65"/><path d="M17 23v10h18m20 8V31H37" fill="none" stroke="${palette.ink}" stroke-width="2" stroke-linecap="round"/>`,
        `<path d="M12 44c8-18 16-18 24 0s16 18 24 0" fill="none" stroke="${palette.accent}" stroke-width="2.5"/><path d="M12 19c8 12 16 12 24 0s16-12 24 0" fill="none" stroke="${palette.ink}" opacity=".55" stroke-width="2"/>`
      ][motif];
      const core = item.category === "digital"
        ? `<rect x="24" y="16" width="24" height="30" rx="5" fill="${palette.light}" stroke="${palette.ink}" stroke-width="2"/><path d="M29 22h14M29 27h9M29 39h14" stroke="${palette.accent}" stroke-width="2" stroke-linecap="round"/>`
        : item.category === "finance"
          ? `<circle cx="36" cy="31" r="16" fill="${palette.light}" stroke="${palette.ink}" stroke-width="2.2"/><circle cx="36" cy="31" r="11" fill="none" stroke="${palette.accent}" stroke-width="1.8"/>`
          : `<path d="M20 44V27l16-12 16 12v17H20Z" fill="${palette.light}" stroke="${palette.ink}" stroke-width="2.2" stroke-linejoin="round"/><path d="M29 44V32h14v12M25 27h22" fill="none" stroke="${palette.accent}" stroke-width="2"/>`;
      return `<span class="library-illustration" role="img" aria-label="تصویر مفهومی اختصاصی: ${esc(item.title)}"><svg viewBox="0 0 72 64" aria-hidden="true" focusable="false"><rect x="1.5" y="1.5" width="69" height="61" rx="15" fill="${palette.base}" stroke="${palette.accent}" stroke-width="1.5"/><path d="M8 8h56v48H8z" rx="10" fill="none" stroke="${palette.light}" stroke-width="1.2" opacity=".8"/>${decoration}${core}<text x="36" y="36" text-anchor="middle" dominant-baseline="middle" font-size="15" font-weight="700" fill="${palette.ink}" stroke="${palette.light}" stroke-width="2.5" paint-order="stroke">${esc(item.glyph)}</text><circle cx="${10 + (n * 7) % 52}" cy="${9 + (n * 11) % 44}" r="2" fill="${palette.accent}"/></svg></span>`;
    };
    const advisorPanel = item => `
      <details class="advisor-council">
        <summary><span class="advisor-council-mark" aria-hidden="true">✦</span><span><b>مشاوره با نوابغ تجاری</b><small>۵ لنز تحلیلی برای همین فرصت؛ تحلیل آموزشی، نه نقل‌قول یا تأیید اشخاص</small></span><span class="advisor-count">۵ دیدگاه</span></summary>
        <div class="advisor-intro">هر دیدگاه از اصول و تجربه‌های عمومی مستند این افراد الهام گرفته شده و با نوع این فرصت تطبیق داده شده است. متن‌ها شبیه‌سازی‌شده‌اند و نظر واقعی یا توصیه اختصاصی افراد نیستند.</div>
        <div class="advisor-grid">
          ${advisors.map(advisor => {
            const view = advisor.analyze(item);
            return `<article class="advisor-card ${advisor.riskCase ? "advisor-risk-case" : ""}">
              <div class="advisor-card-head"><span class="advisor-avatar" aria-hidden="true">${advisor.riskCase ? "!" : advisor.name.slice(0,1)}</span><div><h4>${esc(advisor.name)}</h4><small>${esc(advisor.lens)}</small></div></div>
              ${advisor.riskCase ? '<span class="advisor-risk-label">مطالعه موردی انتقادی</span>' : ""}
              <div class="advisor-point"><b>زاویه نگاه</b><p>${esc(view.focus)}</p></div>
              <div class="advisor-point"><b>اقدام پیشنهادی برای آزمون</b><p>${esc(view.test)}</p></div>
              <div class="advisor-question"><b>پرسش کلیدی</b><p>${esc(view.question)}</p></div>
              <div class="advisor-caution"><b>محدودیت / هشدار</b><p>${esc(view.caution)}</p></div>
              <a class="advisor-source" href="${esc(advisor.source)}" target="_blank" rel="noopener noreferrer">منبع برای شناخت دیدگاه ↗ <span>${esc(advisor.sourceLabel)}</span></a>
            </article>`;
          }).join("")}
        </div>
        <p class="advisor-disclaimer">این پنل جایگزین بررسی بازار، حسابداری، مشاوره حقوقی یا ارزیابی مستقل نیست. نام اشخاص برای معرفی لنز تحلیلی استفاده شده است؛ هیچ‌یک به‌عنوان مشاور واقعی بازی یا تأییدکننده فرصت معرفی نمی‌شوند.</p>
      </details>`;
    let deckOrder = OPPORTUNITY_LIBRARY.map(item => item.id);
    let deckIndex = 0;
    let detailPage = 0;
    let turnDirection = "";
    const selectedIds = new Set();
    const controls = document.createElement("div");
    controls.className = "opportunity-deck-controls";
    controls.innerHTML = `
      <div class="deck-actions">
        <button type="button" data-deck-prev aria-label="فرصت قبلی">‹ قبلی</button>
        <button type="button" data-deck-shuffle>🔀 بر زدن کارت‌ها</button>
        <button type="button" data-deck-next aria-label="فرصت بعدی">بعدی ›</button>
      </div>
      <div class="deck-status" aria-live="polite"><span data-deck-position></span><span data-deck-selected></span><span>برای ورق زدن، کارت را به چپ یا راست بکشید</span></div>`;
    grid.parentNode.insertBefore(controls, grid);
    const prevButton = controls.querySelector("[data-deck-prev]");
    const nextButton = controls.querySelector("[data-deck-next]");
    const shuffleButton = controls.querySelector("[data-deck-shuffle]");
    const render = () => {
      const filtered = OPPORTUNITY_LIBRARY.filter(item =>
        (active === "all" || item.category === active) &&
        (query === "" || [item.title,item.sector,item.customer,item.model,item.validation].join(" ").toLocaleLowerCase("fa").includes(query))
      );
      const ordered = deckOrder.map(id => filtered.find(item => item.id === id)).filter(Boolean);
      if (deckIndex >= ordered.length) deckIndex = Math.max(0, ordered.length - 1);
      count.textContent = new Intl.NumberFormat("fa-IR").format(ordered.length) + " کارت";
      controls.querySelector("[data-deck-position]").textContent = ordered.length ? `کارت ${new Intl.NumberFormat("fa-IR").format(deckIndex + 1)} از ${new Intl.NumberFormat("fa-IR").format(ordered.length)}` : "موردی پیدا نشد";
      controls.querySelector("[data-deck-selected]").textContent = `انتخاب‌شده: ${new Intl.NumberFormat("fa-IR").format(selectedIds.size)}`;
      prevButton.disabled = deckIndex <= 0 || !ordered.length;
      nextButton.disabled = deckIndex >= ordered.length - 1 || !ordered.length;
      const item = ordered[deckIndex];
      grid.innerHTML = item ? (() => {
        const stableIndex = OPPORTUNITY_LIBRARY.findIndex(entry => entry.id === item.id);
        const hue = (stableIndex * 137.508) % 360;
        return `
        <article class="library-card library-${item.category} opportunity-deck-card ${turnDirection ? `is-turn-${turnDirection}` : ""}" style="--opportunity-hue:${hue};--opportunity-color:hsl(${hue} 58% 38%);--opportunity-tint:hsl(${hue} 70% 94%);--opportunity-border:hsl(${hue} 48% 65%)">
          <div class="library-card-top">
            ${opportunityIllustration(item)}
            <span class="library-category">${esc(labels[item.category])}</span>
            <span class="library-number">#${esc(item.id.slice(-2))}</span>
          </div>
          <div class="opportunity-select-row">
            <label><input type="checkbox" data-opportunity-select="${esc(item.id)}" ${selectedIds.has(item.id) ? "checked" : ""}> انتخاب این فرصت</label>
            <span>رنگ اختصاصی این کارت</span>
          </div>
          <h3>${esc(item.title)}</h3>
          <p class="library-sector">${esc(item.sector)}</p>
          ${(() => {
            const costChecklist = item.category === "digital"
              ? "ابزار و نرم‌افزار؛ تولید یا خرید موجودی (در صورت وجود)؛ تبلیغات و جذب مشتری؛ بسته‌بندی، ارسال و کارمزد پرداخت؛ سرمایه در گردش و پشتیبانی."
              : item.category === "finance"
                ? "کارمزد تشکیل پرونده؛ هزینه مالی قراردادی؛ وثیقه، ضمانت و بیمه؛ هزینه حقوقی و اسناد؛ جریمه یا هزینه تأخیر و هزینه فرصت وثیقه."
                : "قیمت خرید یا اجاره؛ مالیات و عوارض؛ تعمیر و بازسازی؛ تجهیز و بیمه؛ نگهداری و شارژ؛ خالی‌ماندن و هزینه فروش یا خروج.";
            const financePage = item.category === "finance"
              ? `<p>این کارت یک ابزار تأمین مالی است، نه کسب‌وکار درآمدزا. ابزار مالی به‌خودی‌خود فروش ایجاد نمی‌کند؛ باید نشان دهد چه نیاز نقدی را پوشش می‌دهد و بازپرداخت از کدام جریان نقدی انجام می‌شود.</p><p><b>محاسبه لازم:</b> هزینه کل تأمین مالی = همه کارمزدها + هزینه قراردادی + هزینه وثیقه/ضمانت و اسناد + هزینه‌های جانبی.</p>`
              : item.category === "property"
                ? `<p>منبع درآمد می‌تواند اجاره، بهره‌برداری یا فروش باشد؛ نوع درآمد و زمان وصول باید برای ملک مشخص شود.</p><p><b>محاسبه لازم:</b> سود خالص دوره = درآمد وصول‌شده − تعمیر و نگهداری − مالیات و بیمه − هزینه مدیریت − خالی‌ماندن و سایر هزینه‌ها.</p>`
                : `<p>درآمد بر اساس مدل پیشنهادی کارت ایجاد می‌شود: <b>${esc(item.model)}</b>.</p><p><b>محاسبه لازم:</b> سود عملیاتی = فروش وصول‌شده − هزینه متغیر − هزینه ثابت − هزینه جذب مشتری و ارائه خدمت. حاشیه هر واحد و نقطه سربه‌سر را جداگانه محاسبه کنید.</p>`;
            return `
          <nav class="opportunity-detail-nav" aria-label="صفحات پرونده فرصت">
            ${["معرفی","بازار","سرمایه","اقتصاد","ریسک","اجرا"].map((label,index) => `<button type="button" data-detail-page="${index}" aria-pressed="${detailPage===index}">${index+1}. ${label}</button>`).join("")}
          </nav>
          <div class="opportunity-detail-pages" aria-live="polite">
            <section class="opportunity-detail-page" data-detail-panel="0" ${detailPage===0?"":"hidden"}>
              <h4>۱. معرفی فرصت</h4><p><b>حوزه:</b> ${esc(item.sector)}</p><p><b>سازوکار / مدل درآمد:</b> ${esc(item.model)}</p>
              <p>این پرونده یک چارچوب اولیه برای ارزیابی است؛ عنوان فرصت به‌تنهایی به معنی اثبات سودآوری یا مناسب‌بودن آن نیست.</p>
            </section>
            <section class="opportunity-detail-page" data-detail-panel="1" ${detailPage===1?"":"hidden"}>
              <h4>۲. مشتری، بازار و شواهد تقاضا</h4><p><b>مشتری / طرف اصلی:</b> ${esc(item.customer)}</p><p><b>آزمون تقاضا:</b> ${esc(item.validation)}</p>
              <p><b>اطلاعات تکمیل‌نشده:</b> اندازه بازار، تعداد مشتریان بالقوه، شواهد سفارش یا پرداخت، رقبا و سهم بازار در داده فعلی این کارت ارائه نشده است؛ پیش از تصمیم باید مستقل بررسی شود.</p>
            </section>
            <section class="opportunity-detail-page" data-detail-panel="2" ${detailPage===2?"":"hidden"}>
              <h4>۳. سرمایه اولیه و هزینه‌ها</h4><p><b>سرمایه اولیه عددی:</b> در داده معتبر فعلی مشخص نشده است؛ عدد فرضی درج نمی‌شود.</p>
              <p><b>اقلامی که باید قیمت‌گذاری شوند:</b> ${costChecklist}</p><p><b>هزینه ثابت و متغیر:</b> هنوز تفکیک و مستند نشده‌اند. پیش از شروع، حداقل سه برآورد مستند و سناریوی افزایش هزینه تهیه کنید.</p>
            </section>
            <section class="opportunity-detail-page" data-detail-panel="3" ${detailPage===3?"":"hidden"}>
              <h4>۴. درآمد، سود خالص و زمان بازگشت</h4>${financePage}
              <p><b>درآمد عددی، سود خالص و زمان بازگشت سرمایه:</b> برای این کارت داده قابل اتکا وجود ندارد و فعلاً قابل محاسبه نیست.</p>
              <p><b>زمان تا نخستین درآمد:</b> نامشخص؛ باید با چرخه واقعی فروش، تحویل و وصول برآورد شود.</p>
            </section>
            <section class="opportunity-detail-page" data-detail-panel="4" ${detailPage===4?"":"hidden"}>
              <h4>۵. ریسک‌ها و رقابت</h4><p><b>ریسک‌های اصلی:</b> ${esc(item.risks)}</p><p><b>چه زمانی کنار گذاشته شود؟</b> ${esc(item.avoidWhen)}</p>
              <p><b>محدودیت این پرونده:</b> ${esc(item.caveat)}</p><p><b>رقبا و مزیت رقابتی:</b> داده اختصاصی این فرصت هنوز بررسی نشده؛ نام رقیب یا مزیت تأییدنشده درج نمی‌شود.</p>
            </section>
            <section class="opportunity-detail-page" data-detail-panel="5" ${detailPage===5?"":"hidden"}>
              <h4>۶. برنامه اجرا و پیامد انتخاب</h4><p><b>مثال تشریحی:</b> ${esc(item.example)}</p><p><b>چه زمانی انتخاب شود؟</b> ${esc(item.chooseWhen)}</p>
              <p><b>گام نخست:</b> آزمون کوچک مندرج در بخش بازار را انجام دهید و نتیجه را با سفارش، پرداخت، قرارداد یا سند قابل راستی‌آزمایی ثبت کنید. تا پیش از آن، تعهد مالی بزرگ ایجاد نکنید.</p>
              ${advisorPanel(item)}
            </section>
          </div>
          <div class="opportunity-detail-pager"><button type="button" data-detail-prev ${detailPage===0?"disabled":""}>صفحه قبل</button><span data-detail-indicator>صفحه ${detailPage+1} از ۶</span><button type="button" data-detail-next ${detailPage===5?"disabled":""}>صفحه بعد</button></div>
          `;
          })()}
        </article>`;
      })() : '<p class="library-empty">با این فیلتر یا عبارت جست‌وجو فرصتی پیدا نشد.</p>';
      grid.querySelectorAll("[data-detail-page]").forEach(button => button.addEventListener("click", () => {
        detailPage = Number(button.dataset.detailPage);
        render();
      }));
      const detailPrev = grid.querySelector("[data-detail-prev]");
      const detailNext = grid.querySelector("[data-detail-next]");
      if (detailPrev) detailPrev.addEventListener("click", () => { if (detailPage > 0) { detailPage--; render(); } });
      if (detailNext) detailNext.addEventListener("click", () => { if (detailPage < 5) { detailPage++; render(); } });
      const checkbox = grid.querySelector("[data-opportunity-select]");
      if (checkbox) checkbox.addEventListener("change", () => {
        const id = checkbox.dataset.opportunitySelect;
        checkbox.checked ? selectedIds.add(id) : selectedIds.delete(id);
        render();
      });
      tabs.forEach(tab => {
        const selected = tab.dataset.libraryFilter === active;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-pressed", String(selected));
      });
    };
    const moveDeck = direction => {
      const filtered = OPPORTUNITY_LIBRARY.filter(item =>
        (active === "all" || item.category === active) &&
        (query === "" || [item.title,item.sector,item.customer,item.model,item.validation].join(" ").toLocaleLowerCase("fa").includes(query))
      );
      const ordered = deckOrder.map(id => filtered.find(item => item.id === id)).filter(Boolean);
      const nextIndex = deckIndex + (direction === "next" ? 1 : -1);
      if (nextIndex < 0 || nextIndex >= ordered.length) return;
      deckIndex = nextIndex;
      detailPage = 0;
      turnDirection = direction;
      render();
      const card = grid.querySelector(".opportunity-deck-card");
      if (card) card.addEventListener("animationend", () => { turnDirection = ""; }, { once: true });
    };
    prevButton.addEventListener("click", () => moveDeck("prev"));
    nextButton.addEventListener("click", () => moveDeck("next"));
    let swipeStart = null;
    grid.addEventListener("pointerdown", event => {
      if (event.target.closest("button,input,summary,a,select,textarea")) { swipeStart = null; return; }
      swipeStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
      if (grid.setPointerCapture) grid.setPointerCapture(event.pointerId);
    });
    grid.addEventListener("pointerup", event => {
      if (!swipeStart || swipeStart.id !== event.pointerId) return;
      const dx = event.clientX - swipeStart.x;
      const dy = event.clientY - swipeStart.y;
      swipeStart = null;
      if (Math.abs(dx) < 55 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
      // RTL: a left swipe advances to the next card.
      moveDeck(dx < 0 ? "next" : "prev");
    });
    grid.addEventListener("pointercancel", () => { swipeStart = null; });
    shuffleButton.addEventListener("click", () => {
      for (let i = deckOrder.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deckOrder[i], deckOrder[j]] = [deckOrder[j], deckOrder[i]];
      }
      deckIndex = 0;
      render();
    });
    tabs.forEach(tab => tab.addEventListener("click", () => { active = tab.dataset.libraryFilter; deckIndex = 0; render(); }));
    search.addEventListener("input", () => { query = search.value.trim().toLocaleLowerCase("fa"); deckIndex = 0; detailPage = 0; render(); });
    render();
  }
}
