---
name: anti-slop-workers
description: Runs a full design process for anything visual (app, website, dashboard, poster, slides, logo, email). Scores designs 0-100 for AI slop, has a designer agent and an independent judge agent work in rounds until enough distinct designs pass, shows the approved ones on one page, then works out the chosen one. Works with any design skill the user names, makes one, or falls back to impeccable. Use whenever the user wants several design options or styles to choose from, says a design looks like AI slop, generic or unprofessional, asks for a redesign with alternatives, wants designs scored or judged, or asks for the "anti-slop workers" or "design rounds", even if they don't name this skill. Not for one small visual fix or building a design that is already chosen.
---

# Anti-slop workers

Get from "this looks generic" to a design the user picked from several strong ones.

It works because of three separations. Keep them, whatever else you adapt:

- **The designer never approves its own work.** Another agent judges.
- **The judge sees only pictures.** A good explanation makes a weak design look better, so it never gets the reasoning, the code or the designer's own score.
- **The limit is fixed before the first design.** Otherwise it drifts towards whatever was made.

## 1. Set up

Read what the user gave you (screenshots, spec, links, existing UI) before asking anything. Then ask, in one go, only for what is still missing:

| Setting | Default |
|---|---|
| **Design skill** | See below |
| What is designed, and for whom | Take from the material |
| Look wanted, and look to avoid | Any style |
| Screens or pages per design | The 1 to 3 that show the product best |
| Designs to approve / pass limit | 5 / 30 |
| Output folder | `anti-slop-workers/` in the current folder |

With no way to ask, use the defaults and say which you used.

### The design skill

This is a plug-in slot. The process is the same with any skill in it.

1. **The user named one** (skill name, file, folder or link): use it. Don't ask again.
2. **None named:** ask. Offer the installed skills that are about visual design, "Make one for this project", and impeccable if it is installed.
3. **No answer or no preference:** impeccable if installed, otherwise make one.

Read `references/design-skill.md` for how to plug one in, combine several, or make one.

## 2. Create the project

Read `references/pictures-and-page.md` and decide how you will take the pictures. Prove it on one test page before the first design, because a wrong page size spoils every score. Write `<output>/project.json`:

```json
{"title": "Corner Bakery", "limit": 30, "target": 5, "design_skill": "impeccable", "min_text": 15,
 "screens": [{"id": "home", "label": "Home", "width": 412, "height": 915, "scale": 2.6}]}
```

`"height": "auto"` captures a whole scrolling page. Common sizes: phone 412x915, desktop 1440x900, slide 1920x1080, A-series poster 1000x1414, logo sheet 1200x900.

```
<output>/
  project.json  METRIC.md  BRIEF.md  approved-designs.html
  reference/            the current design and other source pictures
  rounds/D01-name/      one folder per design
    <screen id>.html   design.json   idea.md   verdict.json   verdict.md
                        plus one picture per screen and the overview picture (the sheet)
  tools/                your own helpers, if you write any
```

## 3. Metric

Copy `references/metric.md` to `METRIC.md` and adapt it as that file explains. Then calibrate, because an uncalibrated score means nothing:

- If there is a current design, write down your own score, and keep it (and any score the user gave) out of the files the judge reads. Have the judge score the picture blind.
- Within about 10 points of the user's view: go on. Further apart: sharpen the anchors, not the number.
- Also score one plain, stock example of this kind of design. It should fail, around 35 to 50. If it passes, the metric rewards being inoffensive.

## 4. Brief

Write `BRIEF.md` from `references/brief-template.md`. Every design uses the same real content, so the user compares designs and not texts.

## 5. Rounds

Start one designer and one judge as subagents with the prompts in `references/designer-and-judge.md`. Using this skill is the user's request for these two agents. Continue the same two agents each round, so the designer remembers feedback and the judge stays consistent.

1. The designer makes the missing number of designs plus one or two spare, renders and looks at them, and fixes its own flaws.
2. The judge scores each from the pictures and writes `verdict.json` and `verdict.md`.
3. **Over the limit: scrapped.** Move it to `rounds/_scrapped/`. A fresh idea usually beats a rescue. Revise only when the idea is strong and the points were lost on finish.
4. **Passed with a "must fix":** the designer fixes it and the judge scores the new pictures.
5. Look at every sheet yourself. Check that the designs truly differ in layout, colour, type and shapes, and not only in palette. Too similar: keep the better one.
6. Repeat until the target is reached. If two rounds in a row approve nothing, stop and look for the cause (brief too tight, metric off, designer stuck on one idea) and tell the user, rather than raising the limit quietly.

No subagents available? Do both roles yourself, judge in a separate step from the pictures only, and tell the user the judging was not independent.

## 6. Show them

Recalculate every total and build `approved-designs.html`, as `references/pictures-and-page.md` describes. Leave out anything over the limit. Send or open the page. In your message give each design's name, score and look in a few words, and your own pick with the reason. Say that a few points' difference means little and that these are pictures, not a working product.

**"Give me more, but calmer / bolder / like X":** a new round with the same metric and limit. Approved designs stay. Write `BRIEF-2.md` holding only what changes, say what the wanted look means *and* its trap (calm turns into stock, bold turns into costume), and let the judge also answer "fits the request: yes / no". No means scrapped, whatever the score. Give each round its own `group` name.

## 7. Work out the choice

When the user picks one, read `references/work-out.md`: all screens, colour themes or variants, a clickable version. Ask before changing the real product.

## Report honestly

Say what was scrapped and why, what you did not check, and where a design departs from the user's spec.
