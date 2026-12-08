// Desktop website shortcuts ("Verknüpfungen") — admin-curated.
//
// Shortcuts are NOT created by visitors. Instead, the site owner drops classic
// Windows ".url" files into the /C/shortcuts/ folder and lists them in
// /C/shortcuts/shortcuts.json (a static host can't enumerate a folder on its
// own). Each shortcut renders like a normal desktop shortcut: the site's
// (pixelated) favicon plus the Shortcut decorator, and opens the site in a new
// browser tab when double-clicked.
//
// A ".url" file looks like:
//     [InternetShortcut]
//     URL=https://github.com
//     Icon=./Styles/AppIcons/custom.ico   (optional, overrides the favicon)
//
// The file name (without ".url") becomes the label on the desktop.
(function () {
    const overlay = document.getElementById('Overlay');
    if (!overlay) return;

    const SHORTCUTS_DIR = './shortcuts/';
    const MANIFEST = SHORTCUTS_DIR + 'shortcuts.json';
    const DEFAULT_ICON = './Styles/AppIcons/msie1-0.png';

    function domainOf(url) {
        try {
            return new URL(url).hostname;
        } catch (e) {
            return '';
        }
    }

    // Small favicon from Google's service; upscaled + pixelated via CSS.
    function faviconUrl(url) {
        const domain = domainOf(url);
        if (!domain) return DEFAULT_ICON;
        return 'https://www.google.com/s2/favicons?domain=' +
            encodeURIComponent(domain) + '&sz=32';
    }

    // Parse a Windows ".url" (INI-style) file body.
    function parseUrlFile(text) {
        const url = (text.match(/^\s*URL\s*=\s*(.+?)\s*$/im) || [])[1];
        const icon = (text.match(/^\s*Icon(?:File)?\s*=\s*(.+?)\s*$/im) || [])[1];
        if (!url) return null;
        return { url: url, icon: icon || '' };
    }

    function labelFromFile(file) {
        return decodeURIComponent(file).replace(/\.url$/i, '');
    }

    // Build a .desktop_button element for a shortcut.
    function buildElement(id, label, url, iconOverride) {
        const btn = document.createElement('button');
        btn.className = 'desktop_button';
        btn.dataset.iconId = 'shortcut-' + id;
        btn.dataset.shortcutId = id;
        btn.title = url;
        btn.setAttribute('ondblclick',
            "window.open('" + url.replace(/'/g, "\\'") + "','_blank','noopener')");

        const icon = document.createElement('img');
        const usePixel = !iconOverride;
        icon.className = usePixel ? 'appicon pixelated' : 'appicon';
        icon.src = iconOverride || faviconUrl(url);
        icon.alt = '';
        // Fall back to a generic web icon if the favicon can't be loaded.
        icon.onerror = function () {
            this.onerror = null;
            this.classList.remove('pixelated');
            this.src = DEFAULT_ICON;
        };

        const decor = document.createElement('img');
        decor.className = 'appdecor';
        decor.src = './Styles/icons/System/Shortcut.ico';
        decor.alt = '';

        const p = document.createElement('p');
        p.textContent = label;

        btn.appendChild(icon);
        btn.appendChild(decor);
        btn.appendChild(p);
        return btn;
    }

    function addToDesktop(el) {
        overlay.appendChild(el);
        if (window.DesktopIcons && window.DesktopIcons.register) {
            window.DesktopIcons.register(el);
        }
    }

    // Load one ".url" file and place it on the desktop.
    function loadShortcut(file) {
        return fetch(SHORTCUTS_DIR + file)
            .then(function (r) {
                if (!r.ok) throw new Error('HTTP ' + r.status);
                return r.text();
            })
            .then(function (text) {
                const parsed = parseUrlFile(text);
                if (!parsed) {
                    console.warn('Shortcut has no URL:', file);
                    return;
                }
                addToDesktop(buildElement(file, labelFromFile(file),
                    parsed.url, parsed.icon));
            })
            .catch(function (err) {
                console.warn('Could not load shortcut', file, err);
            });
    }

    // Read the manifest, then load every listed ".url" file.
    fetch(MANIFEST)
        .then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
        })
        .then(function (list) {
            if (!Array.isArray(list)) return;
            list.forEach(loadShortcut);
        })
        .catch(function () {
            // No manifest / no shortcuts folder — nothing to render.
        });
})();
