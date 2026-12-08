// Desktop rubber-band selection
(function () {
    const overlay = document.getElementById('Overlay');

    // Create the selection rectangle element
    const selRect = document.createElement('div');
    selRect.id = 'selection-rect';
    selRect.style.cssText = [
        'position:fixed',
        'display:none',
        'border:1px dashed #000080',
        'background:rgba(0,0,128,0.1)',
        'pointer-events:none',
        'z-index:9990',
    ].join(';');
    document.body.appendChild(selRect);

    let isDragging = false;
    let startX = 0, startY = 0;

    overlay.addEventListener('mousedown', function (e) {
        // Only start rubber-band when clicking directly on the overlay background
        if (e.target !== overlay) return;

        isDragging = true;
        startX = e.clientX;
        startY = e.clientY;

        selRect.style.left = startX + 'px';
        selRect.style.top = startY + 'px';
        selRect.style.width = '0px';
        selRect.style.height = '0px';
        selRect.style.display = 'block';

        // Clear any previous desktop icon selection
        document.querySelectorAll('.desktop_button').forEach(function (btn) {
            btn.classList.remove('desktop-selected');
        });

        e.preventDefault();
    });

    document.addEventListener('mousemove', function (e) {
        if (!isDragging) return;

        var x = Math.min(e.clientX, startX);
        var y = Math.min(e.clientY, startY);
        var w = Math.abs(e.clientX - startX);
        var h = Math.abs(e.clientY - startY);

        selRect.style.left = x + 'px';
        selRect.style.top = y + 'px';
        selRect.style.width = w + 'px';
        selRect.style.height = h + 'px';

        // Highlight intersecting desktop buttons in real-time
        updateSelection(x, y, w, h);
    });

    document.addEventListener('mouseup', function () {
        if (!isDragging) return;
        isDragging = false;
        selRect.style.display = 'none';
    });

    function updateSelection(rx, ry, rw, rh) {
        // Minimum drag distance to register a selection
        if (rw < 4 && rh < 4) return;

        document.querySelectorAll('.desktop_button').forEach(function (btn) {
            var r = btn.getBoundingClientRect();
            var intersects = !(r.right < rx || r.left > rx + rw ||
                r.bottom < ry || r.top > ry + rh);
            btn.classList.toggle('desktop-selected', intersects);
        });
    }
})();
