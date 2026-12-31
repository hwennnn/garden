# Garden

A public Quartz site. Node 22 and npm are required.

Run `npm ci --ignore-scripts --no-audit`, `npm run typecheck`, `npm test`, `npm run build` and `node verify.mjs`. The build fetches public font resources for social cards. Serve public/ with the supplied nginx configuration. The container build uses pinned Node and nginx images.

Only reviewed public Markdown belongs in content/. Keep research, source drops, drafts, credentials and editorial history in a separate private workspace. No draft field or comment is a privacy boundary. Every Git ref and every submitted change here is public. Never stage raw material, even temporarily. The release manifest pins reviewed build inputs. For each reviewed change compare the files and rendered diff, then update only those individual SHA-256 entries in release.json. Check `node publish.mjs --check` before staging. Have a second reviewer check the exact staged list, including any manifest, dependency, CI or runtime changes. Do not automate blanket approval.

compat/ preserves previously published paths outside the current article index. Its static pages are excluded from search and feeds. Retain the existing public asset paths and review collisions before replacing a route.

Quartz is MIT licensed. See LICENSE.txt for the original attribution. The site content, third-party illustrations and linked materials retain their respective rights and credits.

The manifest covers every regular file except release.json itself. Review its own digest and the Git tree ID independently. Check a clean export before any Git or Docker operation. Keep dependencies, generated output, caches and private originals out of that export. A changed manifest is a new release requiring review.

The archive diagrams are original illustrations with text equivalents. The pub/sub article uses a new example and links to AWS documentation. Quartz 4.5.2 retains its MIT notice and footer credit. Browser emoji use system fonts. The embedded upstream emoji artwork is excluded.
