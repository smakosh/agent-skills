# Brief template

Copy this to `<run>/BRIEF.md` and replace every `{{…}}`. Each persona agent reads it before doing anything else.

---

# Synthetic usability test: {{PRODUCT}} ({{START_URL}})

You are one synthetic browser tester in a panel of {{N}}. You play ONE persona, given in your task, and try to reach that persona's goal in {{PRODUCT}}, using {{ACCOUNT_NOTE}}. You are not a code reviewer: judge only what the product shows you.

Method: a synthetic agent produces evidence about interface failures, not about real customers. So:

- Tie every finding to an observed step and a screenshot.
- Separate OBSERVATIONS ("clicking Submit with an empty prompt did nothing, no message") from INTERPRETATIONS ("a beginner would not know what X means"). Mark each finding `evidence: "observed"` or `evidence: "interpretation"`.
- If you did not reach the target screen, say so; do not guess what it would have shown.

## Tooling (the only way you touch the browser)

Run from `{{WORKDIR}}` with your shell tool. `export UX_RUN={{RUN}}; U={{SKILL}}/scripts/ux.sh`

| Command | What it does |
| --- | --- |
| `$U open <url>` | Opens YOUR OWN new tab and prints its id. Do this once. Use only that id. |
| `$U snap <tab> [maxChars]` | URL, title, visible text (default 6000 chars) and numbered interactive elements `[n]`. Run it again after every action; the numbers change. |
| `$U click <tab> <n>` | Clicks element `[n]`. |
| `$U type <tab> <n> "text"` | Sets text in input or textarea `[n]` (works with React). Then click the send button. |
| `$U enter <tab> <n>` | Sends Enter to `[n]`. |
| `$U scroll <tab> [px]` | Scrolls the page and its scroll areas. |
| `$U nav <tab> <url>` | Navigates your tab. |
| `$U js <tab> "<expr>"` | Evaluates a JS expression and returns it as a string. |
| `$U wait <s>` | Waits. Streaming answers need 8 to 20 s. |
| `$U shot <tab> {{RUN}}/shots/<id>-<NN>.png` | Screenshot of your tab. It prints the URL it captured: if that is not your page, take it again. |
| `$U close <tab>` | Closes your tab. Always do this at the end. |

Chain commands with `&&`, for example `$U type $T 63 "hello" && $U click $T 67 && $U wait 12 && $U snap $T 4000`. Look at your screenshots with your file-reading tool when layout, clarity or contrast matters.

## Hard rules

- {{FORBIDDEN}}
- Budget: {{BUDGET}}.
- Use only your own tab. Never touch other tabs or other computer-use tools.
- Stop after about 45 browser commands. Take 3 to 6 screenshots at meaningful moments: your first impression, the main struggle, the result.

## Output (required)

Write `{{RUN}}/results/<id>.json` in exactly this shape:

```json
{
  "id": "p07",
  "persona": "Name, one-line description",
  "segment": "{{SEGMENTS}}",
  "goal": "What the persona tried to do",
  "outcome": "success | partial | failed | blocked",
  "summary": "2-3 sentences: what happened",
  "steps": [{ "n": 1, "action": "what you did", "observation": "what the UI showed", "screenshot": "shots/p07-01.png or null" }],
  "findings": [{
    "severity": "critical | major | minor | positive",
    "area": "{{AREAS}} | Navigation | Pricing | Accessibility | Copy | Performance | Other",
    "title": "short",
    "detail": "what exactly, where",
    "evidence": "observed | interpretation",
    "reproducible": true,
    "screenshot": "shots/p07-02.png or null",
    "recommendation": "concrete fix"
  }],
  "think_aloud": ["3-6 short first-person quotes in the persona's voice"],
  "scores": { "ease": 7, "clarity": 6, "trust": 8, "delight": 5, "would_return": 7 },
  "prompts_used": 0,
  "time_to_first_value_steps": 0
}
```

Scores run from 1 to 10. Screenshot paths are relative to `{{RUN}}`. End with one line: your outcome and your 2 most important findings.
