/**
 * Build script for overlay assets.
 * Minifies overlay.js and overlay.css into overlay-dist/.
 */
const fs = require("node:fs");
const path = require("node:path");

const srcDir = path.join(__dirname, "..", "src", "overlay");
const distDir = path.join(__dirname, "..", "overlay-dist");

// Ensure output directory exists
if (!fs.existsSync(distDir)) {
  fs.mkdirSync(distDir, { recursive: true });
}

// Simple minification for CSS
function minifyCss(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, "") // Remove comments
    .replace(/\s+/g, " ") // Collapse whitespace
    .replace(/\s*([{}:;,])\s*/g, "$1") // Remove space around punctuation
    .replace(/;}/g, "}") // Remove last semicolon
    .trim();
}

// Simple minification for JS (basic — just removes comments and collapses whitespace)
function minifyJs(js) {
  return js
    .replace(/\/\/.*$/gm, "") // Remove single-line comments
    .replace(/\/\*[\s\S]*?\*\//g, "") // Remove multi-line comments
    .replace(/\n\s*\n/g, "\n") // Remove blank lines
    .trim();
}

// Process CSS
const cssPath = path.join(srcDir, "overlay.css");
if (fs.existsSync(cssPath)) {
  const css = fs.readFileSync(cssPath, "utf-8");
  const minified = minifyCss(css);
  fs.writeFileSync(path.join(distDir, "overlay.min.css"), minified);
  fs.writeFileSync(path.join(distDir, "overlay.css"), css);
  console.log(
    `[aiv] overlay.css: ${css.length} -> ${minified.length} bytes (${Math.round((minified.length / css.length) * 100)}%)`
  );
} else {
  console.warn("[aiv] overlay.css not found, skipping");
}

// Process JS
const jsPath = path.join(srcDir, "overlay.js");
if (fs.existsSync(jsPath)) {
  const js = fs.readFileSync(jsPath, "utf-8");
  const minified = minifyJs(js);
  fs.writeFileSync(path.join(distDir, "overlay.min.js"), minified);
  fs.writeFileSync(path.join(distDir, "overlay.js"), js);
  console.log(
    `[aiv] overlay.js: ${js.length} -> ${minified.length} bytes (${Math.round((minified.length / js.length) * 100)}%)`
  );
} else {
  console.warn("[aiv] overlay.js not found, skipping");
}

console.log("[aiv] Overlay build complete");
