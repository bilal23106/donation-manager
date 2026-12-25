# Donation Manager: Allama Abul Hasan Ali Nadwi Educational and Welfare Foundation

A standalone web app (works as an installable phone app) for an NGO with many centres.

* Representatives log in, enter a donation in about 20 seconds and get a numbered receipt.
* The donor gets a thank-you on WhatsApp (automatic with the WhatsApp API, or one tap without it).
* Admin sees totals per representative, centre, type (Zakat / Sadaqah / Nafl ...) and payment mode, cash handovers, and exports everything to Excel.
* Works in English and Urdu. Works offline: entries made without internet upload by themselves later.

Everything lives in one small Node.js server with a SQLite database file. No Claude account is needed to run it.

---------------------------------------------------------------------

### Delivery ticks and test message (optional, recommended)

1. In Meta, WhatsApp > Configuration, set **Callback URL** to `https://YOUR-APP/webhook/whatsapp` and **Verify token** to any long random text. Put the same text in `WHATSAPP_VERIFY_TOKEN`.
2. Put your Meta app secret (App settings > Basic) in `WHATSAPP_APP_SECRET`. The app rejects any webhook call that is not signed with it.
3. Subscribe to the **messages** field. Each donation then moves from Sent to Delivered to Read in the app.
4. In the app, open **More > Settings > WhatsApp** and use **Send a test message** to check the connection with your own number.

## 1. Try it on your computer (5 minutes)

    npm install
    npm start
    # open http://localhost:3000   -> the first screen creates the admin account

Run the automatic checks any time with `npm test`.

## 2. Put it on the internet

You need a server that keeps a disk between restarts, because the donations are in one database file.
HTTPS is required (phones refuse to install the app and WhatsApp links need it).

### Option A: a small VPS with Docker (most control, lowest cost)
1. Rent any small Linux server (1 GB RAM is plenty) and point a domain name at it, e.g. donations.yourngo.org.
2. Install Docker, copy this folder to the server, then:

       cp .env.example .env      # edit: APP_SECRET, BASE_URL
       docker compose up -d --build

3. Add HTTPS with Caddy (one file, automatic certificates). Create `/etc/caddy/Caddyfile`:

       donations.yourngo.org {
           reverse_proxy localhost:3000
       }

### Option B: Render.com (no server to manage)
Push this folder to a private GitHub repository, create a new "Blueprint" on Render from it (`render.yaml` is included).
The persistent disk needs a paid plan. Set `BASE_URL` to the address Render gives you.

### First login
Open the address, create the admin account (password 8+ characters), then Team > add each representative with their **email address**.
The app creates a unique password and emails it to them. They sign in with their email and must choose their own password the first time.
Admin can send a new password from Team (the key button); the old one stops working at once.

To send these emails, set the `SMTP_*` settings in `.env` (see `.env.example`). Without them the app shows the one-time password on screen once, and the admin hands it over in person.
Tell each representative to open the address in Chrome (Android) or Safari (iPhone) and choose "Add to Home Screen".

## 3. Automatic WhatsApp thank-you (optional)

Without this, the app opens WhatsApp with the message ready and the representative taps Send. That already works.
For fully automatic messages you need Meta's WhatsApp Cloud API:

1. Create a Meta Business account and verify your organisation (business.facebook.com).
2. In developers.facebook.com create an app, add "WhatsApp", and register a phone number that is **not** already used in the WhatsApp app.
3. Create a permanent access token (System User) and note the Phone Number ID.
4. In WhatsApp Manager create a message template named `donation_thanks`, category **Utility**, language English:

       JazakAllah Khair, {{1}}. We have received your {{3}} of {{2}} via {{4}}. Receipt No. {{5}}. View your receipt: {{6}}. We hope you will keep supporting our educational work.

   Variables: 1 = donor name, 2 = amount (e.g. ₹5,000), 3 = type (Zakat), 4 = payment mode (Cash / UPI / Bank transfer / Cheque), 5 = receipt number, 6 = receipt link.
   Sample values for approval: Imran, ₹5,000, Zakat, UPI, AL02-0001, https://donations.yourngo.org/r/1/abc
5. After Meta approves it, set in `.env` and restart: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID`, `WHATSAPP_TEMPLATE=donation_thanks`.
   For an Urdu template use its language code in `WHATSAPP_LANG` (for example `ur`).
6. Optional message to all donors: create a second template (category Marketing) with the text
   `Assalamu alaikum {{1}}. {{2}}` and set `WHATSAPP_BROADCAST_TEMPLATE`. The Message screen then shows an "automatic" button.

Meta charges per conversation and decides template approval; check their current pricing and rules.
Messages are only sent to donors whose "happy to receive WhatsApp updates" box was ticked.
A message the API accepts shows as "sent"; delivery receipts are not tracked in this version.

## 4. Backups (important)

All data is in the file `data/donations.db` (or wherever `DB_PATH` points).

    npm run backup              # writes a safe copy into a backups folder next to the database (keeps the newest 30)
    # daily at 2 am:  0 2 * * *  cd /path/to/app && npm run backup

Copy the backups off the server regularly (another cloud drive or your own computer). Test a restore once.

## 5. Security notes

* Passwords are hashed (bcrypt); login attempts are rate-limited; sessions are HTTP-only cookies; a disabled user is signed out at once; signing out ends that session on the server.
* Representatives see only their own entries. Only the admin can cancel entries, see all donors, export, or change settings.
* Entries are never deleted, only cancelled with a reason. The `audit` table records logins, cancellations, handovers and settings changes (admin API: `/api/audit`).
* Receipt links in WhatsApp contain a secret signature, so only the donor who gets the link can open that receipt.
* Keep `APP_SECRET` private. Use HTTPS only. Give each person their own login.

## 6. Rules to check for your NGO (not legal advice)

Ask your CA / lawyer about: 80G receipt format and PAN rules, annual reporting, FCRA if you take foreign money, and India's data protection law (DPDP) for storing donor phone numbers. Edit the registration line and address in Settings so they print on every receipt.

## 7. What is not in this version

Online payments (by design: the app only records how the donor paid, it never handles money), WhatsApp delivery tracking, SMS, multi-language receipts, and per-centre admins. These can be added later.

## Files

    server.js            API server (login, donations, stats, exports, receipts, WhatsApp)
    lib/db.js            database tables
    lib/whatsapp.js      WhatsApp Cloud API
    public/              the phone/web app (app.js, style.css, service worker, icons)
    lib/mailer.js        emails representatives their password (SMTP)
    test/smoke.js        automatic API checks (also: whatsapp, consent, queue, team)
    scripts/backup.js    database backup
