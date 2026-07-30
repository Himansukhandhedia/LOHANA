# Raghuvanshi Lohana Samaj, Ankleshwar — Community Management Platform

A member portal for a closed community: household registration with committee
approval, family profiles, event RSVPs and polls, an awards ledger, a community
directory, and admin reporting with CSV export.

React 19 + Vite + Tailwind 4 on the front end, Supabase (Postgres + Auth + Row
Level Security) on the back end, and Capacitor for the Android and iOS builds.

---

## Setup

You need a Supabase project before the app will do anything. It is free and
takes about five minutes.

### 1. Create the Supabase project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard) and sign in.
2. **New project** → pick a name (e.g. `raghuvanshi-lohana-samaj`), a strong database
   password, and the region closest to Ankleshwar (**Mumbai / ap-south-1**).
3. Wait for provisioning to finish (~2 minutes).

### 2. Create the database

1. Open **SQL Editor** → **New query**.
2. Before running it, open [supabase/schema.sql](supabase/schema.sql) and check
   the email in the `super_admin_email()` function at the top. **The first
   account that registers with that email becomes the founding Super Admin and
   skips the approval queue.** Change it if it is not yours.
3. Paste the whole file into the editor and press **Run**.

The script creates every table, the row-level security policies, the trigger
that provisions a profile on sign-up, and the approval / role-change functions.
It is safe to re-run.

Then run the migrations in [supabase/migrations/](supabase/migrations/) in
numerical order, the same way. They are also safe to re-run.

Optionally run [supabase/seed.sql](supabase/seed.sql) afterwards to start with a
few directory entries and a welcome announcement instead of empty screens.

### 3. Configure email confirmation

**Authentication → Providers → Email.** Decide whether new members must click a
link in their inbox before they can sign in:

- **Off** (simpler): members go straight into the approval queue. Fine for a
  community where the committee vets everyone anyway.
- **On** (default): confirms the address is real, but Supabase's built-in mailer
  is rate-limited to a few messages per hour — configure **Project Settings →
  Authentication → SMTP** with a real mail provider before launch.

Either way, no one reaches the app until an admin approves their household.

### 4. Enable realtime (optional)

**Database → Replication → `supabase_realtime`** and add `broadcasts`, `events`,
`rsvps`, `community_directory`, `awards_history`, `registration_requests`.
With this on, an announcement posted by an admin appears on every signed-in
member's device without a reload. The app works fine without it.

### 5. Point the app at the project

```sh
cp .env.example .env
```

Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project
Settings → API**. The anon key is meant to be public — RLS is what protects the
data. Never put the `service_role` key in this file.

### 6. Run it

```sh
npm install
npm run dev          # http://localhost:3000
```

Register with the super admin email from step 2. That account is approved
automatically; every subsequent registration lands in **Admin → Approvals**
for you to approve.

---

## Roles

| Role | Can do |
| --- | --- |
| `super_admin` | Everything, including granting and revoking admin roles |
| `admin` | Approve registrations, manage events, run reports, assign Content Manager / User |
| `content_manager` | Post announcements, edit the community directory |
| `user` | Manage their own household, RSVP to events, view the directory |

Two rules are enforced by the database, not just the UI: the founding super
admin's role can never be changed, and nobody can change their own role.

The floating role switcher lets a privileged user *view as* a lower role to
check what members see. It does not grant anything — the server still checks
the real role on every request.

### Household head vs. household member

Roles above are community-wide. Separately, each household has one **head** —
the person whose registration created it. Only the head may add or remove
people from the family roster, edit household details, or record awards. Any
member of the household may submit that household's RSVP.

### Giving a family member their own login

A member cannot be handed a password by anyone: creating another person's
account requires the `service_role` key, which must never reach a browser. So
it works as an invitation instead:

1. The head opens **Profile → Edit member**, fills in the member's email
   address, and ticks *"Let this member sign in on their own"*.
2. That member goes to the login screen, chooses **Register**, and signs up
   with that exact email and a password of their own choosing.
3. The `handle_new_user` trigger spots the matching roster entry and attaches
   them to the existing household as a **member, not head** — no approval
   queue, because their head already vouched for them by adding them.

Anyone registering with an email that is *not* on a roster creates a new
household and waits for committee approval as normal.

### Photographs

Member photographs go to the private `member-photos` storage bucket, one folder
per household, and are served as short-lived signed URLs. They are deliberately
not public: the confidentiality declaration every member accepts promises their
information is not disclosed to third parties, and a public bucket URL is
disclosure to anyone who gets the link.

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server with HMR on port 3000 |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | Oxlint |

## Deploying

**Web (Vercel):** import the repo, set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` as environment variables. `vercel.json` already
rewrites all paths to `index.html`.

**Mobile (Capacitor):**

```sh
npm run build
npx cap sync
npx cap open android   # or: npx cap open ios
```

---

## Architecture

```
src/
  lib/supabase.js     Supabase client + community constants
  lib/api.js          Every database call in the app lives here
  lib/validators.js   Form validation + dropdown option lists
  lib/exportToExcel.js CSV export (formula-injection safe)
  context/AuthContext.jsx  Session, profile, community data, all mutations
  views/              One component per screen
  components/         Layout, navigation, shared UI
supabase/schema.sql   The entire database definition
```

Views never call Supabase directly. They read state and call mutations from
`useAuth()`; those go through `lib/api.js`, and failures surface as a toast.

### Security model

- **Approval gating.** Signing up creates an account with `is_approved = false`.
  Almost every RLS policy requires `is_member()`, so an unapproved account can
  read nothing but its own profile row.
- **Column-level grants.** `authenticated` may update only `full_name`, `phone`
  and `avatar_url` on `profiles`. Roles and approval flags are not writable by
  the client at all, so no request can escalate its own privileges.
- **Privileged writes are RPCs.** Approving a registration touches three tables;
  it runs as `approve_registration()` in the database, which re-checks that the
  caller is an admin. Same for `reject_registration()` and `set_user_role()`.
- **Aggregates without exposure.** Members see RSVP totals for every event but
  cannot read other households' RSVP rows — the totals come from the
  `event_stats` view, which reads past RLS and returns only counts.

## Known gaps

- No client-side router: navigation is component state, so screens have no URLs
  and the browser back button does not move between tabs.
- The community logo picker still stores its image as a data URL in
  `localStorage`; only member photographs use Supabase Storage.
- No automated tests.
