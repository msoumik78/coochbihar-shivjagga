const gallery = document.querySelector("#gallery");
const dialog = document.querySelector("#lightbox");
const lightImg = document.querySelector("#light-img");
const lightCap = document.querySelector("#light-cap");
const photos = await fetch("/api/photos").then((res) => res.json());

const groups = [
  ["Shiva", "শিব"],
  ["Yajna", "যজ্ঞ"],
  ["Avatar", "অবতার"],
];

for (const [key, label] of groups) {
  const items = photos.filter((photo) => photo.group === key);
  if (!items.length) continue;
  const heading = document.createElement("h2");
  heading.textContent = label;
  const grid = document.createElement("div");
  grid.className = "grid";
  for (const photo of items) {
    const figure = document.createElement("figure");
    figure.className = "card";
    const button = document.createElement("button");
    button.type = "button";
    const image = document.createElement("img");
    image.src = photo.src;
    image.alt = photo.captionBn;
    button.append(image);
    button.addEventListener("click", () => {
      lightImg.src = photo.src;
      lightImg.alt = photo.captionBn;
      lightCap.textContent = photo.captionBn;
      dialog.showModal();
    });
    const caption = document.createElement("figcaption");
    caption.textContent = photo.captionBn;
    figure.append(button, caption);
    grid.append(figure);
  }
  gallery.append(heading, grid);
}
