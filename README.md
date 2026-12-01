# FROSTNOVA.SYS V2

Static public site: index.html + css/ + js/. Three.js r128 from cdnjs. No build step.

## Run
Open the file in a browser, or upload to GitHub Pages.

## Edit content
Everything the client supplies lives in `js/content.js`.
- Album: `C.album` (title, url, tracks with `title` and `src` = audio file URL)
- Artwork: `C.gallery` (`t` title, `credit`, `src` image URL), hidden reward: `C.secretArt`
- Videos: `C.videos` (`embed` = embed URL)
- Links: `C.nodes` (add `u` URL to enable a placeholder)
- Secret codes: `C.codes`

## Replace the 3D mech
The mech is built procedurally in `js/scene.js` inside `init3D()` (parts added with `part(...)`). Swap that block for a GLTF loader when client 3D assets exist.

## Easter eggs
Konami code or codes `SARA` (hidden gallery slot), `FROSTNOVA` / `NOVA` (amber theme).

## Needs client assets
Cover art, track titles and audio, artwork and credits, video embeds, biography, social and contact links.

## Extras
- `js/sound.js`: optional UI blips (SOUND toggle in header, off by default).
- Extra secret codes: `SUNRISE` (amber), `HORIZON` (message), `FROST` (ice theme). Edit in `C.codes`.
- If 3D fails, the site still runs in simplified mode.

## Testing
See `docs/test-checklist.md`. Add `?debug=1` to the URL for an on-screen FPS and error box (handy on phones).

## Not yet included
The Supabase admin panel for Sara is built separately and will be added once the public site is finished.

## Themes
Five colour themes (`js/themes.js`): click/tap the glowing chin plate on the mech, press `T`, or use the THEME button in the header. Your choice is remembered. Codes `SUNRISE`/`FROSTNOVA`/`NOVA` set Amber, `FROST` sets Ice.

## Render resolution
Automatic (`js/quality.js`): PC renders sharp (up to 2x, smoothed down), phones use their own pixel density (max 2x, never below 1.5x). It steps down by itself only if the device is too slow. Add `?debug=1` to see FPS and pixel ratio.

## Admin panel
`/admin/` (Supabase) lets admins manage artworks, videos, links, members, profile text and the featured track. Setup: `docs/admin-guide.md`. Connection values: `js/config.js`.

## Brand lettering
The FROSTNOVA.SYS wordmark (header and home title) is a vector trace of the client's reference logo photo (`assets/logo-frostnova.svg`, symbol `#fnlogo` in index.html). It follows theme colours (white + accent `.sys`). If the client has the original vector/PNG logo file, replace the paths for crisper edges.
