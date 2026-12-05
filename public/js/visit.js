const site = await fetch("/api/site").then((res) => res.json());
document.querySelector("#address").textContent = site.address;
document.querySelector("#hours").textContent = site.hours;
const map = document.querySelector("#map");
if (site.map_url) {
  const link = document.createElement("a");
  link.href = site.map_url;
  link.textContent = "মানচিত্র দেখুন";
  map.append(link);
}
