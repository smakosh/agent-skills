# From records to a report

## Clustering

1. Load every `results/*.json`. Count outcomes, findings by severity and findings by area.
2. Read the critical and major findings first. Group them by root cause, not by page: "billing goes to the wrong org" is one theme even when it shows up in chat, compare and audio.
3. Rank themes by severity, then by how many personas hit them. Keep 8 to 12 themes. Fold the rest into journeys.
4. Keep positives. A report with only problems gets ignored, and it hides what not to break.

## Verify every count

For each theme, find a string that defines it: an error message, an id, a URL, a label. Grep the records and list exactly the personas that contain it.

```bash
grep -l "insufficient credits" $RUN/results/*.json | xargs -n1 basename | sed 's/.json//'
```

The `personas` array, the badge (`7/50`), the headline and the evidence bullets must all use that one number. Reviewers check this first.

## Confidence

| Level | Rule |
|---|---|
| high | 3 or more personas, independently, with observed evidence |
| medium | 2 personas, or mostly interpretation |
| low | 1 persona; say what would confirm it |

Say when load or the shared account could explain a finding. Fifty agents on one account is not how real traffic looks.

## Screenshots

Only put screenshots on theme slides that you have opened and checked. The shared screenshot lock can capture another persona's tab or a blank frame. The build skips files under 40 KB, because those are almost always blank.

## `themes.json`

```json
{
  "headline": { "title": "One sentence", "points": ["3-5 bullets; <b>bold</b> allowed"] },
  "themes": [{
    "title": "Plain sentence naming the problem",
    "area": "Billing / Chat",
    "severity": "critical | major | minor",
    "confidence": "high | medium | low",
    "personas": ["p04", "p11"],
    "summary": "What happens, with the exact error text in <code>",
    "evidence": ["one bullet per observation, citing persona ids"],
    "quotes": [{ "pid": "p04", "text": "persona voice" }],
    "recommendation": "the fix",
    "screenshots": ["shots/p04-05.png"]
  }],
  "positives": [{ "title": "", "detail": "", "personas": [] }],
  "roadmap": [{ "change": "", "impact": "high | medium | low", "effort": "high | medium | low", "theme": "T1" }]
}
```

## `meta.json`

```json
{
  "date": "18 December 2026",
  "product": "the Lounge",
  "url": "lounge.example.com",
  "model": "Claude Opus 5.5",
  "window": "one shared, signed-in Chrome window",
  "account": "Same production account for all personas, one tab each",
  "budget": "≤ 4 prompts, ≤ 1 image, no purchases, no deletes",
  "coverTitle": "optional HTML for the cover h1",
  "setup": ["how the run was set up"],
  "limits": ["what weakens the evidence"],
  "run": {
    "headline": "12½ minutes and about $27.50 of tokens",
    "stats": [{ "value": "12m 27s", "label": "wall clock" }],
    "tokens": { "cacheRead": 54137036, "input": 1860677, "output": 460447 },
    "notes": ["the arithmetic and what is excluded"]
  },
  "public": {
    "title": "og:title", "description": "og:description", "ogImage": "https://…/cover.png",
    "exclude": ["^shots/p30-"],
    "mask": [{ "x": 0, "y": 700, "w": 237, "h": 65 }],
    "swaps": [["private-id", "priv…id"]],
    "note": "footer line on the appendix slide (HTML)"
  }
}
```

## Cost arithmetic

Sum token usage across the persona agents from your harness (most expose input, cached input and output tokens per agent). Then:

```
cost = cacheRead × cachedInputPrice + (input − cacheRead) × inputPrice + output × outputPrice
```

State the rates you used and their source, and give the upper bound if uncached input may have been billed as cache writes. Divide by the number of personas for a per-persona figure.
