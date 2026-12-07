const i18n = {
  bn: {
    brand: "শিবযজ্ঞ বাড়ি কোচবিহার",
    navHome: "প্রথম পাতা",
    navDarshan: "দর্শন",
    navVisit: "পরিদর্শন",
    navHistory: "ইতিহাস",
    navDonate: "দান",
    heroOm: "ওম নমো শিবায়",
    heroTitle: "শিবযজ্ঞ বাড়ি",
    btnDarshan: "দর্শন",
    btnDonate: "দান",
    visitOm: "দর্শন",
    visitTitle: "পরিদর্শন",
    historyTitle: "ইতিহাস",
    donateOm: "দান",
    donateTitle: "দান",
    donateSoon: "শীঘ্রই আসছে",
    donateDesc: "রেজারপে অ্যাকাউন্ট তৈরি হলে এখান থেকে দান করা যাবে।",
    lightboxClose: "বন্ধ",
    footerVisit: "পরিদর্শন ও সময়সূচী",
    footerHome: "প্রথম পাতা",
    toggleLabel: "English",
  },
  en: {
    brand: "Shivjagga Bari Cooch Behar",
    navHome: "Home",
    navDarshan: "Darshan",
    navVisit: "Visit",
    navHistory: "History",
    navDonate: "Donate",
    heroOm: "Om Namah Shivaya",
    heroTitle: "Shivjagga Bari",
    btnDarshan: "Darshan",
    btnDonate: "Donate",
    visitOm: "Darshan",
    visitTitle: "Visit",
    historyTitle: "History",
    donateOm: "Donate",
    donateTitle: "Donate",
    donateSoon: "Coming Soon",
    donateDesc: "Online donations will open here once the Razorpay account is active.",
    lightboxClose: "Close",
    footerVisit: "Visit & Timings",
    footerHome: "Home",
    toggleLabel: "বাংলা",
  },
};

const nav = document.querySelector("header.top nav");
let toggleBtn = document.querySelector("#lang-toggle");
if (!toggleBtn && nav) {
  toggleBtn = document.createElement("button");
  toggleBtn.id = "lang-toggle";
  toggleBtn.type = "button";
  toggleBtn.className = "btn";
  toggleBtn.style.padding = "0.25rem 0.75rem";
  toggleBtn.style.fontSize = "0.9rem";
  nav.append(toggleBtn);
}

let currentLang = localStorage.getItem("siteLang") === "en" ? "en" : "bn";

function applyLang(lang) {
  currentLang = lang;
  localStorage.setItem("siteLang", lang);
  document.documentElement.lang = lang;
  const t = i18n[lang];

  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = el.dataset.i18n;
    if (t[key]) el.textContent = t[key];
  }

  if (toggleBtn) toggleBtn.textContent = t.toggleLabel;
}

if (toggleBtn) {
  toggleBtn.addEventListener("click", () => {
    applyLang(currentLang === "bn" ? "en" : "bn");
  });
}

applyLang(currentLang);
