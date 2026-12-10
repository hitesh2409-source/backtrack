# BackTrack: Campus Lost & Found

Files: index.html (page), style.css (styles), script.js (app logic, login, alerts, Supabase), schema.sql (database).

## Run
Keep the three web files in the same folder and open index.html (use Live Server so the login code works reliably).

## Database
Run schema.sql once in Supabase > SQL Editor. It is safe to run again on the project you already have: it adds the new tables and columns and tightens the access rules without deleting data.
The project URL and publishable key are in script.js, line 43. Never put the sb_secret_ key in front-end code.

## Login (optional)
Logging in is optional. Without it, anyone can browse, report and claim items. Signing in (email or phone + 6-digit code) adds alerts about newly lost items and links reports to the person's account.
Login data is stored in Supabase: auth.users (managed by Supabase: email/phone and session) and profiles (schema.sql: name, email, phone, last login, created automatically on first sign-in).

Dashboard setup, in order:
1. SQL Editor: run schema.sql.
2. Authentication > Sign In / Providers: Email is on by default.
3. Authentication > Emails > Templates: in "Magic link" and in "Confirm sign up", put {{ .Token }} in the email body so the email contains the 6-digit code.
4. Authentication > URL Configuration: set Site URL to your hosted address; add your Live Server address (http://127.0.0.1:5500) to Redirect URLs.
5. Authentication > Emails > SMTP Settings: turn on custom SMTP (Resend, Brevo) before the demo, because the built-in sender allows very few emails per hour.
6. Phone login (optional): Authentication > Sign In / Providers > Phone, then connect an SMS provider such as Twilio. Until then the Phone tab shows a message and Email works.

Prototype limits: reports are readable by guests, so contact details are visible to anyone who opens the site. A report posted by a logged-in person can only be edited or deleted by that person; reports posted as a guest stay editable by anyone.

## Alerts
When a LOST report is posted, a database trigger writes one row per registered person into notifications (everyone except the reporter). The page receives it live through Supabase Realtime: the bell shows a count, a toast appears, and, if the person allowed it, a device pop-up shows while the tab is in the background. Alerts missed while offline are waiting in the bell at next login.
Closed-app push (phone lock screen, email, SMS) is the next step for the app version: Firebase Cloud Messaging or a Supabase Edge Function.

## Match score (out of 100)
Text 40 + Photo 30 + Place 20 + Date 10. Missing signals are left out and the rest rescaled.
