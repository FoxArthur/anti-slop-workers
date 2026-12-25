# Working out the chosen design

## Before drawing
- Read the product's spec for every screen and state it needs. List the screens you will make and those you leave out.
- Read the winning design's verdict. Fix its open points first; they get multiplied by every screen.
- Agree on what is delivered: mockup or real product. Mockup is the default.

## Build it once
- Turn the design into **roles**, not raw values: ground, area, text, quiet text, action, text on action, second action, line, state. Screens use roles only. A theme is then one more column of values.
- Build shared parts once (header, row, switch, button) and compose the screens from them.
- Make one self-contained HTML: a clickable version on top, and below it every screen side by side (in every theme).
- Keep states consistent when clicking through. If settings says all is well, the check screen may not show an error.

## Themes and variants
- Test the design in the hardest theme early. In a two-colour theme, coloured areas and grey text vanish: use lines, weight, size and filled against outlined instead.
- On, off, done, selected and wrong must be clear without colour.
- Theme pickers: show the real colours, sized by how much each is used, measured from rendered screens instead of guessed. Mark the choice with a ring and a tick that covers nothing important.
- Colours that users can choose for their own content may clash with themes. Raise it with the user.

## Check
- By script, for every screen in every theme: text fits, contrast is at least 4.5:1, targets are large enough, nothing overlaps.
- Click through the main path with a script, and open the page at a narrow width.
- Look at every sheet yourself. Scripts miss awkward line breaks, covered details and contradictions.
- For a large set, have the judge score the new screens as well, and say so if you didn't.

## Deliver
The page, what is on it, what is not designed or tested, and where it departs from the spec. Ask before building it into the product.
