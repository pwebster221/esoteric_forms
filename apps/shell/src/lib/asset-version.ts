import { statSync } from 'node:fs';
import { resolve } from 'node:path';

// Cache-busting token for the form bundles. Cloudflare rewrites our
// `Cache-Control: max-age=0` on *.js to a 4h edge+browser TTL, so a deploy that
// changes `main.js` under the same URL keeps serving the old bundle to anyone
// who loaded the form recently. Appending the bundle's mtime as ?v= gives every
// deploy a fresh URL. Computed once per process.
function bundleVersion(rel: string): string {
  for (const base of ['dist/client', 'public']) {
    try {
      return String(Math.floor(statSync(resolve(process.cwd(), base, rel)).mtimeMs));
    } catch { /* try next */ }
  }
  return String(Date.now());
}

export const TAROT_READING_V = bundleVersion('forms/tarot-reading/main.js');
