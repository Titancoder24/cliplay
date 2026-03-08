/**
 * Post-publish smoke test.
 * Verifies that the package can be installed and --version works.
 */
const { execSync } = require("node:child_process");

try {
  const version = execSync("node dist/cli.js --version", {
    encoding: "utf-8",
    cwd: __dirname + "/..",
  }).trim();

  if (/^\d+\.\d+\.\d+/.test(version)) {
    console.log(`Smoke test passed: aiv v${version}`);
    process.exit(0);
  } else {
    console.error(`Unexpected version output: ${version}`);
    process.exit(1);
  }
} catch (err) {
  console.error("Smoke test failed:", err.message);
  process.exit(1);
}
