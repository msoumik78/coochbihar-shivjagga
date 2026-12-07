const login = document.querySelector("#login");
const panel = document.querySelector("#panel");
const loginError = document.querySelector("#login-error");
const settings = document.querySelector("#settings");
const uploadForm = document.querySelector("#upload");
const list = document.querySelector("#photos");

const langToggle = document.querySelector("#lang-toggle");

const i18n = {
  bn: {
    brand: "শিবযজ্ঞ বাড়ি কোচবিহার",
    navHome: "প্রথম পাতা",
    loginTitle: "প্রবেশ",
    email: "ইমেল",
    password: "পাসওয়ার্ড",
    loginBtn: "প্রবেশ করুন",
    loginError: "প্রবেশ হয়নি।",
    panelTitle: "ছবি ও লেখা",
    homeText: "প্রথম পাতার লেখা",
    nextYajna: "পরের যজ্ঞ",
    address: "ঠিকানা",
    hours: "দর্শনের সময়",
    mapUrl: "মানচিত্রের লিঙ্ক",
    history: "ইতিহাস",
    saveBtn: "সংরক্ষণ করুন",
    savedMsg: "সংরক্ষণ করা হয়েছে।",
    newPhotoTitle: "নতুন ছবি",
    photoLabel: "ছবি",
    captionLabel: "নাম",
    groupLabel: "বিভাগ",
    groupAvatar: "অবতার",
    groupShiva: "শিব",
    groupYajna: "যজ্ঞ",
    featuredLabel: "এটিকে প্রচ্ছদ ছবি করুন",
    uploadBtn: "আপলোড করুন",
    uploadError: "ছবি ওঠেনি।",
    logoutBtn: "লগআউট করুন",
    coverMark: "প্রচ্ছদ",
    makeCoverBtn: "প্রচ্ছদ ছবি করুন",
    deleteBtn: "মুছে ফেলুন",
    toggleLabel: "English",
  },
  en: {
    brand: "Shivjagga Bari Cooch Behar",
    navHome: "Home",
    loginTitle: "Sign In",
    email: "Email",
    password: "Password",
    loginBtn: "Sign In",
    loginError: "Sign in failed.",
    panelTitle: "Photos & Text",
    homeText: "Home Page Text",
    nextYajna: "Next Yajna",
    address: "Address",
    hours: "Visiting Hours",
    mapUrl: "Map Link",
    history: "History",
    saveBtn: "Save",
    savedMsg: "Saved.",
    newPhotoTitle: "New Photo",
    photoLabel: "Photo",
    captionLabel: "Caption",
    groupLabel: "Category",
    groupAvatar: "Avatar",
    groupShiva: "Shiva",
    groupYajna: "Yajna",
    featuredLabel: "Set as cover photo",
    uploadBtn: "Upload",
    uploadError: "Upload failed.",
    logoutBtn: "Log Out",
    coverMark: "Cover",
    makeCoverBtn: "Set as Cover",
    deleteBtn: "Delete",
    toggleLabel: "বাংলা",
  },
};

let currentLang = localStorage.getItem("adminLang") === "en" ? "en" : "bn";
let groups = {
  Shiva: i18n[currentLang].groupShiva,
  Yajna: i18n[currentLang].groupYajna,
  Avatar: i18n[currentLang].groupAvatar,
};

function applyLang(lang) {
  currentLang = lang;
  localStorage.setItem("adminLang", lang);
  const t = i18n[lang];
  groups = { Shiva: t.groupShiva, Yajna: t.groupYajna, Avatar: t.groupAvatar };
  for (const el of document.querySelectorAll("[data-i18n]")) {
    const key = el.dataset.i18n;
    if (t[key]) el.textContent = t[key];
  }
  langToggle.textContent = t.toggleLabel;
}

langToggle.addEventListener("click", () => {
  applyLang(currentLang === "bn" ? "en" : "bn");
  if (!panel.hidden) renderPhotos();
});

applyLang(currentLang);

login.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginError.hidden = true;
  const response = await fetch("/api/admin/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(new FormData(login))),
  });
  if (!response.ok) {
    const data = await response.json();
    loginError.textContent = data.error || i18n[currentLang].loginError;
    loginError.hidden = false;
    return;
  }
  await showPanel();
});

document.querySelector("#logout").addEventListener("click", async () => {
  await fetch("/api/admin/logout", { method: "POST" });
  panel.hidden = true;
  login.hidden = false;
});

settings.addEventListener("submit", async (event) => {
  event.preventDefault();
  await fetch("/api/admin/site", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(new FormData(settings))),
  });
  document.querySelector("#saved").hidden = false;
});

uploadForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const error = document.querySelector("#upload-error");
  error.hidden = true;
  const response = await fetch("/api/admin/photos", { method: "POST", body: new FormData(uploadForm) });
  const data = await response.json();
  if (!response.ok) {
    error.textContent = data.error || i18n[currentLang].uploadError;
    error.hidden = false;
    return;
  }
  uploadForm.reset();
  await renderPhotos();
});

if ((await fetch("/api/admin/me")).ok) await showPanel();

async function showPanel() {
  login.hidden = true;
  panel.hidden = false;
  const site = await fetch("/api/site").then((res) => res.json());
  for (const [key, value] of Object.entries(site)) {
    if (settings.elements[key]) settings.elements[key].value = value;
  }
  await renderPhotos();
}

async function renderPhotos() {
  const photos = await fetch("/api/photos").then((res) => res.json());
  list.replaceChildren();
  for (const photo of photos) {
    const item = document.createElement("li");
    const image = document.createElement("img");
    image.src = photo.src;
    image.alt = "";
    const text = document.createElement("div");
    const name = document.createElement("div");
    name.textContent = `${photo.captionBn} · ${groups[photo.group] || photo.group}`;
    text.append(name);
    if (photo.featured) {
      const mark = document.createElement("div");
      mark.className = "cover-mark";
      mark.textContent = i18n[currentLang].coverMark;
      text.append(mark);
    }
    const actions = document.createElement("div");
    actions.className = "admin-actions";
    if (!photo.featured) {
      const cover = document.createElement("button");
      cover.className = "btn";
      cover.type = "button";
      cover.textContent = i18n[currentLang].makeCoverBtn;
      cover.addEventListener("click", async () => {
        await fetch(`/api/admin/photos/${photo.id}/cover`, { method: "POST" });
        await renderPhotos();
      });
      actions.append(cover);
    }
    const remove = document.createElement("button");
    remove.className = "btn";
    remove.type = "button";
    remove.textContent = i18n[currentLang].deleteBtn;
    remove.addEventListener("click", async () => {
      await fetch(`/api/admin/photos/${photo.id}`, { method: "DELETE" });
      await renderPhotos();
    });
    actions.append(remove);
    text.append(actions);
    item.append(image, text);
    list.append(item);
  }
}
