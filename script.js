(() => {
  "use strict";

  const root = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const scrollBehavior = () => (reduceMotion.matches ? "auto" : "smooth");

  /* ------------------------------------------------------------------
     Header: compact state on scroll
     ------------------------------------------------------------------ */
  const header = document.querySelector("[data-header]");

  function setHeaderState() {
    if (!header) return;
    header.classList.toggle("is-scrolled", window.scrollY > 16);
  }

  /* ------------------------------------------------------------------
     Mobile navigation
     ------------------------------------------------------------------ */
  const nav = document.querySelector("[data-nav]");
  const navToggle = document.querySelector("[data-nav-toggle]");

  function setNavOpen(isOpen) {
    if (!nav || !navToggle) return;
    nav.classList.toggle("is-open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Tutup navigasi" : "Buka navigasi");
  }

  if (navToggle && nav) {
    navToggle.addEventListener("click", () => {
      setNavOpen(!nav.classList.contains("is-open"));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setNavOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && nav.classList.contains("is-open")) {
        setNavOpen(false);
        navToggle.focus();
      }
    });

    document.addEventListener("click", (event) => {
      if (!nav.classList.contains("is-open")) return;
      if (nav.contains(event.target) || navToggle.contains(event.target)) return;
      setNavOpen(false);
    });

    const desktopQuery = window.matchMedia("(min-width: 960px)");
    const onDesktopChange = (event) => {
      if (event.matches) setNavOpen(false);
    };
    if (desktopQuery.addEventListener) desktopQuery.addEventListener("change", onDesktopChange);
  }

  /* ------------------------------------------------------------------
     Scrollspy + animated navigation indicator
     ------------------------------------------------------------------ */
  const navLinks = Array.from(document.querySelectorAll('.nav-list a[href^="#"]'));
  const spyTargets = navLinks.map((link) => document.querySelector(link.getAttribute("href")));
  const indicator = document.querySelector("[data-nav-indicator]");
  let activeLink = null;

  function moveIndicator() {
    if (!indicator || !nav) return;
    if (!activeLink || getComputedStyle(indicator).display === "none") {
      indicator.classList.remove("is-visible");
      return;
    }
    const navBox = nav.getBoundingClientRect();
    const box = activeLink.getBoundingClientRect();
    const inset = 12;
    indicator.style.width = `${Math.max(box.width - inset * 2, 0)}px`;
    indicator.style.transform = `translate(${box.left - navBox.left + inset}px, ${box.bottom - navBox.top - 5}px)`;
    indicator.classList.add("is-visible");
  }

  function updateActiveLink() {
    const line = window.innerHeight * 0.38;
    let current = null;
    spyTargets.forEach((section, index) => {
      if (section && section.getBoundingClientRect().top <= line) current = navLinks[index];
    });

    if (current !== activeLink) {
      navLinks.forEach((link) => {
        const isCurrent = link === current;
        link.classList.toggle("is-active", isCurrent);
        if (isCurrent) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      activeLink = current;
    }
    moveIndicator();
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      setHeaderState();
      updateActiveLink();
    });
  }

  setHeaderState();
  updateActiveLink();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  if (header) header.addEventListener("transitionend", moveIndicator);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(moveIndicator);

  /* ------------------------------------------------------------------
     Scroll reveal + animated bars (skipped for reduced motion)
     ------------------------------------------------------------------ */
  const revealTargets = new Set([
    ...document.querySelectorAll("[data-reveal]"),
    ...document.querySelectorAll("[data-bars]")
  ]);

  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    root.classList.add("reveal-on");

    document.querySelectorAll("[data-reveal-group]").forEach((group) => {
      Array.from(group.children)
        .filter((child) => child.hasAttribute("data-reveal"))
        .forEach((child, index) => child.style.setProperty("--reveal-delay", `${index * 90}ms`));
    });

    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          if (el.hasAttribute("data-reveal")) el.classList.add("is-visible");
          if (el.hasAttribute("data-bars")) el.classList.add("bars-in");
          revealObserver.unobserve(el);
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 }
    );

    revealTargets.forEach((el) => revealObserver.observe(el));
  }

  /* ------------------------------------------------------------------
     View switchers (hero render, cutaway viewer)
     ------------------------------------------------------------------ */
  document.querySelectorAll("[data-showcase]").forEach((showcase) => {
    const buttons = Array.from(showcase.querySelectorAll("[data-view-btn]"));
    const views = Array.from(showcase.querySelectorAll("[data-view]"));

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const target = button.dataset.viewBtn;
        buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
        views.forEach((view) => {
          const isOn = view.dataset.view === target;
          view.classList.toggle("is-active", isOn);
          if (isOn) view.removeAttribute("aria-hidden");
          else view.setAttribute("aria-hidden", "true");
        });
      });
    });
  });

  /* ------------------------------------------------------------------
     Interactive LCD display (crossfade between two layers)
     ------------------------------------------------------------------ */
  const lcdTabs = Array.from(document.querySelectorAll(".lcd-tab"));
  const lcdLayers = Array.from(document.querySelectorAll("[data-lcd-layer]"));
  const lcdCaption = document.querySelector("[data-lcd-caption]");
  const lcdIndex = document.querySelector("[data-lcd-index]");
  const lcdPanel = document.getElementById("lcd-panel");
  let lcdCurrent = 0;
  let lcdFront = 0;
  let lcdToken = 0;

  function keepTabInView(tab) {
    const list = tab.parentElement;
    if (!list || list.scrollWidth <= list.clientWidth) return;
    const listBox = list.getBoundingClientRect();
    const tabBox = tab.getBoundingClientRect();
    const delta = tabBox.left - listBox.left - (listBox.width - tabBox.width) / 2;
    list.scrollBy({ left: delta, behavior: scrollBehavior() });
  }

  function showLcd(index, options = {}) {
    if (!lcdTabs.length || lcdLayers.length < 2) return;
    const total = lcdTabs.length;
    const next = ((index % total) + total) % total;
    const tab = lcdTabs[next];

    lcdTabs.forEach((item, i) => {
      const isOn = i === next;
      item.classList.toggle("active", isOn);
      item.setAttribute("aria-selected", String(isOn));
      item.tabIndex = isOn ? 0 : -1;
    });
    if (options.focus) tab.focus({ preventScroll: true });
    keepTabInView(tab);

    if (lcdCaption) lcdCaption.textContent = tab.dataset.title;
    if (lcdIndex) lcdIndex.textContent = String(next + 1);
    if (lcdPanel) lcdPanel.setAttribute("aria-label", `Layar LCD: ${tab.dataset.title}`);
    if (next === lcdCurrent) return;
    lcdCurrent = next;

    const token = ++lcdToken;
    const front = lcdLayers[lcdFront];
    const back = lcdLayers[1 - lcdFront];
    const backImg = back.querySelector("img");
    const backSource = back.querySelector("source");

    if (backSource && tab.dataset.lcdWebp) backSource.srcset = tab.dataset.lcdWebp;
    backImg.src = tab.dataset.lcd;
    backImg.alt = `Tampilan LCD ICETEC-AI - ${tab.dataset.title}`;

    const swap = () => {
      if (token !== lcdToken) return;
      back.classList.add("is-active");
      back.removeAttribute("aria-hidden");
      front.classList.remove("is-active");
      front.setAttribute("aria-hidden", "true");
      front.querySelector("img").alt = "";
      lcdFront = 1 - lcdFront;
    };

    if (typeof backImg.decode === "function") backImg.decode().then(swap, swap);
    else if (backImg.complete) swap();
    else backImg.addEventListener("load", swap, { once: true });
  }

  lcdTabs.forEach((tab, index) => {
    tab.addEventListener("click", () => showLcd(index));
    tab.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
      if (step) {
        event.preventDefault();
        showLcd(lcdCurrent + step, { focus: true });
      } else if (event.key === "Home") {
        event.preventDefault();
        showLcd(0, { focus: true });
      } else if (event.key === "End") {
        event.preventDefault();
        showLcd(lcdTabs.length - 1, { focus: true });
      }
    });
  });

  const lcdPrev = document.querySelector("[data-lcd-prev]");
  const lcdNext = document.querySelector("[data-lcd-next]");
  if (lcdPrev) lcdPrev.addEventListener("click", () => showLcd(lcdCurrent - 1));
  if (lcdNext) lcdNext.addEventListener("click", () => showLcd(lcdCurrent + 1));

  // Warm the cache for the other screens once the showcase is close to view.
  const lcdFirstImg = lcdLayers[0] ? lcdLayers[0].querySelector("img") : null;
  if (lcdFirstImg && "IntersectionObserver" in window) {
    const preloadObserver = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        preloadObserver.disconnect();
        const preload = () => {
          const useWebp = /\.webp(\?|$)/.test(lcdFirstImg.currentSrc || "");
          lcdTabs.slice(1).forEach((tab) => {
            const img = new Image();
            img.decoding = "async";
            img.src = useWebp && tab.dataset.lcdWebp ? tab.dataset.lcdWebp : tab.dataset.lcd;
          });
        };
        if (lcdFirstImg.complete) preload();
        else lcdFirstImg.addEventListener("load", preload, { once: true });
      },
      { rootMargin: "400px 0px" }
    );
    preloadObserver.observe(lcdFirstImg);
  }

  /* ------------------------------------------------------------------
     Pricing, estimate calculator, order form (behaviour unchanged)
     ------------------------------------------------------------------ */
  const money = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  });

  const planSelect = document.querySelector("[data-plan-select]");
  const unitsInput = document.querySelector("[data-units]");
  const monthsInput = document.querySelector("[data-months]");
  const estimate = document.querySelector("[data-estimate]");
  const estimateNote = document.querySelector("[data-estimate-note]");
  const estimateBox = estimate ? estimate.closest(".order-summary") : null;
  const orderForm = document.querySelector("[data-order-form]");
  const planButtons = document.querySelectorAll("[data-plan]");
  const planCards = document.querySelectorAll("[data-plan-card]");
  let flashTimer = 0;
  let estimateReady = false;

  function selectedPlanMeta() {
    const selected = planSelect?.selectedOptions[0];
    return {
      name: selected?.value || "Direct Sales",
      price: Number(selected?.dataset.price || 5000000),
      mode: selected?.dataset.mode || "one-time"
    };
  }

  function flashEstimate() {
    if (!estimateReady || !estimateBox || reduceMotion.matches) return;
    estimateBox.classList.add("is-updated");
    window.clearTimeout(flashTimer);
    flashTimer = window.setTimeout(() => estimateBox.classList.remove("is-updated"), 700);
  }

  function updateEstimate() {
    if (!planSelect || !unitsInput || !monthsInput || !estimate || !estimateNote) return;
    const plan = selectedPlanMeta();
    let units = Number(unitsInput.value || 1);
    const months = Number(monthsInput.value || 1);

    if (plan.name.includes("B2G") && units < 100) {
      units = 100;
      unitsInput.value = "100";
    }

    const total = plan.mode === "monthly" ? plan.price * units * months : plan.price * units;
    const formatted = money.format(total);
    if (estimate.textContent !== formatted) {
      estimate.textContent = formatted;
      flashEstimate();
    }
    estimateNote.textContent = plan.mode === "monthly"
      ? `Estimasi ${units} unit selama ${months} bulan.`
      : `Estimasi pembelian ${units} unit satu kali.`;

    planCards.forEach((card) => {
      card.classList.toggle("is-selected", card.dataset.planCard === plan.name);
    });
  }

  function choosePlan(name, price, mode) {
    if (!planSelect) return;
    Array.from(planSelect.options).forEach((option) => {
      option.selected = option.value === name;
    });
    if (mode === "monthly" && monthsInput && Number(monthsInput.value) < 12) {
      monthsInput.value = "12";
    }
    updateEstimate();
    document.querySelector("#pesan")?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  }

  planButtons.forEach((button) => {
    button.addEventListener("click", () => {
      choosePlan(button.dataset.plan, button.dataset.price, button.dataset.mode);
    });
  });

  [planSelect, unitsInput, monthsInput].forEach((input) => {
    input?.addEventListener("input", updateEstimate);
    input?.addEventListener("change", updateEstimate);
  });

  // First render shows the formatted estimate without the highlight flash.
  updateEstimate();
  estimateReady = true;

  if (orderForm) {
    orderForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const form = new FormData(orderForm);
      const plan = selectedPlanMeta();
      const units = form.get("units") || "1";
      const months = form.get("months") || "1";
      const message = form.get("message") || "-";
      const subject = `Pemesanan ICETEC-AI - ${form.get("name") || "Calon Mitra"}`;
      const body = [
        "Halo Tim Hero Nelayan,",
        "",
        "Saya ingin mengajukan pemesanan atau demo ICETEC-AI dengan detail berikut:",
        "",
        `Nama / Instansi: ${form.get("name") || "-"}`,
        `Kontak: ${form.get("contact") || "-"}`,
        `Paket: ${plan.name}`,
        `Jumlah unit: ${units}`,
        `Durasi bulan: ${plan.mode === "monthly" ? months : "pembelian satu kali"}`,
        `Estimasi: ${estimate?.textContent || "-"}`,
        "",
        `Catatan: ${message}`,
        "",
        "Terima kasih."
      ].join("\n");

      window.location.href = `mailto:heronelayan.id@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    });
  }
})();
