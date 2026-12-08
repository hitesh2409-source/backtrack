# BackTrack: Campus Lost & Found

Files: index.html (page), style.css (styles), script.js (app logic + Supabase), schema.sql (database).

## Run
Keep the three web files in the same folder and open index.html.

## Database
Run schema.sql once in Supabase > SQL Editor (it includes the required grants).
The project URL and publishable key are in script.js, line 17. Never put the sb_secret_ key in front-end code.

## Match score (out of 100)
Text 40 + Photo 30 + Place 20 + Date 10. Missing signals are left out and the rest rescaled.
