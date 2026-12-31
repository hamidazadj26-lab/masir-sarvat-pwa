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
    const render = () => {
      const items = OPPORTUNITY_LIBRARY.filter(item =>
        (active === "all" || item.category === active) &&
        (query === "" || [item.title,item.sector,item.customer,item.model,item.validation].join(" ").toLocaleLowerCase("fa").includes(query))
      );
      count.textContent = new Intl.NumberFormat("fa-IR").format(items.length) + " کارت";
      grid.innerHTML = items.map(item => `
        <article class="library-card library-${item.category}">
          <div class="library-card-top">
            <span class="library-glyph" role="img" aria-label="نماد ${esc(item.title)}"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"></circle><text x="24" y="32" text-anchor="middle" direction="ltr">${esc(item.glyph)}</text></svg></span>
            <span class="library-category">${esc(labels[item.category])}</span>
            <span class="library-number">#${esc(item.id.slice(-2))}</span>
          </div>
          <h3>${esc(item.title)}</h3>
          <p class="library-sector">${esc(item.sector)}</p>
          <dl class="library-details">
            <div><dt>مشتری / طرف اصلی</dt><dd>${esc(item.customer)}</dd></div>
            <div><dt>مدل درآمد / سازوکار</dt><dd>${esc(item.model)}</dd></div>
            <div><dt>آزمون یا بررسی پیش از انتخاب</dt><dd>${esc(item.validation)}</dd></div>
            <div><dt>مثال تشریحی آموزشی</dt><dd>${esc(item.example)}</dd></div>
            <div><dt>چه زمانی انتخاب شود؟</dt><dd>${esc(item.chooseWhen)}</dd></div>
            <div><dt>چه زمانی کنار گذاشته شود؟</dt><dd>${esc(item.avoidWhen)}</dd></div>
            <div><dt>ریسک‌های اصلی</dt><dd>${esc(item.risks)}</dd></div>
          </dl>
          <p class="library-caveat">${esc(item.caveat)}</p>
          ${advisorPanel(item)}
        </article>`).join("");
      tabs.forEach(tab => {
        const selected = tab.dataset.libraryFilter === active;
        tab.classList.toggle("is-selected", selected);
        tab.setAttribute("aria-pressed", String(selected));
      });
    };
    tabs.forEach(tab => tab.addEventListener("click", () => { active = tab.dataset.libraryFilter; render(); }));
    search.addEventListener("input", () => { query = search.value.trim().toLocaleLowerCase("fa"); render(); });
    render();
  }
}
