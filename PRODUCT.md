# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JavaScript with no build step, served as plain files (the repo's `npm start` runs `npx serve .`). All data is fetched client-side from public, keyless, CORS-enabled APIs.

## Users

Visitors to alican.de: friends, people following a link, and anyone curious who lands on the domain. They arrive without a task and stay as long as the toy keeps surprising them.

## Product Purpose

alican.de is a "random" fun page with no content of its own. It looks like a teletext service from the 1980s/90s and shows live information from elsewhere: Hacker News headlines, Wikipedia's daily featured content, weather, exchange rates, useless facts and jokes. Visitors type a page number and land on the matching teletext page. It works when typing numbers to browse feels like using a TV remote in 1993.

## Positioning

A personal toy, not a news product. Its mechanism is page-number navigation through live web content, presented within the limits of real teletext: a 40×25 character grid, eight colours and block-mosaic graphics.

## Capabilities and Constraints

- The site lives in `teletext/` and is the start page of alican.de: pushes to `main` of alican/alican.github.io publish `teletext/` to `gh-pages` (GitHub Pages, custom domain alican.de). The former Hugo blog is archived on `master`; the Web95 site (`index.html`, `C/`, `PIOS/`) stays in the repo, unpublished.
- Impressum (user decision): only as teletext page 899, linked from the index (row 23) and the About page; the old `/impressum/` URL redirects there. Address and e-mail must not be harvestable: they are stored scrambled and drawn only as canvas pixels; the mail link is built on click.
- UI language: English, Ceefax-style (user decision). Wikipedia content comes from English Wikipedia.
- Sections confirmed by the user: Hacker News, Wikipedia (featured article, did you know, on this day, random article, more), weather, markets (currencies and crypto), useless facts and jokes, and easter eggs (test card, subtitles gag, rolling page search for unknown numbers).
- Third-party content needs attribution, most of all Wikipedia (CC BY-SA).

## Brand Commitments

- Pinned by the user: "es soll aussehen wie eine teletext seite von früher" ("it should look like a teletext page from back then").
- Navigation pinned by the user: "man soll eine nummer eingeben und kommt dann auf die passende teletext seite" ("you enter a number and land on the matching teletext page").

## Evidence on Hand

No own content, by design. Every piece of information shown comes from a live third-party source. Never fabricate news, facts or figures; when a source fails, say so on the page.

## Product Principles

1. The grid is law: every screen is 40 columns by 25 rows, as real teletext was.
2. Live, not canned: content comes fresh from its sources; nothing is pretended.
3. The remote is the interface: digits, page up/down and the four coloured buttons do all the navigation, by keyboard or by tapping.
4. Fun over function: the rolling page counter, the test card and the gags are features, not decoration.
