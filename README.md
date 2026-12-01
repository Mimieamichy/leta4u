# Stillmind

A private, mobile-first digital memory space where two best friends can document their lives, preserve memories, share selected journals, and keep personal journals strictly private.

## Features

- **Independent Journals & Privacy**: Separate `Daily Life Journal` (shared) and `Personal Journal` (private to owner), plus custom journals with independent member lists and permissions (`Owner`, `Collaborator`, `Viewer`).
- **Day-Based Timeline**: Chronological days (`Day 01`, `Day 02`, ...) acting as containers for written notes, photographs, and voice recordings.
- **Editorial Written Notes**: Paper-inspired writing surfaces with `Instrument Serif` typography, paragraph preservation, unsaved-changes warnings, and delete confirmation.
- **Infinite Card Slider & Lightbox**: GSAP-powered layered photograph slider with touch/mouse drag, keyboard navigation, aspect-ratio-preserving lightbox, and client-side resizing (max 2000px) with EXIF/location metadata stripping.
- **Classic iPod Voice Player & Recorder**: Browser microphone recording (`audio/mp4` / `audio/webm;codecs=opus`), audio file uploads (M4A, MP4, AAC, MP3, WebM, OGG, WAV), and a classic iPod-inspired Click Wheel player with real HTML `<audio>` playback and seeking.

---

## Local Demo Mode (Quick Start)

No Supabase credentials or Google sign-in are required to preview Stillmind:

```bash
npm install
npm run dev
```

Open `http://localhost:3000` and click **Enter Demo Journal**. Demo changes persist locally in `localStorage` (`stillmind_demo_state_v2`). Use the member switcher in the sidebar or **Settings** to switch between **Maya** and **Clara** and verify private journal isolation.

---

## Environment Variables

Copy `.env.example` to `.env.local` when connecting Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

> Never expose `service_role` keys or OAuth client secrets in client-side code or commit `.env.local` to Git.

---

## Supabase Setup

1. Create a new project in [Supabase](https://supabase.com).
2. Open the **SQL Editor** and run the migrations in order:
   - `supabase/migrations/001_initial_schema.sql` — creates `profiles`, `journals`, `journal_members`, `journal_invitations`, `journal_days`, `entries`, `attachments`, helper functions, RLS policies, and `accept_journal_invitation`.
   - `supabase/migrations/002_storage_policies.sql` — creates the private `journal` Storage bucket (25 MB limit) and member-scoped Storage RLS policies.
3. Verify RLS isolation directly against your database by running:
   - `supabase/tests/rls_verification.sql` (runs inside a `BEGIN ... ROLLBACK` transaction and asserts Owner, Collaborator, Viewer, and Outsider permissions).

---

## Google OAuth Setup & Redirect URLs

1. In **Google Cloud Console** -> **APIs & Services** -> **Credentials**, create an **OAuth 2.0 Client ID** (Web application).
2. Add your Supabase callback URL as an Authorized Redirect URI:
   - `https://<your-project-ref>.supabase.co/auth/v1/callback`
3. In **Supabase Dashboard** -> **Authentication** -> **Providers** -> **Google**, enable Google and paste your Client ID and Client Secret.
4. In **Supabase Dashboard** -> **Authentication** -> **URL Configuration**:
   - **Site URL**: `https://your-domain.vercel.app` (or `http://localhost:3000` for local dev)
   - **Redirect URLs**:
     - `http://localhost:3000/auth/callback`
     - `https://your-domain.vercel.app/auth/callback`

---

## Vercel Deployment

1. Push this repository to GitHub/GitLab/Bitbucket.
2. Import the project in [Vercel](https://vercel.com).
3. Add the environment variables in **Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. Deploy. Private routes (`/journal/*`, `/shared`, `/photos`, `/voice-notes`, `/settings`) include `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow, noarchive` headers.

---

## Adding Journal Members

1. Open a specific journal and select **Share Journal**.
2. Enter the friend's email address and choose **Collaborator** (read + add/edit/delete own memories) or **Viewer** (read-only).
3. Send the invitation. The invited person accepts using their matching email account via `accept_journal_invitation(token)`.
4. Sharing one journal never grants access to your Personal Journal or any other journal.

---

## Database & File Backups

- **Database**: Enable automated daily backups in Supabase (Pro) or run periodic `pg_dump` exports using your direct Postgres connection string stored securely outside the app.
- **Media Files**: Periodically mirror the private `journal` Storage bucket to encrypted offline/cloud archive storage using the Supabase CLI or S3-compatible sync with a server-side admin key.

---

## Cross-Device Audio Testing Checklist (Android <-> iPhone)

Because iOS Safari and Android Chrome prefer different `MediaRecorder` containers (`audio/mp4` vs `audio/webm;codecs=opus`), verify the following before launch:

- [ ] **Android Chrome -> iPhone Safari**: Record a voice note on Android Chrome, save it, and verify it plays, seeks, and displays accurate duration in the iPod player on iOS Safari. *(Note: iOS 17.4+ supports WebM/Opus; older iOS versions may require MP4/AAC upload or server transcoding.)*
- [ ] **iPhone Safari -> Android Chrome**: Record a voice note on iPhone Safari (`audio/mp4`), save it, and verify it plays, seeks, and displays accurate duration on Android Chrome.
- [ ] **No Autoplay**: Confirm voice notes never autoplay when opening `/voice-notes` or `/journal/[id]/day/[dayId]`.
- [ ] **Permission & Cleanup**: Deny microphone access once to verify the friendly error + upload fallback; record and cancel to verify the browser microphone indicator turns off immediately.
- [ ] **Audio Upload Fallback**: Upload `.m4a`, `.mp3`, `.wav`, `.ogg`, and `.webm` files (and verify >25 MB files are rejected cleanly).
- [ ] **10-Minute Limit**: Confirm recording timer displays `MM:SS` and stops automatically at `10:00`.

---

## Responsive & Accessibility Checklist

- [ ] Test layouts at `360px` (mobile portrait), mobile landscape, `768px` (tablet), and `1440px` (desktop).
- [ ] Verify all interactive controls meet `44px` minimum touch targets and inputs use `16px+` font size.
- [ ] Verify `prefers-reduced-motion: reduce` disables `train-bob`, pauses landing video, switches scenes instantly, and makes GSAP card transitions instant.
- [ ] Verify keyboard navigation across the landing scene switcher, GSAP photo slider (`ArrowLeft`/`ArrowRight`), lightbox (`Escape`), and iPod Click Wheel (`ArrowLeft`/`ArrowRight`/`Space`/`M`).
