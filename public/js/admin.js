const login = document.querySelector("#login");
const panel = document.querySelector("#panel");
const loginError = document.querySelector("#login-error");
const settings = document.querySelector("#settings");
const uploadForm = document.querySelector("#upload");
const list = document.querySelector("#photos");

const groups = { Shiva: "শিব", Yajna: "যজ্ঞ", Avatar: "অবতার" };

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
    loginError.textContent = data.error || "প্রবেশ হয়নি।";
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
    error.textContent = data.error || "ছবি ওঠেনি।";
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
      mark.textContent = "প্রচ্ছদ";
      text.append(mark);
    }
    const actions = document.createElement("div");
    actions.className = "admin-actions";
    if (!photo.featured) {
      const cover = document.createElement("button");
      cover.className = "btn";
      cover.type = "button";
      cover.textContent = "প্রচ্ছদ করুন";
      cover.addEventListener("click", async () => {
        await fetch(`/api/admin/photos/${photo.id}/cover`, { method: "POST" });
        await renderPhotos();
      });
      actions.append(cover);
    }
    const remove = document.createElement("button");
    remove.className = "btn";
    remove.type = "button";
    remove.textContent = "মুছুন";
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
