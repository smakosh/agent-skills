const deck = document.getElementById("deck");
const slides = [...document.querySelectorAll(".slide")];
const bar = document.querySelector("#progress i");
const ov = document.getElementById("overview");
const zoom = document.getElementById("zoom");
let cur = 0;
function fit() {
	const s = Math.min(innerWidth / 1600, innerHeight / 900) * 0.98;
	deck.style.transform = `scale(${s})`;
}
function go(i) {
	cur = Math.max(0, Math.min(slides.length - 1, i));
	slides.forEach((s, j) => s.classList.toggle("on", j === cur));
	bar.style.width = `${((cur + 1) / slides.length) * 100}%`;
	history.replaceState(null, "", `#${cur + 1}`);
	[...ov.children].forEach((a, j) => a.classList.toggle("cur", j === cur));
}
slides.forEach((s, i) => {
	const a = document.createElement("a");
	a.textContent = `${i + 1}. ${s.dataset.label}`;
	a.onclick = () => {
		go(i);
		ov.classList.remove("on");
	};
	ov.appendChild(a);
});
document.addEventListener("click", (e) => {
	const t = e.target;
	if (zoom.classList.contains("on")) return zoom.classList.remove("on");
	if (t.matches("[data-zoom]")) {
		zoom.querySelector("img").src = t.src;
		return zoom.classList.add("on");
	}
	const g = t.closest("[data-goto]");
	if (g) {
		const idx = slides.findIndex((s) => s.id === g.dataset.goto);
		if (idx >= 0) return go(idx);
	}
	if (ov.classList.contains("on") || t.closest("a,button")) return;
	go(cur + (e.clientX < innerWidth / 4 ? -1 : 1));
});
document.addEventListener("keydown", (e) => {
	if (e.key === "Escape") {
		zoom.classList.remove("on");
		ov.classList.remove("on");
	} else if (["ArrowRight", "PageDown", " "].includes(e.key)) go(cur + 1);
	else if (["ArrowLeft", "PageUp"].includes(e.key)) go(cur - 1);
	else if (e.key === "Home") go(0);
	else if (e.key === "End") go(slides.length - 1);
	else if (e.key.toLowerCase() === "g") ov.classList.toggle("on");
});
addEventListener("resize", fit);
fit();
go((parseInt(location.hash.slice(1), 10) || 1) - 1);
