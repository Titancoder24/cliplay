import * as fs from "node:fs";
import * as path from "node:path";

/**
 * Get the overlay JavaScript with CSS inlined.
 * This is the script that gets injected into HTML pages.
 */
export function getOverlayScript(wsPort: number): string {
  const overlayJs = loadOverlayAsset("overlay.js");
  const overlayCss = loadOverlayAsset("overlay.css");

  // Inject the CSS into the JS placeholder
  const jsWithCss = overlayJs.replace("__AIV_CSS_PLACEHOLDER__", escapeCssForJs(overlayCss));

  // Create the full injection script with WebSocket connection
  return `
<script>
${jsWithCss}
(function(){
  var wsPort = ${wsPort};
  var ws;
  var reconnectDelay = 1000;
  var maxDelay = 16000;

  function connect() {
    try {
      ws = new WebSocket('ws://localhost:' + wsPort);
    } catch(e) {
      scheduleReconnect();
      return;
    }

    ws.onopen = function() {
      reconnectDelay = 1000;
      if (window.__aiv_overlay) window.__aiv_overlay.setConnected(true);
    };

    ws.onmessage = function(e) {
      try {
        var msg = JSON.parse(e.data);
        if (window.__aiv_overlay) window.__aiv_overlay.handleMessage(msg);
      } catch(err) {}
    };

    ws.onclose = function() {
      if (window.__aiv_overlay) window.__aiv_overlay.setConnected(false);
      scheduleReconnect();
    };

    ws.onerror = function() {
      ws.close();
    };
  }

  function scheduleReconnect() {
    setTimeout(function() {
      reconnectDelay = Math.min(reconnectDelay * 2, maxDelay);
      connect();
    }, reconnectDelay);
  }

  connect();
})();
</script>`;
}

/**
 * Load an overlay asset from the overlay directory.
 * Tries overlay-dist/ first (pre-built), then src/overlay/ (development).
 */
function loadOverlayAsset(filename: string): string {
  const paths = [
    path.join(__dirname, "..", "..", "overlay-dist", filename),
    path.join(__dirname, "..", "overlay-dist", filename),
    path.join(__dirname, filename),
    path.join(__dirname, "..", "..", "src", "overlay", filename),
  ];

  for (const p of paths) {
    try {
      if (fs.existsSync(p)) {
        return fs.readFileSync(p, "utf-8");
      }
    } catch {
      continue;
    }
  }

  // Return a minimal fallback
  if (filename.endsWith(".css")) {
    return ":host { display: none; }";
  }
  return "// Overlay asset not found";
}

/**
 * Escape CSS content for embedding inside a JavaScript string.
 */
function escapeCssForJs(css: string): string {
  return css
    .replace(/\\/g, "\\\\")
    .replace(/'/g, "\\'")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\r/g, "");
}
