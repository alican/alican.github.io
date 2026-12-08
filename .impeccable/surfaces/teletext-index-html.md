---
version: 1
slug: "teletext-index-html"
primary_target: "teletext/index.html"
related_targets: []
---

# Surface: teletext/index.html

Scope: the whole /teletext/ toy, one page app. Visitor mode: Experience (the visitor is inside the work; the interface is the artifact).
Audience: curious visitors to alican.de, no task. Action: type page numbers and explore. Content: live third-party data only (HN via Algolia, English Wikipedia feed, Open-Meteo, Frankfurter/ECB, CoinGecko, uselessfacts, JokeAPI). Constraints: static files, keyless CORS APIs, English Ceefax-style copy, Web95 untouched.

## Direction contract

THESIS: The browser becomes a TV tuned to a teletext service. The page *is* a 40×25 character grid with eight colours and 2×3 block mosaics, rendered with the real teletext typeface. It refuses the category default of a web page "themed" retro (cards, a pixel font, scroll).

OWN-WORLD: Black field. Pure teletext primaries #000 #F00 #0F0 #FF0 #00F #F0F #0FF #FFF, nothing in between inside the screen. Bedstead (public-domain teletext face), self-hosted. Full-width coloured title bands, double-height headlines, mosaic logo and banners, dot-leader page references, a Fastext row of four colour-keyed labels, flashing text for live markers. Outside the screen: a switchable tube, pinned by the user ("einen effekt wie flimmern etc ... wie von einem alten Röhrenmonitor ... an den rändern eine wölbung ... ein und ausschaltbar"): barrel curvature, scanlines, bloom, colour fringes, snow, hum bar and flicker under 4%, on the CRT key and, pinned by the user, a remote that looks like an old 90s Sony TV remote, repaired with tape in one spot ("wie eine alte fernbedienung von sony die an einer stelle auch mit klebeband repariert ist etc."): black moulded plastic, domed rubber keys, thumb-worn legends, scratches, a taped crack, a marker-on-masking-tape label, a working red power key, no manufacturer logo, and authored teletext icons (INDEX, HOLD, REVEAL).

STORY: Pinned by the user ("Beim laden der seite sollte erst kurz eine Bildstörung kommen und dann dieses signal test screen und danach die teletext seite"), the set switches on with interference, rolls into a test card, then searches for the page. The visitor lands on P100, sees a ticking clock and an index with page numbers, types or taps 101, watches the header counter roll while the page is "found", reads HN headlines, opens a story at 1xx, checks the mosaic weather map at 401, reveals a joke's punchline with REVEAL, stumbles on 888 and 898, and plays the original games on 600-603 (user asked for "retro spiele ... wie pong, space invaders oder pacman", built as original games in those genres, never copies).

FIRST VIEWPORT: Desktop: 4:3 screen fills the viewport height, remote docked right. Row 0 header (P-input, rolling page no., ALICAN.DE, date, live clock); rows 1–4 double-height mosaic logo on a blue band; rows 6–20 the section index with page numbers; row 22 a live top-story line; row 24 Fastext (red 101 NEWS, green 300 WIKI, yellow 400 WEATHER, cyan 500 FUN). Mobile: screen full width on top, remote keypad below. Primary action: digit entry (keyboard, remote, or clicking any page number).

FORM: Pinned teletext world; signature interaction: page search with typed digits in the header and the rolling counter, then a row-by-row paint. Motion grammar is discrete steps only: no easing and no fades, plus the flash attribute. seed: none (pinned): "es soll aussehen wie eine teletext seite von früher" / "man soll eine nummer eingeben und kommt dann auf die passende teletext seite".

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Unresolved
- Whether /teletext/ later replaces the root index.html (user's call).
