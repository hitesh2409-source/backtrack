# BackTrack: Campus Lost & Found

Files: index.html (page), style.css (styles), script.js (app logic, login, alerts, Supabase), schema.sql (database).

## Run
Keep the three web files in the same folder and open index.html (use Live Server so the login code works reliably).

## Database
Run schema.sql once in Supabase > SQL Editor. It is safe to run again on the project you already have: it adds the new tables and columns and tightens the access rules without deleting data.
The project URL and publishable key are in script.js, line 43. Never put the sb_secret_ key in front-end code.

## Login (Supabase Auth)
People sign in with an email or a phone number and a 6-digit code. Login data is stored in Supabase:
- auth.users (managed by Supabase): the email/phone and the login session.
- profiles (schema.sql): name, email, phone, last login. A row is created automatically on first sign-in.

Set up once in the Supabase dashboard:
1. Authentication > Sign In / Providers: Email is on. Turn "Confirm email" off or leave it, the code flow works either way.
2. Authentication > Email Templates: in both "Confirm signup" and "Magic Link", put {{ .Token }} in the message body so the email contains the 6-digit code.
3. Authentication > URL Configuration: set Site URL to your hosted address (and add http://127.0.0.1:5500 under Redirect URLs for Live Server).
4. Phone login: Authentication > Sign In / Providers > Phone, then connect an SMS provider (Twilio, MessageBird, Vonage). Until then, the Phone tab shows a message and Email works.
5. Before the demo: Supabase's built-in email sender has a very low hourly limit. Add a custom SMTP service (Resend, Brevo) under Authentication > SMTP Settings.

Not logged in = no access: the reports and claims tables are closed to anonymous visitors. Only the person who posted a report can mark it reunited or delete it.

## Alerts
When a LOST report is posted, a database trigger writes one row per registered person into notifications (everyone except the reporter). The page receives it live through Supabase Realtime: the bell shows a count, a toast appears, and, if the person allowed it, a device pop-up shows while the tab is in the background. Alerts missed while offline are waiting in the bell at next login.
Closed-app push (phone lock screen, email, SMS) is the next step for the app version: Firebase Cloud Messaging or a Supabase Edge Function.

## Match score (out of 100)
Text 40 + Photo 30 + Place 20 + Date 10. Missing signals are left out and the rest rescaled.
