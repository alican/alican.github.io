---
name: ALICAN.DE Teletext
description: A level-1 teletext service for the web, driven by a worn-out 90s TV remote.
colors:
  tt-black: "#000000"
  tt-red: "#FF0000"
  tt-green: "#00FF00"
  tt-yellow: "#FFFF00"
  tt-blue: "#0000FF"
  tt-magenta: "#FF00FF"
  tt-cyan: "#00FFFF"
  tt-white: "#FFFFFF"
  room: "#0B0B0D"
  room-lift: "#16171B"
  tube-off: "#191C1B"
  body-edge: "#0B0B0C"
  body-shoulder: "#1A1A1D"
  body-face: "#232326"
  key-rubber: "#3B3C40"
  key-rubber-hi: "#4B4C51"
  key-rubber-lo: "#303135"
  digit-rubber: "#56575C"
  digit-rubber-hi: "#67686D"
  digit-rubber-lo: "#4A4B50"
  key-well: "#09090A"
  legend: "#F2F2F3"
  legend-soft: "#D2D3D7"
  print: "#C9CACD"
  print-silver: "#C8C8CC"
  print-model: "#8F9095"
  ir-window: "#3D0A0F"
  ir-window-deep: "#190406"
  led-off: "#4A1015"
  led-on: "#FF2B20"
  power-red: "#AD161D"
  power-red-hi: "#D8333A"
  power-red-lo: "#7E0C12"
  fastext-red: "#A2242A"
  fastext-green: "#267A3F"
  fastext-yellow: "#B5962B"
  fastext-blue: "#2B4B9D"
  fastext-red-hi: "#CF4A50"
  fastext-green-hi: "#4DA667"
  fastext-yellow-hi: "#E2C85B"
  fastext-blue-hi: "#5576C8"
  masking-paper: "#E2D1A1"
  marker-ink: "#17171A"
  tape-film: "rgba(232, 208, 136, 0.2)"
  tape-gloss: "rgba(255, 250, 230, 0.08)"
  tape-edge: "rgba(255, 247, 222, 0.5)"
  tape-crease: "rgba(255, 250, 235, 0.2)"
  tape-bubble: "rgba(255, 250, 235, 0.35)"
  tape-dirt: "rgba(30, 22, 10, 0.6)"
  ir-glint: "rgba(255, 140, 140, 0.16)"
  hint: "#8B8E96"
  kbd-face: "#1D1E22"
  kbd-edge: "#2E3035"
typography:
  teletext:
    fontFamily: "Bedstead, Courier New, monospace"
    fontSize: "20px"
    fontWeight: 400
    lineHeight: "20px"
    letterSpacing: "0px"
  maker:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "15px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.3em"
  key:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1
  key-digit:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "17px"
    fontWeight: 600
    lineHeight: 1
  key-prog:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "21px"
    fontWeight: 500
    lineHeight: 1
  key-phone:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "19px"
    fontWeight: 600
    lineHeight: 1
  key-digit-phone:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "20px"
    fontWeight: 600
    lineHeight: 1
  print:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "11px"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.16em"
  key-label:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "11px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.06em"
  key-label-phone:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.06em"
  marker:
    fontFamily: "Permanent Marker, Marker Felt, cursive"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.02em"
  hint:
    fontFamily: "Archivo Narrow, Arial Narrow, sans-serif"
    fontSize: "13px"
    fontWeight: 500
    lineHeight: 1.55
rounded:
  kbd: "4px"
  fastext: "8px"
  key-top: "9px"
  ir: "9px"
  key: "11px"
  ttx-frame: "10px"
  fastext-phone: "12px"
  remote-phone-y: "26px"
  remote-top-y: "28px"
  remote-phone-x: "30px"
  remote-top-x: "34px"
  crt-key-phone: "15px"
  remote-bottom-x: "44px"
  remote-bottom-y: "54px"
spacing:
  key-gap: "10px"
  pad-gap-y: "13px"
  pad-gap-x: "14px"
  section-gap: "18px"
  remote-pad-x: "18px"
components:
  remote-key:
    backgroundColor: "{colors.key-rubber}"
    textColor: "{colors.legend}"
    typography: "{typography.key}"
    rounded: "{rounded.key}"
    height: "32px"
  remote-key-digit:
    backgroundColor: "{colors.digit-rubber}"
    textColor: "{colors.legend}"
    typography: "{typography.key-digit}"
    rounded: "{rounded.key}"
    height: "32px"
  remote-key-power:
    backgroundColor: "{colors.power-red}"
    textColor: "{colors.legend}"
    size: "30px"
  remote-key-pressed:
    textColor: "{colors.tt-yellow}"
  fastext-red:
    backgroundColor: "{colors.fastext-red}"
    rounded: "{rounded.fastext}"
    height: "15px"
  fastext-green:
    backgroundColor: "{colors.fastext-green}"
    rounded: "{rounded.fastext}"
    height: "15px"
  fastext-yellow:
    backgroundColor: "{colors.fastext-yellow}"
    rounded: "{rounded.fastext}"
    height: "15px"
  fastext-blue:
    backgroundColor: "{colors.fastext-blue}"
    rounded: "{rounded.fastext}"
    height: "15px"
  remote-body:
    backgroundColor: "{colors.body-face}"
    padding: "0 18px"
    width: "204px"
  masking-label:
    backgroundColor: "{colors.masking-paper}"
    textColor: "{colors.marker-ink}"
    typography: "{typography.marker}"
---

# Design System: ALICAN.DE Teletext

## Overview

**Creative North Star: "The Set in the Corner, 1993"**

The browser is a television tuned to a teletext service. Everything inside the screen obeys the level-1 standard without exception: a 40 by 25 grid of character cells, eight fully saturated colours, 2 by 3 block mosaics, double height and flash. Outside the screen there is only a dark room and a remote control. The site has no pages in the web sense, only numbered teletext pages that are "searched for" and painted row by row.

Density is the native density of teletext: every one of the 1,000 cells is available, and pages fill them. Hierarchy comes from colour bands, double height and mosaic lettering, never from font size, because there is only one size. The remote is the household's old 90s TV remote, after thirty years on the coffee table: black moulded plastic, domed rubber keys, thumb-worn legends, scratches, a crack held together with yellowed tape, and a masking-tape label someone wrote in marker. It belongs to the room, not the broadcast.

**Key Characteristics:**
- One typeface (Bedstead) at one size on a fixed cell grid; double height is the only scale step.
- Eight inks, no tints: colour is either on or off.
- Block mosaics for every graphic: logos, section mastheads, the weather map, the picture of the day.
- Discrete motion only: a rolling page counter, row-by-row paint and the flash attribute.
- A remote control as the entire navigation system, mirrored on the keyboard, and visibly well used.
- A tube you can switch: curvature, scanlines, flicker, snow, a rolling hum bar, bloom and colour fringes, all on one CRT key.
- Switching on is a ritual: interference, the picture rolling into vertical hold, a test card, then the page.
- Three original games on 600–603, drawn in the same mosaic grid and eight inks.

## Colors

The screen uses only the eight teletext colours at full strength. The room and the remote are near-neutral charcoals that give the screen the only light in the scene.

### Primary
- **Teletext Yellow** (tt-yellow): page numbers, the P-entry, the header clock, headlines on story pages, and the focus ring of every control.
- **Teletext Cyan** (tt-cyan): secondary text, alternating list rows, table headers, and the fourth Fastext label.
- **Teletext White** (tt-white): body text, and the band of the Wikipedia section.

### Secondary
- **Teletext Red** (tt-red): News section band, falling values, the first Fastext label, and errors.
- **Teletext Green** (tt-green): Markets band, rising values, metadata (points, wind), the map's land.
- **Teletext Magenta** (tt-magenta): the Fun section band.
- **Teletext Blue** (tt-blue): information footer bands (row 22), the About band and the index logo band, and dot leaders.

### Neutral
- **Teletext Black** (tt-black): the screen field and text boxes over mosaics.
- **Room** (room) with **Room Lift** (room-lift): the page around the set, lit faintly from the screen.
- **Tube Off** (tube-off): the dark grey glass of a switched-off set.

### The remote
- **Body** (body-edge, body-shoulder, body-face): black plastic, darker at the rounded sides so the face reads as curved.
- **Key rubber** (key-rubber with -hi and -lo) for function keys, and **digit rubber** (digit-rubber with -hi and -lo) for the lighter number keys. Both sit in **key wells** (key-well).
- **Legend** (legend), **Print** (print), **Print Silver** (print-silver) and **Print Model** (print-model): key legends, printed labels, the maker's mark, and the model number.
- **Power red** (power-red with -hi and -lo), and the dark red **IR window** (ir-window, ir-window-deep) with its LED (led-off, led-on).
- **Aged Fastext** (fastext-red/green/yellow/blue with -hi): the four colour keys, faded from use.
- **Repairs**: yellowed cellophane (tape-film, tape-gloss, tape-edge, tape-crease, tape-bubble, tape-dirt), and **masking paper** (masking-paper) written in **marker ink** (marker-ink).

### Named Rules
**The Eight Inks Rule.** Inside the screen only the eight teletext colours appear: no tints, no opacity, no gradients. A colour is on or it is off.

**The Section Colour Rule.** Each magazine owns one colour for its masthead band and index heading: News red, Markets green, Wikipedia white, Weather cyan, Fun magenta, Games yellow (with blue ink), About blue.

**The Blue Is Paper Rule.** Blue is never text on black (2.4:1). Blue works as a band, as text on light bands (white, cyan, green), or as dot leaders, which are decoration.

## Typography

**Screen Font:** Bedstead (public domain, self-hosted as `teletext/fonts/bedstead.otf`), with Courier New as fallback
**Remote Font:** Archivo Narrow (self-hosted woff2), with Arial Narrow as fallback
**Handwriting:** Permanent Marker (self-hosted woff2), only on the masking-tape label

**Character:** Bedstead reproduces the SAA5050 character generator, including its diagonal rounding, so text looks the way a 1980s decoder drew it. Archivo Narrow is the legend printed on the plastic: compact, upright, utilitarian.

### Hierarchy
- **Teletext** (400, 20px on a 20px line, cell 12 by 20 virtual px): every character on the screen. The 480 by 500 virtual screen is scaled as a whole to fit its box.
- **Double height** (the same face, scaled 2x vertically over two rows): article titles, joke and fact text, market headline figures, subtitles.
- **Mosaic lettering** (5 by 7 block glyphs, one sixel per pixel; the index logo uses 2x scale with proportional widths): section mastheads in rows 1 to 3 and the ALICAN logo.
- **Maker's mark** (700, 15px, 0.3em): ALICAN at the top of the remote.
- **Key legends** (600; 17px on number keys, 16px elsewhere, 21px for − and +; 19–20px on phones): printed on the rubber.
- **Printed labels** (700, 11px, 0.16em, uppercase): PROGR, TELETEXT and the model number, printed on the body.
- **Key label** (600, 11px, 0.06em, uppercase; 12px on phones): INDEX, HOLD, REVEAL.
- **Marker** (Permanent Marker, 14px): the handwritten VIDEOTEXT label.
- **Hint** (500, 13px/1.55): the keyboard note under the remote on desktop.

### Named Rules
**The One Size Rule.** The screen has exactly one type size. Emphasis comes from colour, a band, double height or mosaic lettering, never from a second font size or weight.

**The Clip, Don't Shrink Rule.** Text that does not fit is word-wrapped onto more rows or more subpages, or clipped on a word boundary with an ellipsis. It is never scaled down.

## Layout

The screen is a 40 by 25 cell grid (480 by 500 virtual px), plus an 80 by 75 sixel mosaic layer drawn on a pixelated canvas behind the text. Row 0 is the header: the P-entry, ALICAN.DE, the rolling page number, the date, and a clock in `HH:MM/SS` form. Content pages follow one frame: rows 1 to 3 a section masthead (mosaic word on the left, two label lines and the subpage counter on the right), rows 5 to 20 content, row 22 a blue information band with sources and links, and row 24 the four Fastext labels at columns 0, 10, 20 and 30.

On desktop the set fills the viewport height at 6:5 with the remote docked to its right (204px wide), in a 90s layout from top to bottom: IR window, maker's mark and power key, number pad, PROGR keys, a printed TELETEXT frame around the Fastext and function keys, and the taped crack above the model number. Below 820px, or at portrait aspect ratios, the set becomes a full-width 1:1 screen with 5–6px of overscan. The remote reflows into a landscape keypad underneath: the Fastext row on top, digits on the left, PROGR and the function keys on the right, and the taped corner at the bottom, with 42px touch targets.

**The Grid Is Law Rule.** Every glyph, band and mosaic lands on a cell or a sixel. Nothing is positioned between cells.

## Elevation & Depth

The screen is flat: depth inside it is conveyed only by colour bands and the mosaic logo's one-sixel red drop. The set has a thin flat bezel (two spread rings, #141518 and #232429) and one deep shadow (`0 50px 90px -30px rgba(0,0,0,0.9)`). A glass layer adds scanlines (250 per screen height, 125 on phones) and a radial falloff at the edges.

**Tube effects** (on by default, switched with the CRT key or C, remembered in `localStorage` as `tt-crt`): the picture is inset to 95.5% and bent by an SVG displacement filter (barrel strength 0.045; Safari keeps everything except the bend). The tube corners are rounder (4.5% by 5.5%), with an inner edge shadow and a soft highlight on the glass. Scanlines and vignette sit on the glass and bend with the picture. Text gets bloom (`0 0 5px` at 40% of its colour) and a 0.6px red/blue convergence fringe. Over the tube, outside the bend: snow (SVG noise at 7%, jumping every 0.12s), a mains hum bar rolling down in 8s, and a flicker that varies brightness by at most 3.5%. With effects off, the screen is the flat, clean level-1 page.

**The Calm Tube Rule.** Flicker never changes brightness by more than 4%, nothing on the tube flashes, and under `prefers-reduced-motion` the snow, flicker and hum bar stand still or disappear. The bend stays, because it does not move.

The remote is a physical object and is drawn as one: a side-to-side gradient for the curved face, an overlay of SVG-noise grain for moulded plastic, worn highlights at two corners, and two shadows (`0 32px 54px -20px rgba(0,0,0,0.9)` and `0 8px 14px -6px rgba(0,0,0,0.7)`). Keys are domed (a radial gradient lit from the top) and sit in a 2px dark well (`0 0 0 2px #09090A`) over a short shadow (`0 3px 4px 1px rgba(0,0,0,0.55)`). Pressing drops a key 1px and tightens its shadow to `0 1px 1px`.

**The Thirty Years Rule.** The remote shows its age, and every mark is drawn: scratches and scuffs as hairline SVG strokes, thumb-worn legends as an SVG-noise mask, the crack as a jagged SVG path with a light lip, and repairs as SVG tape with torn ends, texture, creases, bubbles and trapped dirt. Wear never covers a control; the masking label and the tape sit only on bare plastic.

## Shapes

The screen has square cells with only a slight tube radius on the set (2.2% by 2.6%). The remote is a long slab with elliptical ends (34px by 28px at the top, 44px by 54px at the bottom; 30px by 26px on phones). Keys are rounded rectangles, slightly fuller at the bottom (9px top, 11px bottom). The power key is round, and the Fastext keys are capsules (8px; 12px on phones). The TELETEXT frame is a 1px printed line with 10px corners, broken by its label.

## Components

### Remote keys
- **Shape:** domed rubber in a dark well, 32px tall (42px on phones), 9px/11px corners.
- **Number keys:** lighter digit rubber. **Function keys:** darker key rubber. Legends are white, and the most-used ones (1, 5, 0, +) are rubbed off by an SVG-noise mask.
- **Hover / Press / Focus:** hover brightens slightly. On press the key drops 1px over 60ms. Focus shows a 2px Teletext Yellow ring at a 4px offset.
- **Toggled (HOLD, REVEAL):** `aria-pressed="true"` turns the icon and label Teletext Yellow.
- **Power:** a round red key at the top right that really switches the set off (the picture collapses to a line, then a dot, leaving dark grey glass) and on again. Number, PROGR and Index keys wake a set in standby.
- **Icons:** authored 1.7px-stroke SVGs in the teletext remote convention: a framed screen with lines (Index), a framed pause (Hold), a framed question mark (Reveal), plain chevrons for subpages, and the power symbol.

### CRT key
- **Style:** a small capsule between the maker's mark and the power key, labelled CRT; Teletext Yellow when the tube effects are on (`aria-pressed="true"`), print grey when off.

### Fastext keys
- **Style:** four aged capsules in red, green, yellow and blue inside the TELETEXT frame. Their screen labels are red, green, yellow and cyan, because blue text is unreadable.
- **State:** disabled (desaturated, dimmed) when the page has no link for that colour. Their accessible names carry the live label and page number.

### Switch-on sequence (signature)
On load, and whenever the power key switches the set back on: grey interference with tearing rows and a rolling dark bar (1.15s; 0.45s on power-on), then the test card rolls into vertical hold through fading noise (0.7s; 0.35s), holds with a live clock (2.1s; 0.9s), and gives way to the page search. Any key or tap skips it. Under reduced motion there is no interference or roll, and the card holds for 1.4s.

The test card is original: a mid-grey grid with a castellated border, red, green, blue and white convergence squares in the corners, and a circle holding the ALICAN.DE ident, the eight teletext colour bars, a six-step grey scale, a frequency grating with a red centre cross, the live date and time, and SIGNAL TEST.

### Games
- **Layout:** row 1 is the scoreboard on a blue band. Rows 2–22 are the play field (80×63 sixels on the mosaic canvas, redrawn at 30fps). Rows 12 and 14 carry centred messages on black, row 23 the controls in cyan, and row 24 Fastext between the games.
- **Sprites:** drawn in sixels from the eight inks only. RALLY has a yellow player bat, a cyan bat for the set, a white ball, a blue dashed net and magenta walls. TELLY ZAP has a cyan remote with a red IR tip and tellies with white aerials and static on their screens. BYTE RUN has green walls set back one sixel from the corridors, white byte dashes, yellow HOLD pickups, a cyan player and red, magenta and white bugs (blue while frozen).
- **Input:** arrows or WASD, SPACE and ESC; on the remote, the subpage arrows, PROGR keys and REVEAL/HOLD; on touch, tapping and swiping the screen. Best scores are kept in `localStorage` (`tt-hi-*`).

### Repairs (signature)
- **Taped crack:** across the lower body, a jagged crack runs from the left edge and is held by a strip of yellowed cellophane tape that wraps past both sides, rotated about -9deg (-5deg on phones, across the bottom-left corner).
- **Masking-tape label:** VIDEOTEXT in black marker on crêpe masking tape, stuck crooked over the TELETEXT frame (next to the power key on phones).

### Section masthead (signature)
Rows 1 to 3 hold a full-width mosaic band in the section colour. The section word is in 5 by 7 mosaic letters in a contrasting ink, two right-aligned label lines sit next to it, and an `n/N` subpage counter sits in the top-right cell.

### Page reference
A white or cyan label, blue dot leaders, and a yellow three-digit page number. The whole row is a link to that page.

### Header row
`P` + entry (green while typing), ALICAN.DE in yellow, the page number (rolling while searching), the date in white, and the clock in yellow. HOLD replaces the P-entry with yellow on red.

## Do's and Don'ts

### Do:
- **Do** build every new page as `Screen` cells and sixels through `TT.Screen`, with the masthead, row 22 information band and row 24 Fastext frame.
- **Do** attribute every external source on row 22, and link out with "Read online" where the source has a page.
- **Do** use double height for the one thing on a page that matters most, and only when the text fits on few enough rows.
- **Do** keep motion discrete: the header counter rolls at 45ms per step, rows paint two per frame, flash runs 0.75s on and 0.25s off (foreground only), and subpages rotate every 16s unless HOLD is on.
- **Do** honour `prefers-reduced-motion`: no power-on, no row paint, no flash, a still frame on 888, and still tube effects.
- **Do** keep every tube effect behind the CRT key, so the clean page is always one press away.
- **Do** let any key or tap skip the switch-on sequence.
- **Do** keep the games original and in the teletext world: block mosaics, eight inks, scoreboard on row 1.
- **Do** put personal contact data (the Impressum on 899) only on the ink canvas via `inkText`: drawn as pixels in the same face, grid, fringes and bloom, scrambled in the source, never as DOM text or a `mailto:` link.

### Don't:
- **Don't** use any colour inside the screen beyond the eight inks, and don't set blue text on black.
- **Don't** add a second type size, a second screen face, or smooth transitions between pages.
- **Don't** let wear or repairs cover a control, or turn the remote into a clean modern gadget. The LED in the IR window is a flat red dot when lit, with no glow.
- **Don't** put a real manufacturer's logo on the remote; the maker's mark is ALICAN.
- **Don't** fabricate content. Every page shows live data or says the source is off air.
