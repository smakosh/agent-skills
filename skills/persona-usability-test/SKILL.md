---
name: persona-usability-test
description: Run a synthetic usability study on any live website. Interview the user about their audience, design a panel of AI personas, send one browser agent per persona through the real product in the user's signed-in Chrome, then turn the evidence into a slide-deck report with themes, journeys, cost and a fix list. Use when asked to "usability test", "test with AI personas", "send agents through my site", "simulate users", "persona walkthrough" or "UX audit with agents".
---

# Persona usability test

Send a panel of AI personas through a live product, collect evidence step by step, and hand back a slide deck that a product team can act on.

This is **synthetic browser testing**. It finds reproducible interface failures: broken paths, silent errors, dead ends, missing labels and unclear costs. It does not tell you how real customers feel or whether they will convert. Keep that line visible in every report. Agents playing personas produce hypotheses about people and observations about the interface. Only the observations are evidence.

## 0. What you need

- macOS with Google Chrome and the user signed in to the product (or a public site).
- Chrome → View → Developer → **Allow JavaScript from Apple Events** turned on. The harness drives Chrome through JXA `execute javascript`.
- Screen Recording permission for the terminal that runs the agents, so `screencapture` works.
- A way to run parallel sub-agents (Claude Code's Task tool, Codex, Empryo `background_dispatch` or similar). Use the strongest model available for the personas; they reason over long DOM snapshots.
- `node` 18+, and `ffmpeg` for publishing with masks.

Check that `osascript -e 'tell application "Google Chrome" to get URL of active tab of front window'` returns the user's tab. Some agent tools run their own debug Chrome, and AppleScript may target that one instead. If it does, close it or ask the user.

## 1. Interview the user about the audience

Ask before you design anything. Use the harness's question tool (one short question at a time, with options) and accept "you decide". Ask for:

1. **Product and scope.** Start URL, which areas are in scope, and what is out (checkout, admin, destructive settings).
2. **Who visits.** Their segments (for example developers, buyers, creators, consumers, enterprise evaluators), and a rough share for each if they know it.
3. **Jobs.** The top 3 to 5 things people come to do, and the one action that means "this worked" (sign up, first message, first export, invite a teammate).
4. **Context.** Which competitors or alternatives visitors arrive from, the locales and languages they use, accessibility needs, and the devices they use.
5. **Account and budget.** Whether agents may use the signed-in account. Per persona: maximum prompts, generations or spend; what is forbidden (payments, deletes, invites, public sharing, settings).
6. **Size and model.** How many personas (default 50, minimum 12) and which model runs them.
7. **Output.** Whether the report stays local, or will be published (it then needs redaction).

Read the product's own pages (home, pricing, docs, `llms.txt`) to fill gaps, and state your assumptions back in one message.

## 2. Design the panel

Build the panel in `<run>/personas.md` with [references/personas.md](references/personas.md). Each persona gets:

- `id` (`p01`…), a name and one-line identity, segment, goal (one task with a visible finish line), start URL.
- One or two traits that change behaviour: expertise, patience, language, an accessibility need, price sensitivity, a competitor they are switching from, a skeptical stance.

Cover every in-scope area at least twice, every segment at least 3 times, and include at least 2 accessibility personas, 1 non-English persona, 1 impatient persona, 1 edge-case or security-minded persona, and 1 evaluator looking for trust and pricing information. Show the user the panel as a table before launching.

## 3. Prepare the run

```bash
RUN=./ux-run                         # or .context/ux-test inside a repo; keep it out of git
SK=<this skill dir>
mkdir -p $RUN/results $RUN/shots
export UX_RUN=$RUN
$SK/scripts/ux.sh setup <start-url>  # opens a dedicated Chrome window for the run
```

Write `$RUN/BRIEF.md` from [references/brief-template.md](references/brief-template.md). Fill in the product, the budget, the forbidden actions and the full path to `ux.sh`. Every agent reads it first.

Smoke test the harness yourself before launching anyone: `open`, `snap`, `type`, `click`, `shot`, `close` on the start page. Fix anything that breaks now. Fifty agents will hit the same bug fifty times.

## 4. Launch the personas

- Launch one sub-agent per persona with the same model and the same short task: *"Read `<run>/BRIEF.md` and follow it exactly. You are persona pNN: <identity>. Goal: <goal>. Start URL: <url>. Segment: <segment>."*
- Launch in waves of about 16 if the harness caps concurrency. Record the start and end time of the whole run.
- Agents must never share a tab. `ux.sh open` returns the id of the tab it created; agents use only that id.
- Do not poll. Wait for agents to finish, then check that every `results/pNN.json` exists and parses.

## 5. Synthesize

Follow [references/synthesis.md](references/synthesis.md):

1. Read every record. Cluster findings into 8 to 12 themes, ranked by severity × how many personas hit them.
2. **Count personas from the records, not from memory.** For every theme, grep the results for its defining string (an error message, a URL) and list exactly the personas whose records contain it. A theme badge that says 8/50 when 7 records show it is a failed report.
3. Give each theme a confidence (high: 3 or more independent personas with observed evidence; medium: 2, or interpretation-heavy; low: 1).
4. Look at every screenshot you put on a theme slide. The screenshot lock can capture a neighbouring tab or a blank frame.
5. Write `themes.json` (headline, themes, positives, roadmap) and `meta.json` (product, model, setup, limits, run cost and time).

## 6. Cost and time

Report what the run cost, so the reader can judge whether it is worth repeating:

- The wall clock of the persona run, plus the fastest and slowest persona.
- Agent tokens split into cache reads, other input and output, and the dollar cost at the model's public API rates. Show the arithmetic and say what is excluded (usually the orchestrating session).
- What the product itself charged (credits, generations), measured from its own balance or receipts.

Put these in `meta.run` so the deck gets a cost slide.

## 7. Build the deck

```bash
node $SK/scripts/build.mjs $RUN            # -> $RUN/report.html
open $RUN/report.html
```

The deck has a cover, the method and its limits, the panel, a scoreboard, cost and time, results by segment, the headline, one slide per theme, positives, a prioritised roadmap, one journey slide per persona and an appendix. Navigate with the arrow keys; G opens an overview of all slides.

Render a few slides headless and look at them before handing off:

```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --window-size=1600,900 --screenshot=/tmp/s1.png "file://$PWD/$RUN/report.html#1"
```

## 8. Publish (only when asked)

Screenshots of a signed-in account carry private data. Before anything leaves the machine:

1. Add `meta.public`: `exclude` (regexes for screenshots to drop, such as dashboards and leaderboards with other people), `mask` (boxes to paint over, such as the account footer), `swaps` (strings to replace, such as ids and other people's names), `title`, `description`, `ogImage`, `note`.
2. `node $SK/scripts/build.mjs $RUN --public ./site`
3. OCR the published screenshots and fix every hit: `swift $SK/scripts/find-private-text.swift "email,full name,handle" site/shots/*.png`
4. Deploy `./site` as a static site (for example a public repo with GitHub Pages from `main` and `/`).

## Rules

- Never pay, upgrade, delete, invite, change settings or create public links in the user's account unless they said so. Write these rules into the brief.
- Label every finding `observed` or `interpretation`. Persona quotes and scores are interpretation.
- Note where a run never reached its target screen. That is a gap in coverage, not a finding.
- Say what the shared account changed: test chats, created items, spend. List it in the appendix.
- Credit the method: [AI Usability Testing: Methods, Evidence, and Tradeoffs](https://www.useswarm.co/blog/ai-usability-testing).
