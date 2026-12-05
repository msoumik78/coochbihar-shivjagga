const hero = document.querySelector("#hero");
const homeText = document.querySelector("#home-text");
const yajna = document.querySelector("#yajna");

const [site, photos] = await Promise.all([
  fetch("/api/site").then((res) => res.json()),
  fetch("/api/photos").then((res) => res.json()),
]);

homeText.textContent = site.home_text || "";
if (site.next_yajna) yajna.textContent = site.next_yajna;

const featured = photos.find((photo) => photo.featured) || photos[0];
if (featured) {
  const image = document.createElement("img");
  image.src = featured.src;
  image.alt = featured.captionBn;
  hero.append(image);
  hero.hidden = false;
}
