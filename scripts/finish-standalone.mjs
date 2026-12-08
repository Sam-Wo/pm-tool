// Post-step for `npm run standalone`.
//
// vite-plugin-singlefile inlines JS and CSS, but nothing checks the result, and a
// standalone file that silently depends on the network is worse than a build failure:
// the recipient opens it offline and sees a blank page with no clue why. So this
// verifies the output is genuinely self-contained, then gives it its shipping name.
//
// Exits non-zero on any external reference, which fails the npm script.
import { readFileSync, writeFileSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";

const OUT_DIR = "standalone";
const BUILT = join(OUT_DIR, "index.html");
const SHIPPED = join(OUT_DIR, "ADX-101-PM-Tool.html");

if (!existsSync(BUILT)) {
  console.error(`finish-standalone: ${BUILT} not found - did the vite build run?`);
  process.exit(1);
}

const html = readFileSync(BUILT, "utf8");

// Anything that would make the file reach the network at open time. Data URIs are fine;
// they are inlined content, not a fetch.
const externalRef =
  /(?:src|href)\s*=\s*["'](?!data:)(?:https?:)?\/\/[^"']+["']|(?:src|href)\s*=\s*["'](?!data:|#)[^"':]+\.(?:js|css|woff2?|ttf|png|jpg|jpeg|svg|gif)["']/gi;

const found = [...html.matchAll(externalRef)].map((m) => m[0]);

if (found.length) {
  console.error("finish-standalone: build is NOT self-contained. External references:");
  for (const ref of [...new Set(found)]) console.error("  " + ref);
  console.error("\nRefusing to ship. Fix the build before handing this to anyone.");
  process.exit(1);
}

writeFileSync(SHIPPED, html);
rmSync(BUILT);

const mb = (Buffer.byteLength(html, "utf8") / 1024 / 1024).toFixed(2);
console.log(`finish-standalone: ${SHIPPED} (${mb} MB, self-contained)`);
