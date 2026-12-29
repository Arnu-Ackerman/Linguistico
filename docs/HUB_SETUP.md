# Linguistico Student Hub — Setup and security

## Current state

The **student and teacher hub** is built at `portal.html`. It includes:
- Student and teacher sign-up/sign-in interfaces.
- Profile records with name, email, optional contact number, level and goals.
- Teacher-created learner records and editable learning plans.
- Lesson history with private feedback, homework and reviewed plan updates.
- Andromeda request queue to organise exercises, tests and plan updates.
- Search history saved to the account (not browser history).
- Lesson date list and calendar integration placeholder.
- Read-only demo preview using **fictional data** when the backend has not been configured.

**IMPORTANT:** It does not accept or persist real account or student contact data until a **dedicated Linguistico Supabase project** is created, the schema installed, and the public project URL/publishable key configured. Do not put actual student personal information into the demo. The sample preview does not persist changes.

**Andromeda API generation is OFF.** Enabling real AI requires the user's separate authorisation of AI provider, model, budget and categories of student information it may access. Do not send student records to an AI provider through frontend JavaScript or through ChatGPT without approval.

**Preply and Google Calendar are disconnected.** Do not import private teaching records without permission.

## Activation prerequisites

1. Use a dedicated Supabase project owned by Linguistico. Never reuse database credentials, API keys or OAuth tokens from another project.
2. In that project, apply and review `supabase/hub_schema.sql` using SQL Editor or the migration process.
3. Review RLS/security policies and test with at least two non-production accounts: teacher and learner. **Before collecting live student information, complete a privacy, access and retention policy review.**
4. Configure Supabase Auth: URL configuration must include `https://arnu-ackerman.github.io/Linguistico/portal.html` as allowed redirect, require email confirmation, set anti-abuse safeguards/rate limiting, and consider MFA for teacher accounts.
5. In `portal-config.js`, fill **only** your project's public URL and publishable key:

```js
window.LINGUISTICO_BACKEND = Object.freeze({
  url: "https://YOUR_PROJECT_REF.supabase.co",
  publishableKey: "sb_publishable_YOUR_PUBLIC_KEY",
  andromedaAIEnabled: false,
  calendarOAuthEnabled: false
});
```

6. No service-role keys, AI keys, Google OAuth client secrets or other credentials may be stored in GitHub Pages or committed to the public repo.
7. Run the private-account checks: teacher cannot read other teachers' records, student cannot read classmates' records, and a teacher cannot link a registered student before the student approves them.
8. On deployment, test email verification, profile updates, record create/edit/delete, student-teacher grants, student share visibility, search history isolation, session expiry and sign-out.

## Data and permission boundaries

- Every private table has row-level security. Teacher-owned records stay with the teacher.
- A teacher may read a registered student's profile **only when** the student explicitly grants access using a teacher ID. Student contact details should only be collected with an appropriate lawful basis.
- A linked student may read a teacher-owned learning plan and only explicitly shared lesson entries. They cannot edit the teacher's records.
- A student can create and edit their own account-owned learning plan, lesson entries and requests.
- The system does **not** access external search history; only searches submitted inside Linguistico are stored.
- Teacher calendar sync and Andromeda generation remain disabled until separately authorised.

## Implementation phases not yet delivered

1. **Dedicated backend activation** and live multi-account security testing.
2. Keep external integrations disabled pending a separate permissions and privacy review. Never scrape private student information.
3. Review privacy terms, identity verification, teacher invitations, consent for minors, retention, export and deletion before accepting real data.

## Verification

Run `node scripts/check-site.mjs` and `node scripts/check-portal.mjs`. Both must pass in CI. The GitHub Pages live preview may also be checked with an automated browser, but without a dedicated configured backend, **real sign-in and account persistence cannot be tested**.
