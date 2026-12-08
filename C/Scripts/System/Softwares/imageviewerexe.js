// Image Viewer (display-only picture window)
// Shows a single local JPG/PNG image inside a Windows 95 styled window.
// Supports basic Zoom In / Zoom Out / Fit-to-window / Actual size controls.

function ImageViewerEXE(url, pageTitle){
    // Default demo image (relative to /C/Desktop.html)
    const src = url || "./Styles/images/Sample/demo.jpg";
    const title = pageTitle || src.split("/").pop();

    const content = `
    <div class="iv-window">
        <!-- Menu bar -->
        <div class="iv-menubar">
            <span><span class="underline">F</span>ile</span>
            <span><span class="underline">E</span>dit</span>
            <span><span class="underline">V</span>iew</span>
            <span><span class="underline">H</span>elp</span>
        </div>

        <!-- Toolbar -->
        <div class="iv-toolbar">
            <button class="iv-tool" title="Zoom In" onclick="IVZoom(this, 1.25)">
                <img src="./Styles/icons/maximize.svg" alt=""><span>Zoom In</span>
            </button>
            <button class="iv-tool" title="Zoom Out" onclick="IVZoom(this, 0.8)">
                <img src="./Styles/icons/minimize.svg" alt=""><span>Zoom Out</span>
            </button>
            <button class="iv-tool" title="Fit to window" onclick="IVFit(this)">
                <img src="./Styles/icons/restore.svg" alt=""><span>Fit</span>
            </button>
            <button class="iv-tool" title="Actual size" onclick="IVActual(this)">
                <img src="./Styles/icons/button-up.svg" alt=""><span>1:1</span>
            </button>
        </div>

        <!-- Image viewport -->
        <div class="iv-viewport">
            <img class="iv-image iv-fit" src="${src}" alt="${title}"
                onload="IVLoaded(this)"
                onerror="IVError(this)">
        </div>

        <!-- Status bar -->
        <div class="iv-statusbar">
            <span class="iv-status-text">Loading...</span>
            <span class="iv-status-zoom">100%</span>
        </div>
    </div>`;

    // WindowExe(title, width, height, img, maximizable, ontop, content)
    WindowExe(title, 520, 460, "camera-0.png", true, false, content);
}

// Helper: locate the image element within the same window as a control.
function IVGetImage(el){
    const win = el.closest(".Window");
    return win ? win.querySelector(".iv-image") : null;
}

// Apply the current zoom factor stored on the image dataset.
function IVApplyZoom(img){
    const scale = parseFloat(img.dataset.zoom || "1");
    img.classList.remove("iv-fit");
    img.style.width = (img.naturalWidth * scale) + "px";
    img.style.height = "auto";
    IVUpdateStatus(img, Math.round(scale * 100) + "%");
}

function IVZoom(button, factor){
    const img = IVGetImage(button);
    if(!img) return;
    // When coming from "Fit" mode, base the zoom on the currently shown size.
    let base = parseFloat(img.dataset.zoom || "0");
    if(!base){
        base = img.naturalWidth ? (img.clientWidth / img.naturalWidth) : 1;
    }
    img.dataset.zoom = Math.min(Math.max(base * factor, 0.1), 8);
    IVApplyZoom(img);
}

function IVFit(button){
    const img = IVGetImage(button);
    if(!img) return;
    img.dataset.zoom = "";
    img.style.width = "";
    img.style.height = "";
    img.classList.add("iv-fit");
    IVUpdateStatus(img, "Fit");
}

function IVActual(button){
    const img = IVGetImage(button);
    if(!img) return;
    img.dataset.zoom = "1";
    IVApplyZoom(img);
}

function IVLoaded(img){
    const win = img.closest(".Window");
    const text = win && win.querySelector(".iv-status-text");
    if(text){
        text.textContent = img.naturalWidth + " x " + img.naturalHeight + " px";
    }
}

function IVError(img){
    const win = img.closest(".Window");
    const text = win && win.querySelector(".iv-status-text");
    if(text) text.textContent = "Could not display the image.";
    img.style.display = "none";
}

function IVUpdateStatus(img, zoomLabel){
    const win = img.closest(".Window");
    const zoom = win && win.querySelector(".iv-status-zoom");
    if(zoom) zoom.textContent = zoomLabel;
}
