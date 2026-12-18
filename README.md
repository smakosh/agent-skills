<p align="center">
  <img src=".github/banner.svg" alt="agent-skills: battle-tested playbooks for coding agents" width="100%" />
</p>

<p align="center">
  <a href="#skills"><img alt="skills" src="https://img.shields.io/badge/skills-2-36e2c4?style=flat-square&labelColor=0b0e11" /></a>
  <a href="LICENSE"><img alt="license" src="https://img.shields.io/badge/license-MIT-a98bff?style=flat-square&labelColor=0b0e11" /></a>
  <img alt="works with" src="https://img.shields.io/badge/works%20with-Claude%20Code%20·%20Codex%20·%20Cursor%20·%20Empryo-f2b54d?style=flat-square&labelColor=0b0e11" />
</p>

<p align="center">
  Skills I use on real products, written down so an agent can repeat them.<br/>
  Each skill is a folder with a <code>SKILL.md</code>, plus the scripts and references it needs.
</p>

---

## Install

```bash
npx skills add smakosh/agent-skills
```

Or copy a skill folder by hand:

```bash
git clone https://github.com/smakosh/agent-skills
cp -r agent-skills/skills/persona-usability-test ~/.claude/skills/   # Claude Code
cp -r agent-skills/skills/persona-usability-test ~/.agents/skills/   # Codex, Empryo and others
```

Then ask your agent for what the skill does, for example *"run a persona usability test on https://example.com"*.

## Skills

| Skill | What it does | Best for |
| --- | --- | --- |
| [**persona-usability-test**](skills/persona-usability-test) | Interviews you about your audience, builds a panel of AI personas, sends one browser agent per persona through your live product, and turns the evidence into a slide deck with themes, journeys, cost and a fix list. | Pre-release UX checks, finding silent failures, onboarding and pricing audits |
| [**marketing**](skills/marketing) | Builds an evidence-backed marketing system from product code and authorized analytics: positioning, discovery, launches, conversion and retention, with no invented results. | Marketing audits, go-to-market work, measurement reviews, launch reports |

---

## persona-usability-test

<p align="center">
  <a href="https://smakosh.github.io/lounge-usability-test/"><img src=".github/deck-1.jpg" alt="Cover slide: Fifty strangers walk into the Lounge" width="49%" /></a>
  <a href="https://smakosh.github.io/lounge-usability-test/#8"><img src=".github/deck-8.jpg" alt="Theme slide with evidence, quotes and a fix" width="49%" /></a>
  <a href="https://smakosh.github.io/lounge-usability-test/#5"><img src=".github/deck-5.jpg" alt="Cost and time slide" width="49%" /></a>
  <a href="https://smakosh.github.io/lounge-usability-test/#31"><img src=".github/deck-31.jpg" alt="One persona's journey slide" width="49%" /></a>
</p>

<p align="center"><b><a href="https://smakosh.github.io/lounge-usability-test/">Open the live example deck →</a></b> · <a href="https://smakosh.com/blog/fifty-ai-personas-usability-test">Read the write-up</a></p>

The first run sent **50 personas** through [LLM Gateway's Lounge](https://lounge.llmgateway.io) in **12 min 27 s** and produced **361 findings**. The agent tokens cost **about $27.50** at Claude Opus 5.5 API rates, or **$0.55 per persona**.

```mermaid
flowchart LR
  A[Interview<br/>audience, jobs, budget] --> B[Panel<br/>segments × areas × traits]
  B --> C[Brief + harness<br/>smoke test]
  C --> D[N agents in parallel<br/>one Chrome tab each]
  D --> E[results/*.json<br/>steps · findings · screenshots]
  E --> F[Themes<br/>counts verified by grep]
  F --> G[Slide deck<br/>cost · journeys · fixes]
  G -. optional .-> H[Redact + publish]
```

**What you get**

- **An interview before anything runs.** It asks about your segments, their jobs, where they come from, languages, accessibility needs and budget, then proposes a panel for you to approve.
- **A harness that drives your own signed-in Chrome.** On macOS, through JXA. Each agent gets its own tab, sees a numbered DOM snapshot, clicks and types like a user, and takes screenshots behind a shared lock.
- **Evidence you can check.** Every finding is labelled *observed* or *interpretation* and tied to a step and a screenshot. Theme counts are verified against the records.
- **A deck that reads like a research readout.** Method and limits, panel, scoreboard, cost and time, segments, themes with fixes, positives, a roadmap, one journey per persona and an appendix.
- **Safe publishing.** Screenshots are excluded, masked and text-swapped from config, and an OCR pass flags any private text left over.

<details>
<summary><b>Files</b></summary>

```
skills/persona-usability-test/
├── SKILL.md                     the workflow
├── references/
│   ├── personas.md              interview questions and panel design
│   ├── brief-template.md        what every persona agent reads
│   └── synthesis.md             clustering, count checks, JSON schemas, cost maths
├── scripts/
│   ├── ux.sh, ux.js             Chrome harness (open, snap, click, type, shot …)
│   ├── build.mjs                results → slide deck (local or public)
│   └── find-private-text.swift  OCR check before publishing
└── assets/deck.css, deck.js     deck styles and navigation
```

</details>

**Needs:** macOS, Google Chrome with *View → Developer → Allow JavaScript from Apple Events* turned on, Screen Recording permission for your terminal, Node 18+, and an agent that can run sub-agents in parallel. Publishing also needs `ffmpeg`.

---

## marketing

A playbook for turning what a product actually does into reasons to try it, paths into it and learning you can measure. It inventories positioning, pages, pricing, proof, search, launches and attribution, keeps a claims register, and builds only the channels the brief warrants. It measures one qualified outcome per product and hands off with dated evidence. It never invents customers, sends, spend or lift.

[Read the skill →](skills/marketing/SKILL.md) · [Playbooks →](skills/marketing/reference/playbooks.md)

---

## Writing your own

A skill is a folder with a `SKILL.md` whose frontmatter has a `name` and a `description` saying when to use it. Keep the body a workflow an agent can run without asking, put long material in `references/`, and anything executable in `scripts/`.

## License

[MIT](LICENSE) © Ismail Ghallou
