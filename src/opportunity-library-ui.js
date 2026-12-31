import { OPPORTUNITY_LIBRARY, validateOpportunityLibrary } from "./opportunity-library.js";

const labels = {
  all: "همه ۶۰ مورد",
  digital: "کسب‌وکار دیجیتال",
  finance: "تأمین مالی",
  property: "املاک و مستغلات"
};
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
