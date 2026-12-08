# BackTrack: Campus Lost & Found

## Run it (no setup)
Double-click `index.html`. Reports are saved in your browser only.

## Connect Supabase (shared database)
1. Create a project at supabase.com.
2. SQL Editor: paste and run `schema.sql`.
3. Settings > API: copy the Project URL and the anon public key.
4. Open `index.html`, find this line near the top of the script, and fill it in:
   const SUPABASE_URL='',SUPABASE_KEY='';
5. Reload. Reports, photos and claims now go to your database.

## Match score (out of 100)
Text 40 + Photo 30 + Place 20 + Date 10. Missing signals (for example no photo) are left out and the rest rescaled.

## Before real use
Add Supabase Auth, tighten the row-level security policies in schema.sql, and hide contact details until a claim is approved.
