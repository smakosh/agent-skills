# Designing the persona panel

A panel is a coverage plan, not a market sample. Fifty personas do not make the result more representative than five. They make it more likely that every path, audience and failure mode gets walked at least twice.

## Questions to ask the user

Ask one at a time and offer options. Accept "you decide" and say what you decided.

| # | Question | Why it matters | Default if skipped |
|---|---|---|---|
| 1 | What is the start URL, and which areas are in scope or out? | Sets the coverage grid | Every link in the main navigation |
| 2 | Who visits? Name the segments and a rough share for each. | Persona mix | Read the home and pricing pages and infer 4 to 6 segments |
| 3 | What are the top jobs people come to do? | Persona goals | One job per in-scope area |
| 4 | What single action means "it worked"? | Finish line for each goal | First successful output |
| 5 | Where do they come from (competitors, alternatives)? | Switcher personas | The 3 best-known alternatives |
| 6 | Which languages, accessibility needs and devices matter? | Edge personas | 1 non-English, 2 accessibility personas |
| 7 | May agents use the signed-in account? What is the budget, and what is forbidden? | Safety rules in the brief | 4 prompts each; no payments, deletes, invites, settings or public links |
| 8 | How many personas, and which model? | Panel size and cost | 50 on the strongest model |
| 9 | Will the report be published? | Redaction work | Local only |

## Building the grid

1. List the **areas** in scope (pages, studios, flows).
2. List the **segments** and give each a share of the panel (at least 3 personas per segment).
3. Cross areas × segments and pick goals so every area is hit by at least 2 personas from different segments.
4. Layer **traits** across the grid. Each persona gets one or two:
   - expertise: first-time, casual, power user, developer
   - patience: impatient (abandons at the first confusion), methodical
   - access: screen reader and keyboard, low vision with zoom, dyslexia
   - language: a non-English speaker who writes in their own language
   - money: price-sensitive, procurement and compliance, team lead
   - stance: skeptic, a switcher from a named competitor, an edge-case or security tester (UI-level only)
5. Make sure the panel has: 2 or more accessibility personas, 1 or more non-English, 1 impatient, 1 edge-case tester, 1 trust and pricing evaluator, and 1 returning user who works with history and search.

## Writing a persona

One line of identity, one goal with a finish line and a start URL. Short is better: the brief carries the method.

```
p07  Sofia, brand designer, visual, impatient with jargon
     Segment: Creator
     Goal: In Image Studio, understand the model and size options and generate one logo concept. Judge the result view, downloads and history.
     Start: https://example.com/image
```

Good goals:

- name a task a real visitor has ("draft a LinkedIn post and compare two models"), not a feature tour
- have a visible end state ("a downloaded file", "the reply cites sources")
- fit inside the budget (4 prompts, 1 generation)
- leave room to get lost

Avoid goals that need real money, private data, a microphone or camera, or another person.

## Checklist before launch

- [ ] Every in-scope area is covered by 2 or more personas
- [ ] Every segment has 3 or more personas
- [ ] The trait coverage above is met
- [ ] No two personas have the same goal on the same page
- [ ] The user has seen the table and said go
