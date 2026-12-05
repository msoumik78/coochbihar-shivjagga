const site = await fetch("/api/site").then((res) => res.json());
document.querySelector("#history").textContent = site.history || "";
