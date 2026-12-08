function LoremIpsumEXE() {
    WindowExe('Lorem Ipsum', 520, 420, 'doc_Notepad.ico', true, false, `
        <div style="padding: 10px; overflow-y: auto; height: calc(100% - 38px); font-family: 'Courier New', monospace; font-size: 13px; line-height: 1.6; background: white; color: black;">
            <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
            <br>
            <p>Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</p>
            <br>
            <p>Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.</p>
            <br>
            <p>Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt. Neque porro quisquam est, qui dolorem ipsum quia dolor sit amet.</p>
        </div>
    `);
}

// Register desktop icon
DesktopShortcuts_External(
    "Lorem Ipsum",
    "Open Lorem Ipsum text file",
    "LoremIpsumEXE()",
    "basic",
    "./Styles/AppIcons/doc_Notepad.ico"
);
