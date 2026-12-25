# Pictures, checks and results page

This skill ships no code. Do these three jobs with the tools you already have. If you write a small helper for one, put it in `<output>/tools/`, use only what is already on the computer, and make it once so every round is measured the same way. Ask the user before installing anything.

## 1. Pictures

For every screen in `project.json`, save a PNG picture in the design's folder, named after the screen id. Then save an overview picture named `sheet`, also a PNG: all screens of that design side by side on plain grey.

- **How:** a browser tool that can set the page size and take screenshots, or the Chrome or Edge on the computer in headless mode with a new temporary profile. Delete that profile afterwards.
- **Exact size:** the page must be laid out at the given width and height, at the given scale. Don't trust the size of the picture file: headless Chrome has a minimum window width of about 500 px, so a 412 px phone screen is laid out too wide and then cut off at the right. Set the size through the browser's developer protocol, or show the page in a frame of exactly that size. Test it once with a page that prints its own `innerWidth` and `innerHeight`.
- **`"height": "auto"`:** measure the whole page first, then capture all of it.
- **Wait** until the page and its fonts have loaded.
- **Offline:** designs may not load anything from the internet. Block it where you can, and report every remote address in the files.
- **Several designs:** use a separate browser for each, at most three at a time.

## 2. Checks

Measure these in the opened page, at the real size, and report them per screen:

- content wider or taller than the canvas, or text that falls outside it
- text smaller than `min_text`
- text contrast below 4.5:1, or below 3:1 from 24 px. Where the background is a picture or gradient, judge it by eye and say so
- fonts, pictures or other files that failed to load, remote files, and errors in the page
- a screen that is missing

## 3. Results page

First recalculate every verdict. Never copy a total that a judge wrote down.

1. `scores` must be exactly ten whole numbers from 0 to 10. If not, it is a problem to report and the judge scores again. Don't repair it yourself.
2. Total = the highest of: the sum of the scores, `floor`, and 35 if any score is 8 or higher.
3. A design is approved when the total is at or under `limit`, `fit` is not `false`, and every screen has a picture.
4. List every design with its total, pass or scrapped, and its open "must fix" points.

Then build `approved-designs.html` with the approved designs only:

- One self-contained file: pictures embedded, no remote files.
- A menu at the side with each design's name and score, under its `group`. On a narrow screen it goes on top.
- Per design: name, the text from `design.json`, "Slop score N of 100, lower is better", the folder name, and all screens side by side with their labels.
- Clicking a picture enlarges it, also by keyboard. Pictures have alt text.
- Neutral grey ground and a plain system font, so the page doesn't compete with the designs.

Open the page and look at it before you show it.
