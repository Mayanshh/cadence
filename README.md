# Cadence

Music discovery, a full-screen player, lyric cards, collections, and Fusion (listen together).

## Run
    npm install
    npm run dev      # http://localhost:3000
Without keys it runs in guest/demo mode (data stays on the device, Fusion is off).

## Deploy to Vercel
1. Import the repository in Vercel. If the repository contains this app inside a `cadence` folder, set **Root Directory** to `cadence`; otherwise leave the root as `.`.
2. Vercel detects Next.js and uses `npm run build` automatically. Keep the default install and output settings.
3. In the Vercel project’s **Settings > Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` using the values from your Supabase project. Add them for Production (and Preview/Development if needed), then redeploy.
4. Run `supabase/schema.sql` in the Supabase SQL Editor and set the Supabase Auth site URL to your deployed domain. Add any preview or custom domains you use to the allowed redirect URLs.

The app also deploys without Supabase variables in guest/demo mode, but authentication and Fusion require them. Never put a Supabase `service_role` key in a `NEXT_PUBLIC_` variable or commit it to the repository.

## Supabase setup (5 minutes, free plan)
1. Create a project at supabase.com. Project Settings > API: copy the Project URL and anon public key into `.env.local`
   (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`). Restart `npm run dev`.
2. **Run the database script.** SQL Editor > New query > paste `supabase/schema.sql` > Run. (The Fusion tab also has a "Copy setup SQL" button.)
   If you see 404 errors for `profiles` or `fusion_requests`, this step hasn't been done.
3. Authentication > Providers > Email: turn off **Confirm email** (otherwise sign-ups send an email and the free plan limits those, which gives the 429 error).
4. Realtime: leave public access on (the default). Fusion uses broadcast and presence only.

## Test Fusion
Open the app in two browsers (or one normal + one private window) and sign up two accounts.
1. Account A: Fusion > Find people > search B’s username > Connect.
2. Account B: Fusion > Requests > Accept. (B sees an alert when A sends it, if B is online.)
3. Account A: tap **Listen together**. B gets an invite banner on any tab; tap Join.
4. Play a song on either side. Play, pause, seek and skip are mirrored. The crown marks the host.
Browsers need one tap on the page before they allow audio, so tap anywhere after joining if sound doesn’t start.

## Free data sources (no keys)
- Songs, artwork, 30s previews: iTunes Search API via `/api/search`. Lyrics: LRCLIB via `/api/lyrics`. Artwork for PNG export: `/api/img`.
- Full-length tracks: add an Audius adapter in `src/services/itunes.ts` returning the same `Track` shape.

## Lock screen / Control Center
Needs HTTPS (or localhost) and one tap to start audio. Deploy free on Vercel and open it on your phone.

## Troubleshooting
- **429 on sign up:** turn off Confirm email (step 3), wait a few minutes, or log in with an existing account.
- **400 on log in:** wrong password, or that email has no account yet.
- **404 on /rest/v1/...:** run the SQL script (step 2).
- **Clipboard errors:** fixed; copying now falls back automatically.
