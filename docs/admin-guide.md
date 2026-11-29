# Admin panel (Supabase)

The site reads artworks, videos, links, members, profile text and the featured track from Supabase.
Admins edit them at `/admin/` (no code). If Supabase is not configured or unreachable, the site shows the built-in content in `js/content.js`.

## One-time setup (developer)
1. Create a free project at supabase.com (save the database password somewhere safe; it is NOT the admin password).
2. SQL Editor: paste `docs/supabase-setup.sql`, replace the email placeholders, Run.
3. Authentication -> Users -> Add user -> Create new user, tick auto confirm. Do this for every admin email. Type the password in the dashboard only; never put any password in the code or the repo.
4. Authentication -> Sign In / Providers -> Email: turn OFF "Allow new users to sign up".
5. Project Settings -> API: copy the Project URL and the anon (legacy) or publishable key into `js/config.js`. Never use the service_role / secret key.
6. Upload to GitHub (Vercel redeploys). Open `https://<your-site>/admin/` and sign in.

## Using it
- Artworks: image, title, credit, description. Photos are shrunk automatically. Arrows reorder, Hide/Show unpublishes.
- Videos: paste a YouTube link (other links become a button).
- Members: the seven characters (name, role, optional image).
- Links: Instagram, Spotify, etc. (shown in Network Nodes).
- Profile text: biography and philosophy.
- Featured track: upload an MP3 for the PLAY TRANSMISSION button.
Reload the website to see changes.

## Add another admin later
Create the user in Authentication, then in SQL Editor: `insert into public.admins (email) values ('name@example.com');`
