#!/usr/bin/env node
// Build the slide deck from a persona usability run.
// usage: node build.mjs <runDir>                  -> <runDir>/report.html
//        node build.mjs <runDir> --public <outDir> -> <outDir>/index.html + redacted shots/
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const SKILL = path.dirname(path.dirname(new URL(import.meta.url).pathname));
const DIR = path.resolve(process.argv[2] || ".");
const pubIdx = process.argv.indexOf("--public");
const PUBLIC = pubIdx > -1;
const OUT = PUBLIC ? path.resolve(process.argv[pubIdx + 1] || "public") : DIR;
const results = fs
	.readdirSync(path.join(DIR, "results"))
	.filter((f) => f.endsWith(".json"))
	.map((f) => {
		try {
			return JSON.parse(fs.readFileSync(path.join(DIR, "results", f), "utf8"));
		} catch (e) {
			console.error("bad json", f, e.message);
			return null;
		}
	})
	.filter(Boolean)
	.sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }));
const meta = JSON.parse(fs.readFileSync(path.join(DIR, "meta.json"), "utf8"));

const esc = (s) =>
	String(s ?? "")
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;");
const pub = meta.public || {};
const EXCLUDE = PUBLIC ? (pub.exclude || []).map((r) => new RegExp(r)) : [];
const N = results.length;
const ones = ["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
const tens = ["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
const nWord = N < 20 ? ones[N] : N < 100 ? tens[Math.floor(N / 10)] + (N % 10 ? "-" + ones[N % 10] : "") : String(N);
const shotOk = (p) => {
	if (!p || EXCLUDE.some((r) => r.test(p))) return false;
	const f = path.join(DIR, p);
	return fs.existsSync(f) && fs.statSync(f).size > 40000;
};
const cut = (s, n) => { s = String(s || ""); return s.length > n ? s.slice(0, n).replace(/\s+\S*$/, "") + "…" : s; };
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const num = (v) => (typeof v === "number" ? v : Number(v) || 0);
const outcomes = ["success", "partial", "failed", "blocked"];
const sevs = ["critical", "major", "minor", "positive"];
const byPersona = Object.fromEntries(results.map((r) => [r.id, r]));
const allFindings = results.flatMap((r) =>
	(r.findings || []).map((f) => ({ ...f, pid: r.id })),
);
const count = (arr, key) =>
	arr.reduce((m, x) => ((m[x[key]] = (m[x[key]] || 0) + 1), m), {});
const oc = count(results, "outcome");
const sc = count(allFindings, "severity");
const scoreKeys = ["ease", "clarity", "trust", "delight", "would_return"];
const scoreAvg = Object.fromEntries(
	scoreKeys.map((k) => [k, avg(results.map((r) => num(r.scores?.[k])).filter(Boolean))]),
);
const prompts = results.reduce((a, r) => a + num(r.prompts_used), 0);
const shotsTotal = results.reduce(
	(a, r) =>
		a +
		new Set(
			[...(r.steps || []).map((s) => s.screenshot), ...(r.findings || []).map((f) => f.screenshot)].filter(shotOk),
		).size,
	0,
);

const areaStats = {};
for (const f of allFindings) {
	const a = f.area || "Other";
	areaStats[a] ??= { critical: 0, major: 0, minor: 0, positive: 0 };
	if (areaStats[a][f.severity] !== undefined) areaStats[a][f.severity]++;
}
const areas = Object.entries(areaStats)
	.map(([a, s]) => [a, s, s.critical * 5 + s.major * 3 + s.minor])
	.sort((x, y) => y[2] - x[2]);

const segments = {};
for (const r of results) {
	const s = (r.segment || "Other").split("|")[0].trim();
	segments[s] ??= [];
	segments[s].push(r);
}

const slides = [];
const add = (cls, html, label) => slides.push({ cls, html, label });

const pill = (o) => `<span class="pill o-${esc(o)}">${esc(o)}</span>`;
const sev = (s) => `<span class="sev s-${esc(s)}">${esc(s)}</span>`;
const pidLink = (id) => {
	const r = byPersona[id];
	return r ? `<a class="pid" data-goto="j-${esc(id)}">${esc(id)}</a>` : `<span class="pid">${esc(id)}</span>`;
};
const personaName = (r) => esc(String(r.persona || r.id).split(",")[0]);

add(
	"cover",
	`<div class="cover-grid">
  <div>
    <div class="kicker">Synthetic usability study · ${esc(meta.date)}</div>
    <h1>${meta.coverTitle || `${nWord[0].toUpperCase() + nWord.slice(1)} strangers<br/>walk into <em>${esc(meta.product)}</em>.`}</h1>
    <p class="lede">${N} AI personas, each driven by its own ${esc(meta.model)} agent, used the live product at ${esc(meta.url)} in ${esc(meta.window)}. This deck is what they did, where they got stuck, and what to fix.</p>
  </div>
  <div class="cover-stats">
    <div><b>${results.length}</b><span>personas</span></div>
    <div><b>${allFindings.length}</b><span>findings</span></div>
    <div><b>${shotsTotal}</b><span>screenshots</span></div>
    <div><b>${prompts}</b><span>real prompts sent</span></div>
  </div>
</div>
<div class="foot">Use ← → or click to move · G for overview · click a persona id to jump to its journey</div>`,
	"Cover",
);

add(
	"",
	`<div class="kicker">01 · Method</div><h2>What this evidence is, and what it isn't</h2>
<div class="three">
  <div class="card"><h3>What we ran</h3><ul>
    <li>Synthetic browser testing: each agent got a persona, a goal and a start URL in ${esc(meta.product)}.</li>
    <li>Agents saw a DOM snapshot (text + numbered controls), clicked, typed and took screenshots of their own tab.</li>
    <li>Budget per persona: ${esc(meta.budget)}.</li>
    <li>${esc(meta.account)}.</li>
  </ul></div>
  <div class="card ok"><h3>Good evidence for</h3><ul>
    <li>Reproducible interface failures: broken paths, dead buttons, missing labels, unclear costs.</li>
    <li>Gaps between what a page promises and what the product shows.</li>
    <li>Where a goal-driven visitor runs out of obvious next steps.</li>
  </ul></div>
  <div class="card warn"><h3>Not evidence for</h3><ul>
    <li>How real customers feel or convert. Persona quotes are hypotheses, not participant accounts.</li>
    <li>Market sizing or demand. More personas ≠ more representative.</li>
    <li>Visual pixel issues the agent could not see; agents read the DOM first and screenshots second.</li>
  </ul></div>
</div>
<p class="note">Framing follows Swarm's “AI Usability Testing: Methods, Evidence, and Tradeoffs”: keep each finding tied to the step and screenshot it came from, and label it <b>observed</b> or <b>interpretation</b>.</p>`,
	"Method",
);

const segOrder = Object.keys(segments).sort();
add(
	"",
	`<div class="kicker">02 · The panel</div><h2>Who walked in</h2>
<div class="panel">${segOrder
		.map(
			(s) => `<div class="seg"><div class="seg-h">${esc(s)} <i>${segments[s].length}</i></div>${segments[s]
				.map(
					(r) =>
						`<a class="pc o-${esc(r.outcome)}" data-goto="j-${esc(r.id)}"><b>${esc(r.id)}</b><span>${personaName(r)}</span><em>${esc(String(r.goal || "").slice(0, 70))}</em></a>`,
				)
				.join("")}</div>`,
		)
		.join("")}</div>
<div class="legend">${outcomes.map((o) => `${pill(o)} ${oc[o] || 0}`).join(" &nbsp; ")}</div>`,
	"Panel",
);

const bar = (v, max, cls = "") =>
	`<div class="bar ${cls}"><i style="width:${max ? (100 * v) / max : 0}%"></i></div>`;
const maxArea = Math.max(1, ...areas.map((a) => a[1].critical + a[1].major + a[1].minor + a[1].positive));
add(
	"",
	`<div class="kicker">03 · Scoreboard</div><h2>How the visits went</h2>
<div class="two">
  <div>
    <h3>Outcome</h3>
    <div class="stack">${outcomes
		.map((o) => `<i class="o-${o}" style="flex:${oc[o] || 0}" title="${o}">${oc[o] ? (oc[o] >= 6 ? `${o} ${oc[o]}` : oc[o]) : ""}</i>`)
		.join("")}</div>
    <h3>Average persona scores <small>(1–10, self-reported by agents: interpretation)</small></h3>
    ${scoreKeys
		.map(
			(k) =>
				`<div class="row"><span>${k.replace("_", " ")}</span>${bar(scoreAvg[k], 10)}<b>${scoreAvg[k].toFixed(1)}</b></div>`,
		)
		.join("")}
    <h3>Findings by severity</h3>
    <div class="sevrow">${sevs.map((s) => `<div class="sevbox s-${s}"><b>${sc[s] || 0}</b><span>${s}</span></div>`).join("")}</div>
  </div>
  <div>
    <h3>Findings by product area</h3>
    ${areas
		.slice(0, 14)
		.map(
			([a, s]) =>
				`<div class="row area"><span>${esc(a)}</span><div class="sbar">${["critical", "major", "minor", "positive"]
					.map((k) => `<i class="s-${k}" style="width:${(100 * s[k]) / maxArea}%"></i>`)
					.join("")}</div><b>${s.critical + s.major + s.minor}<small>+${s.positive}</small></b></div>`,
		)
		.join("")}
  </div>
</div>`,
	"Scoreboard",
);

if (meta.run) {
	const r = meta.run;
	const t = r.tokens || {};
	const total = (t.cacheRead || 0) + (t.input || 0) + (t.output || 0) || 1;
	const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(2) + "M" : n >= 1e3 ? (n / 1e3).toFixed(0) + "k" : String(n));
	add(
		"",
		`<div class="kicker">Cost and time</div><h2>${esc(r.headline || "What the run cost")}</h2>
<div class="cover-stats four">${(r.stats || []).map((s) => `<div><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`).join("")}</div>
<h3>Where the tokens went</h3>
<div class="stack tok"><i class="s-positive" style="flex:${t.cacheRead || 0}">cache reads ${fmt(t.cacheRead || 0)}</i><i class="s-major" style="flex:${Math.max(t.input || 0, total * 0.11)}">input ${fmt(t.input || 0)}</i><i class="s-critical" style="flex:${Math.max(t.output || 0, total * 0.11)}">output ${fmt(t.output || 0)}</i></div>
<ul class="ev">${(r.notes || []).map((n) => `<li>${n}</li>`).join("")}</ul>`,
		"Cost and time",
	);
}

add(
	"",
	`<div class="kicker">04 · By segment</div><h2>Where each audience landed</h2>
<table class="tbl"><thead><tr><th>Segment</th><th>n</th><th>Outcome mix</th><th>Ease</th><th>Clarity</th><th>Trust</th><th>Would return</th><th>Critical+major</th></tr></thead><tbody>${segOrder
		.map((s) => {
			const rs = segments[s];
			const o = count(rs, "outcome");
			const fs_ = rs.flatMap((r) => r.findings || []);
			const sa = (k) => avg(rs.map((r) => num(r.scores?.[k])).filter(Boolean)).toFixed(1);
			return `<tr><td>${esc(s)}</td><td>${rs.length}</td><td><div class="stack mini">${outcomes
				.map((x) => `<i class="o-${x}" style="flex:${o[x] || 0}"></i>`)
				.join("")}</div></td><td>${sa("ease")}</td><td>${sa("clarity")}</td><td>${sa("trust")}</td><td>${sa("would_return")}</td><td>${fs_.filter((f) => f.severity === "critical" || f.severity === "major").length}</td></tr>`;
		})
		.join("")}</tbody></table>`,
	"Segments",
);

const themesPath = path.join(DIR, "themes.json");
const themes = fs.existsSync(themesPath) ? JSON.parse(fs.readFileSync(themesPath, "utf8")) : { themes: [], positives: [], roadmap: [] };

if (themes.headline) {
	add(
		"",
		`<div class="kicker">05 · Headline</div><h2>${esc(themes.headline.title)}</h2>
<ol class="big">${themes.headline.points.map((p) => `<li>${p}</li>`).join("")}</ol>`,
		"Headline",
	);
}

themes.themes.forEach((t, i) => {
	const shots = (t.screenshots || []).filter(shotOk).slice(0, 2);
	add(
		"theme",
		`<div class="kicker">Theme ${i + 1} of ${themes.themes.length} · ${esc(t.area)}</div>
<div class="theme-h"><h2>${esc(t.title)}</h2><div class="badges">${sev(t.severity)}<span class="conf c-${esc(t.confidence)}">${esc(t.confidence)} confidence</span><span class="freq">${t.personas.length}/${results.length} personas</span></div></div>
<div class="theme-grid ${shots.length ? "" : "noshot"}">
  <div>
    <p class="lede sm">${t.summary}</p>
    <h3>Evidence</h3><ul class="ev">${t.evidence.map((e) => `<li>${e}</li>`).join("")}</ul>
    ${t.quotes?.length ? `<div class="quotes">${t.quotes.map((q) => `<blockquote>“${esc(q.text)}”<cite>${pidLink(q.pid)}</cite></blockquote>`).join("")}</div>` : ""}
    <div class="fix"><b>Fix</b> ${t.recommendation}</div>
    <div class="pids">${t.personas.map(pidLink).join("")}</div>
  </div>
  ${shots.length ? `<div class="shots">${shots.map((s) => `<img src="${esc(s)}" loading="lazy" data-zoom/>`).join("")}</div>` : ""}
</div>`,
		`T${i + 1} ${t.title}`,
	);
});

if (themes.positives?.length) {
	add(
		"",
		`<div class="kicker">What worked</div><h2>Keep doing this</h2><div class="posgrid">${themes.positives
			.map((p) => `<div class="card ok"><h3>${esc(p.title)}</h3><p>${p.detail}</p><div class="pids">${(p.personas || []).map(pidLink).join("")}</div></div>`)
			.join("")}</div>`,
		"Positives",
	);
}

if (themes.roadmap?.length) {
	add(
		"",
		`<div class="kicker">What to do next</div><h2>Prioritised fixes</h2>
<table class="tbl road"><thead><tr><th>#</th><th>Change</th><th>Impact</th><th>Effort</th><th>Theme</th></tr></thead><tbody>${themes.roadmap
			.map((r, i) => `<tr><td>${i + 1}</td><td>${r.change}</td><td><span class="lvl l-${esc(r.impact)}">${esc(r.impact)}</span></td><td><span class="lvl l-${esc(r.effort)}">${esc(r.effort)}</span></td><td>${esc(r.theme)}</td></tr>`)
			.join("")}</tbody></table>`,
		"Roadmap",
	);
}

add(
	"divider",
	`<div class="kicker">Part two</div><h1>${nWord[0].toUpperCase() + nWord.slice(1)} journeys</h1><p class="lede">One slide per persona: goal, steps, screenshots, findings and their own words. Click any screenshot to enlarge.</p>`,
	"Journeys",
);

for (const r of results) {
	const steps = r.steps || [];
	const shots = [
		...new Set([...steps.map((s) => s.screenshot), ...(r.findings || []).map((f) => f.screenshot)].filter(shotOk)),
	].slice(0, 4);
	const shownSteps = steps.length > 7 ? [...steps.slice(0, 4), { gap: steps.length - 6 }, ...steps.slice(-2)] : steps;
	const fs_ = [...(r.findings || [])].sort((a, b) => sevs.indexOf(a.severity) - sevs.indexOf(b.severity)).slice(0, 4);
	add(
		"journey",
		`<div class="j-head"><div><div class="kicker">${esc(r.id)} · ${esc(r.segment)}</div><h2>${esc(r.persona)}</h2><p class="goal"><b>Goal</b> ${esc(r.goal)}</p></div><div class="j-out">${pill(r.outcome)}<div class="minis">${scoreKeys
			.map((k) => `<span title="${k}"><b>${num(r.scores?.[k]) || "–"}</b>${k.replace("would_return", "return")}</span>`)
			.join("")}</div></div></div>
<div class="j-grid ${shots.length ? "" : "noshot"}">
  <div class="j-left">
    <p class="sum">${esc(r.summary)}</p>
    <ol class="steps">${shownSteps
		.map((s) =>
			s.gap
				? `<li class="gap">… ${s.gap} more steps</li>`
				: `<li><b>${esc(s.action)}</b><span>${esc(cut(s.observation, 120))}</span></li>`,
		)
		.join("")}</ol>
  </div>
  <div class="j-right">
    ${shots.length ? `<div class="thumbs t${shots.length}">${shots.map((s) => `<img src="${esc(s)}" loading="lazy" data-zoom/>`).join("")}</div>` : ""}
    <ul class="finds">${fs_
		.map((f) => `<li>${sev(f.severity)}<span class="ev-${esc(f.evidence)}">${esc(f.evidence === "observed" ? "obs" : "int")}</span><b>${esc(f.title)}</b> <em>${esc(cut(f.detail, 110))}</em></li>`)
		.join("")}</ul>
    ${r.think_aloud?.length ? `<blockquote class="ta">“${esc(r.think_aloud[0])}”${r.think_aloud[1] ? `<br/>“${esc(r.think_aloud[r.think_aloud.length - 1])}”` : ""}</blockquote>` : ""}
  </div>
</div>`,
		`${r.id} ${personaName(r)}`,
	);
}

add(
	"appx",
	`<div class="kicker">Appendix</div><h2>Run conditions and limits</h2>
<div class="two"><div class="card"><h3>Setup</h3><ul>${meta.setup.map((s) => `<li>${s}</li>`).join("")}</ul></div>
<div class="card warn"><h3>Known limits of this run</h3><ul>${meta.limits.map((s) => `<li>${s}</li>`).join("")}</ul></div></div>
<p class="note">${PUBLIC && pub.note ? pub.note : "Raw evidence: <code>results/*.json</code> (one file per persona) and <code>shots/</code>."}</p>`,
	"Appendix",
);

const css = fs.readFileSync(path.join(SKILL, "assets", "deck.css"), "utf8");
const js = fs.readFileSync(path.join(SKILL, "assets", "deck.js"), "utf8");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${esc(meta.product)} · ${N}-persona synthetic usability study</title>
<link rel="preconnect" href="https://fonts.googleapis.com"/><link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,600;1,9..144,400&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet"/>
<style>${css}</style></head><body>
<div id="stage"><div id="deck">${slides
	.map((s, i) => `<section class="slide ${s.cls}" id="${s.cls === "journey" ? "j-" + esc(s.label.split(" ")[0]) : "s" + i}" data-label="${esc(s.label)}"><div class="inner">${s.html}</div><div class="pg">${i + 1} / ${slides.length}</div></section>`)
	.join("\n")}</div></div>
<div id="progress"><i></i></div><div id="overview"></div><div id="zoom"><img/></div>
<script>${js}</script></body></html>`;
let final = html;
if (PUBLIC) {
	for (const [a, b] of pub.swaps || []) final = final.split(a).join(b);
	const og = [
		pub.description && `<meta name="description" content="${esc(pub.description)}"/>`,
		pub.title && `<meta property="og:title" content="${esc(pub.title)}"/>`,
		pub.description && `<meta property="og:description" content="${esc(pub.description)}"/>`,
		pub.ogImage && `<meta property="og:image" content="${esc(pub.ogImage)}"/><meta name="twitter:card" content="summary_large_image"/>`,
	].filter(Boolean).join("");
	final = final.replace("<title>", og + "<title>");
	fs.mkdirSync(path.join(OUT, "shots"), { recursive: true });
	const used = new Set([...final.matchAll(/src="(shots\/[^"]+)"/g)].map((m) => m[1]));
	const boxes = (pub.mask || []).map((m) => `drawbox=x=${m.x}:y=${m.y}:w=${m.w}:h=${m.h}:color=${m.color || "0x111113"}@1:t=fill`).join(",");
	for (const s of used) {
		const from = path.join(DIR, s);
		const to = path.join(OUT, s);
		if (boxes) execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", from, "-vf", boxes, to]);
		else fs.copyFileSync(from, to);
	}
	console.log(`public: ${used.size} screenshots${boxes ? " masked and" : ""} copied to ${OUT}/shots`);
}
fs.writeFileSync(path.join(OUT, PUBLIC ? "index.html" : "report.html"), final);
console.log(`${PUBLIC ? "index.html" : "report.html"}: ${slides.length} slides, ${results.length} personas, ${allFindings.length} findings`);
