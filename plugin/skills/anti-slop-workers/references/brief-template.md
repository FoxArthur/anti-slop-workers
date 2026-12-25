# Brief template

Keep the finished `BRIEF.md` to about a page. The designer needs facts and limits here, not style ideas: prescribed styles make the designs alike.

```markdown
# Design brief: <product>
<Two sentences: what it is and the one thing that makes it different.>

**Who uses it:** <people, place, state of mind, what they find hard>
**What the owner wants:** <their own words, quoted>
**Must not look like:** <picture in reference/, and why>
The <5> final designs must clearly differ in layout, colour, type and shapes.

## Screens
Same facts in every design. Do not invent features, slogans, statistics or decorative labels.
**1. `<id>.html`: <name>, <width> x <height>**
- <exact texts, numbers and states, including an awkward one: a long name, something off, something empty or finished>
- <what must be found first>

## Rules
- <canvas, safe areas, smallest text, contrast 4.5:1, target size>
- <what it will be built with, and what that rules out>
- Fonts free to bundle and stored locally. No remote files.
- <states that must be clear without colour alone>
- Clarity beats effect.

## Design skill
<name and path, parts to use, parts to skip, clashes>

## Files per design
`rounds/D01-short-name/`: one HTML per screen, `design.json`, `idea.md` (at most 10 lines: idea, palette, fonts, how it grows to other screens).
Pictures: <the method chosen for this project>
```

`design.json`: `{"name": "First steps", "group": "Round 1", "text": "One or two plain sentences for the owner."}`

If the work can't be drawn in HTML or SVG (a native build, a 3D render, a generated picture), the designer delivers the screen pictures itself, as PNG files named after the screen id. Everything else stays the same.
