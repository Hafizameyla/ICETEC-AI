const header = document.querySelector("[data-header]");
const nav = document.querySelector("[data-nav]");
const navToggle = document.querySelector("[data-nav-toggle]");

const money = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

function setHeaderState() {
  if (!header) return;
  header.classList.toggle("is-scrolled", window.scrollY > 16);
}

setHeaderState();
window.addEventListener("scroll", setHeaderState, { passive: true });

if (navToggle && nav) {
  navToggle.addEventListener("click", () => {
    const isOpen = nav.classList.toggle("is-open");
    navToggle.setAttribute("aria-expanded", String(isOpen));
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("is-open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });
}

const lcdImage = document.querySelector("[data-lcd-image]");
const lcdCaption = document.querySelector("[data-lcd-caption]");
const lcdTabs = document.querySelectorAll(".lcd-tab");

lcdTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    lcdTabs.forEach((item) => item.classList.remove("active"));
    tab.classList.add("active");
    if (lcdImage) {
      lcdImage.alt = `Tampilan LCD ICETEC-AI - ${tab.dataset.title}`;
      lcdImage.removeAttribute("src");
      requestAnimationFrame(() => {
        lcdImage.src = tab.dataset.lcd;
      });
    }
    if (lcdCaption) {
      lcdCaption.textContent = tab.dataset.title;
    }
  });
});

const planSelect = document.querySelector("[data-plan-select]");
const unitsInput = document.querySelector("[data-units]");
const monthsInput = document.querySelector("[data-months]");
const estimate = document.querySelector("[data-estimate]");
const estimateNote = document.querySelector("[data-estimate-note]");
const orderForm = document.querySelector("[data-order-form]");
const planButtons = document.querySelectorAll("[data-plan]");
const planCards = document.querySelectorAll("[data-plan-card]");

function selectedPlanMeta() {
  const selected = planSelect?.selectedOptions[0];
  return {
    name: selected?.value || "Direct Sales",
    price: Number(selected?.dataset.price || 5000000),
    mode: selected?.dataset.mode || "one-time"
  };
}

function updateEstimate() {
  if (!planSelect || !unitsInput || !monthsInput || !estimate || !estimateNote) return;
  const plan = selectedPlanMeta();
  let units = Number(unitsInput.value || 1);
  let months = Number(monthsInput.value || 1);

  if (plan.name.includes("B2G") && units < 100) {
    units = 100;
    unitsInput.value = "100";
  }

  const total = plan.mode === "monthly" ? plan.price * units * months : plan.price * units;
  estimate.textContent = money.format(total);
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
  document.querySelector("#pesan")?.scrollIntoView({ behavior: "smooth", block: "start" });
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

updateEstimate();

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
