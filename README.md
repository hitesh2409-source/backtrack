# BackTrack: Campus Lost & Found

Files: index.html (page), style.css (styles), script.js (app logic, login, alerts, Supabase), schema.sql (database).

## Menu
The site is menu-driven. The top menu has Home, Browse, Campus map and My reports, plus "+ Report an item", Alerts (bell), Account and Sign in. Each item opens its own screen:
- Home: welcome text, quick Lost/Found buttons, counts, and shortcut tiles.
- Browse: search, lost/found filter, category chips and all reports.
- Campus map: tap a block to list the reports from that place (with a shortcut to Browse).
- My reports: everything you posted. Guest reports are remembered on this device only.
On phones the menu folds into a "Menu" button. The address bar follows the screen (#browse, #map, #mine), so the Back button works.

## 3D (real WebGL, free)
Files: scene3d.js (the 3D scenes) plus three.js, which index.html loads from a free CDN (cdn.jsdelivr.net, three.js version r149, pinned). It needs an internet connection the first time; nothing is installed and nothing is paid for.
- Home: a 3D lost-and-found tag (turns from LOST to FOUND, leans towards the mouse) with a key, magnifier, phone and ID card orbiting it.
- Campus map: a 3D campus built from the same landmark data as the old flat map. Buildings rise when the screen opens; drag to rotate (a sideways swipe on phones), use + / - / rotate / Reset buttons, click a building to select it (it lifts and turns yellow). Red and green pins show open lost / found reports and drop in when they are added.
- The "Choose a place" list under the map does the same as clicking a building, which also works with keyboard and screen readers.
- Everywhere else: screens turn in like pages, cards fold in and tilt towards the mouse, the report pop-up swings up, buttons press down like keys.
- If WebGL or the CDN is not available, the page falls back to the CSS tag and the flat SVG map by itself. If a device has "reduce motion" switched on, animation is turned off and the scenes show a still frame.
- The small map inside report details and the form stays flat on purpose, so choosing a place is quick.
To change the look, edit the colours and heights in scene3d.js (heightOf, applyTheme) or the CSS variables in style.css.

## Run
Keep the web files (index.html, style.css, script.js, scene3d.js) in the same folder and open index.html (use Live Server so the login code works reliably).

## Database
Run schema.sql once in Supabase > SQL Editor. It is safe to run again on the project you already have: it adds the new tables, moves existing contact details into the private table and then removes the old public contact columns, and tightens the access rules.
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

## Privacy
- Name and contact details are not stored in the public reports table. They sit in a private table (report_contacts) that the website cannot read directly. Nobody sees them in the page data, the network tab or the database API.
- A contact is released only by the reveal_contact() database function: the person must be signed in, the report must be open, they get at most 10 requests per hour, and every request is logged in claims (who, which report, what they answered).
- Guests can still browse and post reports, but must sign in to see anyone's contact. The contact a guest enters while posting stays private too.
- Profiles (email, phone) and alerts can only be read by their own owner.
- The website can no longer insert reports or claims directly, and can only change a report's status, so ownership of a report cannot be taken over from the browser.

Remaining limits: the owner's account ID is visible on each report (a random ID, not an email or phone). Reports posted as a guest can still be marked reunited or deleted by anyone. Photos are public, so do not photograph ID cards or documents. The verification answer is shown to the finder in the claim log only; it is not checked automatically.

## Alerts
When a LOST report is posted, a database trigger writes one row per registered person into notifications (everyone except the reporter). The page receives it live through Supabase Realtime: the bell shows a count, a toast appears, and, if the person allowed it, a device pop-up shows while the tab is in the background. Alerts missed while offline are waiting in the bell at next login.
Closed-app push (phone lock screen, email, SMS) is the next step for the app version: Firebase Cloud Messaging or a Supabase Edge Function.

## Match score (out of 100)
Text 40 + Photo 30 + Place 20 + Date 10. Missing signals are left out and the rest rescaled.
