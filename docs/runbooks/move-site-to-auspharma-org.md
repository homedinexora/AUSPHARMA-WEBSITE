# Runbook: run the website on auspharma.org

Use this if access to **auspharma.in** is lost (domain or DNS taken away, or the registrar account is
no longer ours). **auspharma.org is owned by AUSPHARMA** (bought at Hostinger, December 2026), so the
site can always be served from there.

Today auspharma.org only redirects (308) to `www.auspharma.in`. Its DNS is already pointed at Vercel,
so a move is a Vercel setting plus a few code and config changes. No data moves: the database
(Neon), file storage (Vercel Blob) and the admin login (Clerk) do not depend on the domain name.

## What this cannot fix

**Packs already printed carry QR codes to `auspharma.in/{GTIN}`.** Hosting the site on auspharma.org
does not change what is printed. While the owner of auspharma.in controls it, those QR codes follow
that owner, not us. Two things are therefore worth doing *now*, while access still works:

1. Get the auspharma.in registrar login and DNS under an account AUSPHARMA itself controls
   (registrant name, auto-renew on, transfer lock on, a company email as the contact).
2. Decide for future print runs whether the QR should point at a domain AUSPHARMA owns. The URL scheme
   (`/{GTIN}` and `/{GTIN}/{batch}`) must not change, and old URLs must keep working. Only the
   domain would differ. This is a business decision: do not change it without sign-off.

## Where things live

| Thing | Where | Depends on the domain? |
|---|---|---|
| Hosting | Vercel project `auswebsite` (Mumbai region `bom1`) | Domains are attached in Project → Settings → Domains |
| Database | Neon Postgres (`DATABASE_URL`, `DATABASE_URL_UNPOOLED` in Vercel env vars) | No |
| Files (pack images, CoA and insert PDFs) | Vercel Blob | No |
| Admin login | Clerk (production instance) | **Yes**: a Clerk production instance is tied to one domain |
| Staff allow-list | `ADMIN_USERS` env var, e.g. `a@auspharma.in:admin` | Only if the staff sign in with `@auspharma.in` addresses |
| Site URL, canonical, Open Graph | `site.url` in `lib/site.ts` (used by `metadataBase` in `app/layout.tsx` and the privacy page) | **Yes** |
| Support email shown on the site | `site.contactEmail` in `lib/site.ts` (`support@auspharma.in`) | **Yes**: this mailbox is on the old domain |
| DNS for auspharma.org | Hostinger → Domains → auspharma.org → DNS records (`A @ 76.76.21.21`, `CNAME www cname.vercel-dns.com`) | Already set |

## Steps

1. **Make auspharma.org the site, not a redirect (Vercel).**
   Project `auswebsite` → Settings → Domains.
   - Edit `www.auspharma.org`: remove the redirect, so it serves the site (Production).
   - Edit `auspharma.org` (apex): redirect it to `www.auspharma.org` (308).
   - Leave the `.in` entries alone if they still work. If `.in` is gone, remove them.
2. **Change the site URL in code** (`lib/site.ts`): `url: "https://www.auspharma.org"`.
   Update the matching comment/test strings if the support address changes (`lib/contact.test.ts`).
   Run `npm run lint` and `npm run build`, then merge and deploy.
3. **Support email.** Create a mailbox on auspharma.org in Hostinger (Emails), add the MX, SPF and DKIM
   records Hostinger shows into the same DNS zone, then set `site.contactEmail` to it.
   The medical disclaimer and pharmacovigilance contact on the pages must stay reachable.
4. **Admin login (Clerk).** In the Clerk dashboard, create a production instance (or change the domain
   of the existing one) for `www.auspharma.org`. Clerk shows DNS records (CNAMEs for `clerk`,
   `accounts`, `clkmail` and DKIM): add them in Hostinger. Replace the Clerk keys in Vercel env vars
   (the publishable and secret key pair Clerk shows for the new instance) and redeploy. Check each address in
   `ADMIN_USERS` can still sign in; replace any `@auspharma.in` address the staff can no longer receive
   mail on.
5. **Redeploy** the production deployment so the new env vars are picked up.
6. **Verify.** `https://www.auspharma.org` loads; `https://auspharma.org` redirects to it;
   `https://www.auspharma.org/8906219880193` shows Bone Plus 500; `/admin` signs in; page source shows
   `https://www.auspharma.org` in the canonical and Open Graph tags; support link opens the new mailbox.
7. **Search Google.** Add `https://www.auspharma.org` in Search Console. The site has no sitemap yet
   (`TODO(seo)`); add one when it exists. If `.in` still works, keep it redirecting to `.org` permanently.

## If auspharma.in is still ours but you want a safety net

Keep the current setup (`.in` serves the site, `.org` redirects to it). If `.in` is ever lost, only
steps 1 to 7 above are needed. Nothing else has to be rebuilt.
