# alican.de – Teletext

alican.de ist ein Teletext-Dienst fürs Web: 40×25 Zeichen, 8 Farben, Blockgrafik, live gefüllt mit Hacker News, Wikipedia, Wetter, Kursen, Fakten, Witzen und drei kleinen Spielen. Seitennummer eintippen, fertig.

## Lokal starten

```bash
npm install
npm start          # Teletext auf http://localhost:3000
npm run web95      # alte Web95-Version auf http://localhost:3001
```

## Veröffentlichen

Die Seite liegt in `teletext/` und ist rein statisch. Jeder Push auf `main` startet `.github/workflows/pages.yml`: Der Job kopiert `teletext/` auf den Branch `gh-pages`, und GitHub Pages liefert ihn unter **alican.de** aus (Domain über `teletext/CNAME`).

```bash
git push origin main
```

- Der alte Hugo-Blog liegt unverändert auf `master` (Archiv). Ein Push auf `master` würde ihn wieder veröffentlichen.
- `teletext/404.html` leitet unbekannte Pfade auf den Teletext um: `/437` öffnet Seite 437, `/impressum/` Seite 899.
- Web95 (`index.html`, `C/`, `PIOS/`, `Styles/`) bleibt im Repo, wird aber nicht veröffentlicht. `upstream` zeigt auf die Web95-Vorlage.

---

# Web95 (Original)
Web 95 is an "API" for making your own Windows 95 Like Website! This repository is only the template for your website.
<hr>

Live Demo: https://trestoxd.github.io/Web95/

<img width="1387" height="945" alt="Captura de pantalla 2026-04-28 094507" src="https://github.com/user-attachments/assets/1fb00799-59e7-470d-8c8c-ffb6da970cda" />

## How to use it?
If used, please credit! 
You can change everything in the Website But it's thinked to only change the External.css and The External Software Folder, so you can create your own Software in the website, so when the Repo is updated you don't lose your work (or you can merge it).
