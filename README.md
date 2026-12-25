# Anti-slop workers

A [Claude Code](https://code.claude.com/docs) skill that gives you several distinct designs to choose from and throws out the ones that look AI-made.

One agent designs. A second agent judges, and it sees only the pictures. Every design gets a slop score from 0 to 100, and anything above 30 is scrapped. The rounds continue until five designs pass, and then you pick one.

It works for websites, apps, dashboards, posters, slides, logos and emails.

## Install

### As a plugin

In Claude Code, run these two commands:

```
/plugin marketplace add FoxArthur/anti-slop-workers
/plugin install anti-slop-workers@anti-slop-workers
```

Start a new session. The command is `/anti-slop-workers:anti-slop-workers`, because plugin commands start with the plugin's name. To update later, run `/plugin marketplace update anti-slop-workers` and then `/plugin update anti-slop-workers@anti-slop-workers`.

### As a skill

This gives you the short command, `/anti-slop-workers`. It works in PowerShell, macOS and Linux terminals:

```sh
git clone https://github.com/FoxArthur/anti-slop-workers.git "$HOME/.claude/skills/anti-slop-workers"
```

Start a new session. To update later:

```sh
git -C "$HOME/.claude/skills/anti-slop-workers" pull
```

To use it in one project only, clone it into that project's `.claude/skills/` folder instead.

Pick one of the two, or the skill shows up twice.

### Requirements

- Chrome or Edge. If yours isn't found, set `CHROME_PATH` to the browser's program file.
- Node.js 18 or newer
- Python 3

The scripts install no packages.

## Use it

These examples use the short command. With the plugin, type `/anti-slop-workers:anti-slop-workers` instead.

```
/anti-slop-workers a website for my bakery
```

You can also just ask, for example "give me 5 styles for my website" or "this looks like AI slop, show me alternatives".

Change the defaults in the same sentence:

```
/anti-slop-workers 3 poster designs for a jazz night, limit 25
/anti-slop-workers a website for my bakery, use frontend-design
```

| Setting | Default |
|---|---|
| Designs to approve | 5 |
| Pass limit | 30 (lower is stricter) |
| Screens per design | The 1 to 3 that show the product best |
| Output folder | `anti-slop-workers/` in the current folder |

## How it works

```mermaid
flowchart TD
    A[Your material and wishes] --> B[Metric adapted and calibrated, brief written]
    B --> C[Designer agent makes designs]
    C --> D[Script takes pictures and reports flaws]
    D --> E[Judge agent scores the pictures]
    E -->|Above 30| F[Scrapped]
    F --> C
    E -->|30 or lower| G[Approved]
    G --> H[All approved designs on one page]
    H -->|More, but calmer| C
    H -->|You pick one| I[All screens, themes, clickable version]
```

Three rules make the scores worth something:

- **The designer never approves its own work.**
- **The judge sees only pictures.** It never gets the code, the reasoning or the name of the design skill.
- **The limit is fixed before the first design.**

You get `approved-designs.html`, a single page with every approved design and its score. Nothing in your real product changes unless you say so.

## The slop score

Slop is the look you get when nobody decided anything. The judge gives 0 to 10 points on ten criteria: colour, decorative effects, containers, typography, composition, hierarchy, point of view, component detail, cliché and finish.

| Score | Meaning |
|---|---|
| 0-15 | Design annual. Rare. |
| 16-30 | Clearly designed by someone |
| 31-50 | Decent but generic, or a good idea badly finished |
| 51-75 | Reads as AI-made to most designers |
| 76-100 | Textbook slop |

A serious failure sets a minimum score, so unreadable text can't hide behind nice colours. The metric covers the purple gradients and glass cards, and also what AI makes when told to avoid those, such as cream paper with a serif and terracotta.

The full metric is in [`references/metric.md`](references/metric.md). Edit it to make the judge stricter or to add clichés from your field.

## Bring your own design skill

The process decides when a design is good enough. A separate design skill decides how to design, and you can swap it:

- **Name one:** an installed skill, a folder or a link. It asks before installing anything from the internet.
- **Name none:** it asks you. You can also have one made for your project.
- **No preference:** it uses [impeccable](https://github.com/pbakaus/impeccable) if you have it, and otherwise makes one.

You can switch between rounds, or let two skills compete under the same judge.

## Data and privacy

The plugin has no server, account, analytics or tracking, and its author receives nothing.

- **What Claude sees:** your material, the designs and their pictures are processed by Claude, like everything else you do in Claude Code. Anthropic's terms and your own Claude settings apply to that.
- **What runs on your computer:** two small scripts, [`render.mjs`](scripts/render.mjs) and [`build-viewer.py`](scripts/build-viewer.py). They read and write files in the output folder. `render.mjs` opens the designs in your Chrome or Edge with a temporary profile, so it can't see your browsing data, and it blocks that browser from loading anything from the internet. The profile is deleted afterwards.
- **What may go online:** Claude itself may look something up or download a free font while it works. That goes through Claude Code's normal tools and permissions. A design skill you plug in has its own rules.

## What's in here

| File | What it does |
|---|---|
| [`SKILL.md`](SKILL.md) | The process Claude follows |
| [`references/metric.md`](references/metric.md) | The slop score |
| [`references/agents.md`](references/agents.md) | Prompts for the designer and the judge |
| [`references/brief-template.md`](references/brief-template.md) | The design brief |
| [`references/design-skill.md`](references/design-skill.md) | How to plug in, combine or make a design skill |
| [`references/work-out.md`](references/work-out.md) | How the chosen design is worked out |
| [`.claude-plugin/`](.claude-plugin) | Makes this repo installable as a plugin, and holds its icon |
| [`scripts/render.mjs`](scripts/render.mjs) | Takes the pictures and reports small text, weak contrast and overflow |
| [`scripts/build-viewer.py`](scripts/build-viewer.py) | Recalculates the scores and builds the results page |

## Licence

[MIT](LICENSE)
