# MONEY TREE Investor Portal

A React + Supabase starter app with:
- Email/password login
- Admin and investor roles
- Admin-only investment and daily-report editing
- Investor-only access to their own reports
- Supabase Row Level Security (RLS)

## Important
This is starter source code, not a live hosted app. You must configure Supabase and deploy it before sharing login links. It does not guarantee returns or verify actual business earnings. Displayed return figures are entered by the admin and are not proof of payment.

## 1. Create a Supabase project
1. Create a free project at https://supabase.com.
2. Open SQL Editor.
3. Run the complete contents of `supabase-setup.sql`.
4. In Authentication > Providers, make sure Email is enabled.
5. For initial testing, you can turn off email confirmation. For real users, configure email delivery and keep verification enabled.

The SQL assigns the admin role to `Vajerriluz@gmail.com`. Create/sign up that exact email after running the SQL. If the user already existed, the SQL backfill should assign the role.

## 2. Configure the app
1. In Supabase Project Settings > API, copy the Project URL and publishable/anon key.
2. Copy `.env.example` to `.env`.
3. Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Never put the Supabase service-role key in this app or share it.

## 3. Run locally
Install Node.js, then in this folder run:

```bash
npm install
npm run dev
```

Open the local URL shown by Vite.

## 4. Create investor accounts
For the first version, the admin creates/invites each investor from Supabase > Authentication > Users > Add user / Invite user. The investor signs in with their email and password. Once they sign in, their profile is created automatically. Then the admin can select their email in "Add investor record".

## 5. Deploy free starter
1. Push this project to a private GitHub repository.
2. Import it into https://vercel.com.
3. Add the two environment variables from `.env` in Vercel Project Settings > Environment Variables.
4. Deploy. Share the resulting Vercel URL with investors.

## App behavior
- Admin email: `Vajerriluz@gmail.com`
- Admin can create investment records and publish/edit daily updates.
- Investor accounts can only read records linked to their own user ID.
- Saving an existing day number edits that day rather than creating a duplicate.

## Before real use
Have the investment arrangement, disclosures, privacy notice, and any required Philippine regulatory compliance reviewed by a qualified lawyer. Do not describe a proposed return as guaranteed unless a lawful, reviewed agreement supports that claim. Protect investor personal data and secure the admin email account with a strong unique password and MFA.
