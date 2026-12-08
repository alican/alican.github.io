# Desktop shortcuts (admin only)

Desktop website shortcuts ("Verknüpfungen") are curated by the site owner, not
by visitors. To add one you drop a classic Windows `.url` file into this folder
and list it in `shortcuts.json`.

## Add a shortcut

1. Create a `.url` file in this folder. The file name (without `.url`) becomes
   the label shown on the desktop, e.g. `LinkedIn.url`:

   ```ini
   [InternetShortcut]
   URL=https://www.linkedin.com/in/your-handle
   ```

   Optional: override the (pixelated) favicon with a local icon:

   ```ini
   [InternetShortcut]
   URL=https://example.com
   Icon=./Styles/AppIcons/custom.ico
   ```

   `Icon` paths are resolved relative to `/C/Desktop.html`.

2. Add the file name to `shortcuts.json`:

   ```json
   [
       "GitHub.url",
       "LinkedIn.url"
   ]
   ```

That's it — reload the desktop and the shortcut appears. Double-clicking it
opens the website in a new browser tab. Icons use the site's favicon, upscaled
and pixelated to match the retro look; visitors can rearrange them (positions
persist per browser) but cannot add or remove shortcuts.

> The manifest is required because a static host cannot list a folder's
> contents on its own.
