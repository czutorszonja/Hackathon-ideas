// A picture opens large on the page; without this script its link opens the file.
const pics = [...document.querySelectorAll("a[data-big]")], big = document.querySelector("#big");
let at = 0;
function show(i) {
  at = (i + pics.length) % pics.length;
  const a = pics[at], cap = a.parentElement.querySelector("figcaption"), img = big.querySelector("img");
  img.src = a.href; img.alt = a.querySelector("img").alt;
  big.querySelector("p").textContent = [...cap.children].map((c) => c.textContent).join(" · ");
}
pics.forEach((a, i) => a.addEventListener("click", (e) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); show(i); big.showModal(); }));
big.addEventListener("click", (e) => {
  const step = e.target.dataset && e.target.dataset.step;
  if (step) show(at + Number(step)); else if (e.target.tagName !== "IMG") big.close();
});
big.addEventListener("keydown", (e) => { if (e.key === "ArrowLeft") show(at - 1); if (e.key === "ArrowRight") show(at + 1); });
big.addEventListener("close", () => pics[at].focus());
