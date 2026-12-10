# ETurismo

ETurismo is a museum guide platform composed of an Expo/React Native visitor app, a React/Vite administration dashboard, and Supabase-backed authentication, data, and storage.

## Main features

- Artifact browsing and QR-code scanning
- Multilingual descriptions and audio narration
- Favourites, visit history, rated tour feedback, and community comments
- Museum announcements, events, visitor feedback, and analytics
- Responsive administration dashboard

## System algorithms

ETurismo currently uses deterministic business rules and a weighted, lexicon-based
sentiment classifier. It does not implement fuzzy logic or ABC analysis.

### Visitor feedback and sentiment

The mobile app checks that a visitor has provided a 1–5 star rating, visit type,
and recommendation choice before submission. If a written comment is provided,
the app sends it to the configured sentiment API and stores a recognized
`positive`, `neutral`, or `negative` result with the feedback. The API's internal
classification method is external to this repository.

In the admin dashboard, comments without a stored sentiment label are classified
locally by `admin/src/admin/utils/sentiment.ts`:

1. Normalize the text and split it into tokens.
2. Look up tokens in weighted positive and negative word lists; a nearby
   negation word reverses the next matched word's score.
3. Sum the scores. A total greater than `1` is **positive**, less than `-1` is
   **negative**, and any other total is **neutral**.

This is a lightweight rule-based classifier, not a trained machine-learning or
fuzzy-logic model. The mobile API and admin fallback are separate classifiers.

### Feedback analytics

The dashboard calculates the average rating as the sum of submitted ratings
divided by the number of feedback entries. The recommendation percentage is
`(number of “yes” responses / total feedback) × 100`, rounded to a whole percent.
These are descriptive statistics; they do not use ABC analysis.

## Project structure

```text
.
├── App.js                 # Expo application entry point
├── src/
│   ├── components/        # Shared mobile UI
│   ├── context/           # Theme, language, and app state
│   ├── features/          # Feature models, constants, and utilities
│   ├── navigation/        # Mobile navigation
│   ├── screens/           # Mobile screens
│   ├── services/          # Supabase and authentication services
│   └── utils/             # Local persistence helpers
├── admin/                 # React/Vite admin dashboard and audio API
├── sql/                   # Repeatable Supabase schema scripts
└── tests/                 # Project configuration tests
```

## Requirements

- Node.js 22
- npm
- Expo development environment for Android or iOS
- A Supabase project

## Mobile setup

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local` and set the public Supabase values.
3. Configure `GOOGLE_MAPS_API_KEY` locally and in the EAS build environment.
4. Start the app with `npm start`.

Use `npm run android`, `npm run ios`, or `npm run web` for a specific platform.

When a scanned artifact has a `model_url`, the QR scanner opens its interactive
3D model automatically. Closing the viewer returns to the top of the artifact
details modal. The native WebView dependency requires rebuilding the Android or
iOS app binary after installing dependencies (for example, `npx expo run:android`).

## Admin setup

1. Run `npm ci` inside `admin/`.
2. Create `admin/.env.local` with `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
3. Run `npm run dev` inside `admin/`.

Privileged Supabase secret or service-role keys must only be configured on the backend. Never use them in `VITE_` or `EXPO_PUBLIC_` variables.

### Fish Audio for local languages

Bisaya (`ceb`), Ilocano (`ilo`), and Hiligaynon (`hil`) narration uses the
`generate-fish-artifact-audio` Supabase Edge Function. It stores generated MP3s
in the existing `artifacts-audio` bucket and writes the public URL to the
matching `artifact_translations.audio_url` row.

Deploy the function and configure the Fish Audio API key as a Supabase
Function secret; never add it to an admin `.env` file or a `VITE_` variable:

```bash
supabase link --project-ref your_project_ref
supabase secrets set FISH_AUDIO_API_KEY=your_rotated_key
supabase functions deploy generate-fish-artifact-audio
```

The function also needs the default `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and
`SUPABASE_SERVICE_ROLE_KEY` Function secrets. If an API key was shared in
chat, revoke it and create a replacement before configuring the function.

### 3D artifact storage (Cloudflare R2)

Artifact GLB files upload directly from the admin browser to Cloudflare R2
using a short-lived URL signed by a Supabase Edge Function. R2 credentials stay
in Supabase Function secrets; never put them in `admin/.env.local` or a `VITE_`
variable.

1. Create a **Standard** R2 bucket (for example, `etorismo-artifact-models`).
   Enable its public `r2.dev` URL for the preview, and copy that URL as
   `R2_PUBLIC_BASE_URL`. The `r2.dev` endpoint is intended for development;
   use a custom domain for production.
2. Create an R2 API token with **Object Read & Write** access limited to this
   bucket. Copy the account ID, access key ID, and secret access key.
3. Configure the bucket's CORS policy. Replace the example production origin
   with the actual admin site origin:

   ```json
   [
     {
       "AllowedOrigins": [
         "http://localhost:5173",
         "https://admin.example.com"
       ],
       "AllowedMethods": ["GET", "HEAD", "PUT"],
       "AllowedHeaders": ["Content-Type", "Range"],
       "ExposeHeaders": ["ETag"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

4. Link the Supabase CLI to the project, set the Function secrets, and deploy
   the upload signer:

   ```bash
   supabase secrets set R2_ACCOUNT_ID=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... R2_BUCKET_NAME=etorismo-artifact-models R2_PUBLIC_BASE_URL=https://pub-....r2.dev
   supabase functions deploy create-artifact-model-upload
   ```

R2's free tier currently includes 10 GB-month of Standard storage, one million
Class A operations, ten million Class B operations, and free egress. Usage above
the included amounts may be charged; monitor the Cloudflare dashboard. See
[R2 pricing](https://developers.cloudflare.com/r2/pricing/),
[presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/),
and [bucket CORS](https://developers.cloudflare.com/r2/buckets/cors/).

## Database

Run the scripts in `sql/` through the Supabase SQL editor. Every table exposed through the Data API should have Row Level Security enabled and policies reviewed before production deployment.

## Quality checks

Run the complete local check with:

```bash
npm run check
```

GitHub Actions runs mobile type checking, tests, Expo configuration validation, and the admin type check, lint, and production build for every pull request to `master`.

## Commit messages

Use short, meaningful messages such as:

- `feat(scanner): add artifact photo fallback`
- `fix(admin): preserve session after user creation`
- `refactor(home): extract artifact data helpers`
- `docs: explain EAS environment setup`

Do not commit `.env` files, API secrets, generated build directories, or `node_modules`.
