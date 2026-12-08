// Internet Explorer 5.5 (display-only browser window)
// Renders a single local HTML file inside an IE-styled window.
// It is intentionally NOT a real browser: the address bar is read-only
// and there is no navigation to other pages.

function InternetExplorerEXE(url, pageTitle){
    // Default demo page (relative to /C/Desktop.html)
    const src = url || "../demo.html";
    const title = pageTitle || "Demo Page";

    const displayAddress = src.replace(/^\.\.\//, "").replace(/^\.\//, "");

    const content = `
    <div class="ie-window">
        <!-- Menu bar -->
        <div class="ie-menubar">
            <span><span class="underline">F</span>ile</span>
            <span><span class="underline">E</span>dit</span>
            <span><span class="underline">V</span>iew</span>
            <span>F<span class="underline">a</span>vorites</span>
            <span><span class="underline">T</span>ools</span>
            <span><span class="underline">H</span>elp</span>
        </div>

        <!-- Toolbar -->
        <div class="ie-toolbar">
            <button class="ie-tool disabled" title="Back">
                <img src="./Styles/icons/button-left.svg" alt=""><span>Back</span>
            </button>
            <button class="ie-tool disabled" title="Forward">
                <img src="./Styles/icons/button-right.svg" alt=""><span>Forward</span>
            </button>
            <button class="ie-tool disabled" title="Stop">
                <img src="./Styles/icons/close.svg" alt=""><span>Stop</span>
            </button>
            <button class="ie-tool" title="Refresh" onclick="IERefresh(this)">
                <img src="./Styles/icons/restore.svg" alt=""><span>Refresh</span>
            </button>
            <button class="ie-tool disabled" title="Home">
                <img src="./Styles/icons/System/windowslogo.ico" alt=""><span>Home</span>
            </button>
        </div>

        <!-- Address bar -->
        <div class="ie-addressbar">
            <label>Address</label>
            <div class="ie-address-input">
                <img src="./Styles/AppIcons/msie1-0.png" alt="">
                <input type="text" value="file:///${displayAddress}" readonly>
            </div>
            <img class="ie-logo" src="./Styles/AppIcons/msie1-0.png" alt="e">
        </div>

        <!-- Page viewport -->
        <div class="ie-viewport">
            <iframe class="ie-frame" src="${src}" title="${title}"
                sandbox="allow-same-origin allow-scripts"></iframe>
        </div>

        <!-- Status bar -->
        <div class="ie-statusbar">
            <span class="ie-status-text">Done</span>
            <span class="ie-status-zone"><img src="./Styles/AppIcons/mycomputer.ico" alt=""> My Computer</span>
        </div>
    </div>`;

    // WindowExe(title, width, height, img, maximizable, ontop, content)
    WindowExe("Microsoft Internet Explorer", 640, 480, "msie1-0.png", true, false, content);
}

// Reloads the currently displayed page (only the embedded frame).
function IERefresh(button){
    const win = button.closest(".Window");
    if(!win) return;
    const frame = win.querySelector(".ie-frame");
    if(frame){
        // Reassigning src forces a reload of the same document only.
        frame.src = frame.getAttribute("src");
    }
}
