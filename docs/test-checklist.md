# Test checklist (Phase 7)

Tip: add `?debug=1` to the site address (e.g. `.../frostnova-sys/?debug=1`) to see FPS, screen size and any JavaScript errors in a box at the bottom of the page. Screenshot it if something breaks.

## Every device
- [ ] Boot screen disappears, mech is visible and moves with mouse/touch
- [ ] Nav 00-06 each opens its section; keys 0-6 work on desktop
- [ ] Holo tags AUDIO / VISUAL / VIDEO open their sections when clicked or tapped
- [ ] Audio Archive: Bandcamp player loads, each track link opens the right Bandcamp page
- [ ] Release Bay: cover and album info visible, Listen button opens Bandcamp
- [ ] Visual Archive: tiles open the viewer; arrows, Esc and (phone) swipe work
- [ ] Video Feed, System Profile (incl. the seven member slots), Network Nodes: no broken links
- [ ] SOUND toggle: hum + clicks when ON, silence when OFF
- [ ] Override codes: SARA, FROSTNOVA, SUNRISE, HORIZON, FROST; Konami code on desktop
- [ ] Open a wrong address (e.g. /nothing) -> "Signal lost" page with a working link home

## Phone only
- [ ] Mech and 3 tags fully visible on the home screen (portrait and landscape)
- [ ] Sections slide up as a bottom sheet; mech stays visible above it
- [ ] Bottom nav strip scrolls sideways; header fits (logo + SOUND button)
- [ ] Stays smooth (use ?debug=1: aim for 30+ FPS)

## Transmission button (centre of the home screen)
- [ ] Music never starts by itself
- [ ] No audio file yet: click opens the Bandcamp player dock, click again closes it and stops the music
- [ ] With featured.src set: click plays, label becomes PAUSE TRANSMISSION, click again pauses
- [ ] While live: button turns amber, rings spin faster, spectrum speeds up, log shows a line
- [ ] Music keeps playing when you switch sections

## Themes
- [ ] Chin plate on the mech glows; clicking/tapping it cycles 5 themes (Cryo, Amber, Ice, Violet, Crimson)
- [ ] Whole UI recolours (nav, buttons, panels, mech, rings, particles, grid); `T` key and header THEME button also work
- [ ] Chosen theme is still active after reloading the page

## Resolution
- [ ] Edges of the mech and ring lines look smooth on phone and PC (no stair-steps, no blur)
- [ ] AUDIO / VISUAL / VIDEO tag labels are crisp
- [ ] Footer shows only the keys hint (no HD button)
- [ ] On a weak phone: stays smooth, resolution only steps down if needed

## Admin panel
- [ ] /admin/ sign-in works; wrong password shows an error; a non-admin account is refused
- [ ] Add an artwork: appears in Visual Archive after reload (and opens in the viewer)
- [ ] Add a YouTube video: appears in Video Feed as an embed
- [ ] Add a member, a link, bio text: appear in System Profile / Network Nodes
- [ ] Upload the featured MP3: PLAY TRANSMISSION plays and pauses it
- [ ] Hide/Show, reorder and Delete work

## CMS upgrade
- [ ] Run docs/supabase-cms-upgrade.sql; reload /admin/: Music & albums, Media library and Activity log open without the upgrade note
- [ ] Add an album with cover and two tracks (one uploaded MP3, one external link); reload the site: Release Bay and Audio Archive show it, upload track plays, Next/Prev work
- [ ] Untick Published on a track/album: hidden on the site, visible after Preview drafts
- [ ] Featured track: pick a library track, preview, Save; PLAY TRANSMISSION plays it
- [ ] Video with a YouTube link shows a thumbnail in the admin list; custom thumbnail upload works
- [ ] Media library: unused file can be deleted, used file cannot
- [ ] Backup downloads a JSON file; Activity log lists recent actions
- [ ] Edit a form, press another tab: warned about unsaved changes

## Security upgrade
- [ ] Owner row shows "(owner)"; signed in as an ordinary admin it has no Remove / Set password buttons
- [ ] Ordinary admin cannot remove the owner or change the owner's email/password (server refuses)
- [ ] Storage listing request as a visitor returns nothing; public image/audio links still load
- [ ] Site and admin work with no red errors in the browser console (CSP)
- [ ] Upload a transparent PNG: it keeps its transparency; a normal photo still works
