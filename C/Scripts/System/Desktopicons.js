// Draggable desktop icons with grid snapping (Windows-style)
(function () {
    const overlay = document.getElementById('Overlay');
    if (!overlay) return;

    // Grid configuration (cell size in px)
    const CELL_W = 84;
    const CELL_H = 92;
    const PAD = 4;
    const DRAG_THRESHOLD = 4; // px before a press counts as a drag
    const STORAGE_KEY = 'desktopIconPositions';

    const icons = Array.from(overlay.querySelectorAll('.desktop_button'));

    // Give each icon a stable id based on its label so positions persist.
    // Icons that already carry a data-icon-id (e.g. website shortcuts) keep it.
    icons.forEach(function (icon, index) {
        if (icon.dataset.iconId) return;
        const label = icon.querySelector('p');
        const key = label ? label.textContent.trim() : 'icon-' + index;
        icon.dataset.iconId = key || 'icon-' + index;
    });

    function loadPositions() {
        try {
            return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
        } catch (e) {
            return {};
        }
    }

    function savePositions(positions) {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(positions));
        } catch (e) { /* ignore */ }
    }

    function gridMetrics() {
        const rect = overlay.getBoundingClientRect();
        const cols = Math.max(1, Math.floor((rect.width - PAD) / CELL_W));
        const rows = Math.max(1, Math.floor((rect.height - PAD) / CELL_H));
        return { cols: cols, rows: rows };
    }

    function cellToPixel(col, row) {
        return { x: PAD + col * CELL_W, y: PAD + row * CELL_H };
    }

    function pixelToCell(x, y) {
        return {
            col: Math.round((x - PAD) / CELL_W),
            row: Math.round((y - PAD) / CELL_H),
        };
    }

    const positions = loadPositions(); // { iconId: {col, row} }
    const occupied = {}; // "col,row" -> iconId

    function clampCell(col, row) {
        const m = gridMetrics();
        col = Math.max(0, Math.min(col, m.cols - 1));
        row = Math.max(0, Math.min(row, m.rows - 1));
        return { col: col, row: row };
    }

    // Find nearest free cell (outward ring search) to (col,row)
    function findFreeCell(col, row, ignoreId) {
        const m = gridMetrics();
        const isFree = function (c, r) {
            const k = c + ',' + r;
            return !occupied[k] || occupied[k] === ignoreId;
        };
        const start = clampCell(col, row);
        if (isFree(start.col, start.row)) return start;

        const maxR = m.cols + m.rows;
        for (let radius = 1; radius <= maxR; radius++) {
            for (let dc = -radius; dc <= radius; dc++) {
                for (let dr = -radius; dr <= radius; dr++) {
                    if (Math.max(Math.abs(dc), Math.abs(dr)) !== radius) continue;
                    const c = start.col + dc;
                    const r = start.row + dr;
                    if (c < 0 || r < 0 || c >= m.cols || r >= m.rows) continue;
                    if (isFree(c, r)) return { col: c, row: r };
                }
            }
        }
        return start;
    }

    function placeIcon(icon, col, row) {
        const id = icon.dataset.iconId;
        // free previous cell
        const prev = positions[id];
        if (prev && occupied[prev.col + ',' + prev.row] === id) {
            delete occupied[prev.col + ',' + prev.row];
        }
        const cell = findFreeCell(col, row, id);
        const px = cellToPixel(cell.col, cell.row);
        icon.style.left = px.x + 'px';
        icon.style.top = px.y + 'px';
        positions[id] = { col: cell.col, row: cell.row };
        occupied[cell.col + ',' + cell.row] = id;
    }

    // Initial layout: restore saved positions, auto-place the rest column-first
    function layout() {
        const m = gridMetrics();
        let auto = 0;
        icons.forEach(function (icon) {
            const id = icon.dataset.iconId;
            let col, row;
            if (positions[id]) {
                col = positions[id].col;
                row = positions[id].row;
            } else {
                col = Math.floor(auto / m.rows);
                row = auto % m.rows;
                auto++;
            }
            placeIcon(icon, col, row);
        });
        savePositions(positions);
    }

    layout();

    // --- Dragging ---
    let dragIcon = null;
    let offsetX = 0, offsetY = 0;
    let pressX = 0, pressY = 0;
    let moved = false;

    function onMouseDown(e) {
        if (e.button !== 0) return;
        const icon = e.target.closest('.desktop_button');
        if (!icon) return;

        dragIcon = icon;
        moved = false;
        pressX = e.clientX;
        pressY = e.clientY;

        const oRect = overlay.getBoundingClientRect();
        const iRect = icon.getBoundingClientRect();
        offsetX = e.clientX - iRect.left;
        offsetY = e.clientY - iRect.top;
        // store overlay origin for movement math
        dragIcon._oLeft = oRect.left;
        dragIcon._oTop = oRect.top;

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }

    function onMouseMove(e) {
        if (!dragIcon) return;
        if (!moved) {
            if (Math.abs(e.clientX - pressX) < DRAG_THRESHOLD &&
                Math.abs(e.clientY - pressY) < DRAG_THRESHOLD) {
                return;
            }
            moved = true;
            dragIcon.classList.add('dragging');
        }
        e.preventDefault();
        const x = e.clientX - dragIcon._oLeft - offsetX;
        const y = e.clientY - dragIcon._oTop - offsetY;
        dragIcon.style.left = x + 'px';
        dragIcon.style.top = y + 'px';
    }

    function onMouseUp() {
        document.removeEventListener('mousemove', onMouseMove);
        document.removeEventListener('mouseup', onMouseUp);
        if (!dragIcon) return;

        if (moved) {
            dragIcon.classList.remove('dragging');
            const x = parseInt(dragIcon.style.left, 10) || 0;
            const y = parseInt(dragIcon.style.top, 10) || 0;
            const cell = pixelToCell(x, y);
            placeIcon(dragIcon, cell.col, cell.row);
            savePositions(positions);
        }
        dragIcon = null;
    }

    overlay.addEventListener('mousedown', onMouseDown);

    // Re-flow icons that fall outside the viewport after a resize
    let resizeTimer = null;
    window.addEventListener('resize', function () {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(function () {
            const m = gridMetrics();
            icons.forEach(function (icon) {
                const id = icon.dataset.iconId;
                const p = positions[id];
                if (!p) return;
                if (p.col >= m.cols || p.row >= m.rows) {
                    delete occupied[p.col + ',' + p.row];
                    const c = clampCell(p.col, p.row);
                    placeIcon(icon, c.col, c.row);
                }
            });
            savePositions(positions);
        }, 150);
    });

    // Public API so other modules (e.g. website shortcuts) can add/remove
    // desktop icons at runtime and have them participate in the grid layout,
    // drag-and-drop and position persistence.
    window.DesktopIcons = {
        register: function (icon) {
            if (!icon.dataset.iconId) {
                const label = icon.querySelector('p');
                const key = label ? label.textContent.trim() : 'icon-' + icons.length;
                icon.dataset.iconId = key || 'icon-' + icons.length;
            }
            if (icons.indexOf(icon) === -1) icons.push(icon);
            // Restore a previously dragged position, otherwise snap to the
            // first free cell nearest the top-left corner.
            const saved = positions[icon.dataset.iconId];
            if (saved) placeIcon(icon, saved.col, saved.row);
            else placeIcon(icon, 0, 0);
            savePositions(positions);
            return icon;
        },
        remove: function (icon) {
            const id = icon.dataset.iconId;
            const p = positions[id];
            if (p && occupied[p.col + ',' + p.row] === id) {
                delete occupied[p.col + ',' + p.row];
            }
            delete positions[id];
            const idx = icons.indexOf(icon);
            if (idx !== -1) icons.splice(idx, 1);
            savePositions(positions);
        },
    };
})();