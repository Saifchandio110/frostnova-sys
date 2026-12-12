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

## CMS upgrade (Music & albums, media library, activity log)
1. SQL Editor: paste `docs/supabase-cms-upgrade.sql` and Run (once; safe to repeat). Until you do, the new tabs show a short "database upgrade needed" note and everything else keeps working.
2. Tabs: Artworks, Videos, Members, Links, **Music & albums** (albums, then the Tracks button for each album), Profile text, Featured track, **Media library**, **Activity log**, **Backup**.
3. Every item has a Published box: untick it to keep a draft. Drafts are hidden from visitors. To see drafts on the real site, sign in here, then press **Preview drafts** (same browser).
4. Albums: if at least one published album exists, the site shows the CMS albums (the featured one, else the first, feeds the Audio Archive player). With no albums, the built-in Photonic Cascade stays.
5. Featured track: pick any library track that has audio (preview it first), or upload an MP3. It is only published when you press Save.
6. Backup: downloads all content as one JSON file. Files stay in storage; the Media library lists them and can delete unused ones.

## Account settings (change login email and password)
1. SQL Editor: run `docs/supabase-account-settings.sql` once (safe to repeat). This lets the admin change their email without losing access.
2. Sign out and in again so the admin account gets linked.
3. Account settings tab: shows the login email, changes the email (confirmation link by email, current password required) and the password (current password required, other devices are signed out).
4. Supabase -> Authentication -> URL Configuration: put the website address in Site URL and add `https://YOUR-SITE/admin/` under Redirect URLs, so the email link returns to the admin.

## User manager (add / remove admin users, change email and password)
There is no "Forgot password" option and no email or code is ever needed. Admin users are managed in the admin, under **Account settings**.
- **Admin users:** lists everyone who can sign in. **Add admin user** creates the login in Supabase straight away (Authentication, Users). **Remove** deletes it. **Set password** gives someone a new password (this replaces "forgot password": ask another admin).
- **Change login email / password:** immediate. Email change asks for the current password.
- The list, add, remove and email change use one small Supabase Edge Function that holds the admin key on Supabase's side. Set it up once:
  1. Supabase -> **Edge Functions** -> **Deploy a new function** -> **Via Editor**.
  2. Name it exactly `admin-users`. Replace the code with the contents of `supabase/functions/admin-users/index.ts` from this project. Leave "Verify JWT" on. Deploy.
  3. Open Admin -> Account settings. The Admin users list should show you.
- If you are the only admin and you forget your password, use Supabase -> Authentication -> Users -> your user -> reset/change password.
- Every admin can add, remove and reset other admins, so only add people you trust. You cannot remove yourself or the last admin.
