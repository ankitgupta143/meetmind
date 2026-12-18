
# MeetMind deployment

## Production configuration

Set backend variables on the hosting service or secret manager. Start from `backend/.env.example` and use a separate configuration for each environment.

- Set `NODE_ENV=production`, `MONGODB_URI` to a transaction-capable replica set or sharded cluster, and `JWT_ACCESS_SECRET` to a unique, cryptographically random value of at least 32 bytes.
- Set `FRONTEND_URL` to the exact public HTTPS frontend origin. Set `NEXT_PUBLIC_API_URL` to the public HTTPS API base URL ending in `/api/v1` before building the frontend. Changing it requires a new frontend build.
- Configure Cloudinary, Groq, Resend and a verified sending domain in `EMAIL_FROM`. Deepgram is optional and enables the larger upload limit and speaker diarization.
- If enabling Google or GitHub sign-in, set all three credentials for that provider and register its exact HTTPS callback URL ending in `/api/v1/auth/google/callback` or `/api/v1/auth/github/callback`.
- Set `TRUST_PROXY=false` for direct traffic. Behind a proxy, configure trusted IP ranges or a fixed hop count matching the actual topology. Block direct access to the API when trusting proxy headers.
- HTTPS is required for secure cookies. Hosting the frontend and API on the same site reduces problems caused by browser restrictions on third-party cookies.

Startup validates production configuration, connects to MongoDB and creates the rate-limit TTL index. The database user needs permission to create indexes. The `/health` endpoint returns 503 during shutdown or when MongoDB is disconnected. Allow up to 30 seconds for graceful shutdown.

## Usage and scaling

Production rate limits use atomic MongoDB buckets shared by API instances. Development uses in-memory buckets. Monitor MongoDB write load and rate-limit errors as traffic grows. A dedicated shared rate-limit service may be appropriate at higher volume.

Per-account limits default to 20 uploads, 30 processing operations and 200 assistant requests per UTC day. Configure `DAILY_UPLOAD_LIMIT`, `DAILY_PROCESSING_LIMIT` and `DAILY_ASSISTANT_LIMIT` on the API. Upload attempts and processing retries consume quota. Jobs that reach the processing limit wait until the next UTC day. Manual diarization also consumes processing quota. Set provider billing alerts and budget controls separately.

## Build and deployment

Run backend tests, frontend lint and the production build from the repository root.

```powershell
npm --prefix backend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

The MongoDB integration test is skipped unless a disposable replica set is explicitly configured. To run it locally, set `MONGODB_TEST_URI` to a disposable replica set before running the backend tests. The test creates and removes a randomly named database. Without this variable the integration test is skipped.

For deployment with Vercel, Render and MongoDB Atlas, follow the [hosting guide](hosting-vercel-render.md). Set secrets on the hosting services and keep local environment files out of source control.

## Authentication rollout

Local accounts verified by the earlier link-only flow must reset their password using the email reset link before signing in. New registrations require the registration password and the email verification link. Existing accounts linked to a Google or GitHub identity must use that provider. New OAuth sign-ins never link accounts by email alone. If ownership cannot be recovered through the existing provider or email, use a verified support process.

Enabling or disabling two-factor authentication invalidates all sessions. Save recovery codes before signing in again. Password resets also revoke existing sessions. Test both local and OAuth sign-in, two-factor challenges, recovery codes and logout in staging.

## Verify before public launch

1. Confirm the live frontend and API use HTTPS, the configured CORS origin is exact, and `/health` reports 200.
2. Test registration, email verification, password reset, OAuth callbacks and two-factor authentication with disposable accounts.
3. Upload a recording, verify transcription and insights, then test playback, seeking, deletion and retries with a second account.
4. Verify rate limits and daily quotas across two API instances if deploying more than one instance. Confirm proxy headers cannot be supplied directly by clients.
5. Monitor API errors, worker retries, provider delivery and usage. Verify database backups and recovery procedures.

## Recording privacy rollout

Use a MongoDB replica set or sharded cluster with transaction support in each environment. Meeting creation and writes of transcripts and recaps use transactions so account or meeting deletion can safely overlap with processing.

MeetMind stores new recordings as authenticated Cloudinary assets. The browser streams recording bytes via HTTP `Range` requests through the owner-checked MeetMind API using short-lived playback tickets. The signed provider URL stays on the backend, and audio/video starts playing without downloading the full recording into memory first.

## Protect existing recordings

With the target environment's MongoDB and Cloudinary configuration, run this from the backend directory after deploying the updated API:

```powershell
npm run protect-recordings
```

This converts legacy public recordings to authenticated delivery and queues remaining records that were previously marked deleted. The command can be rerun. Investigate any nonzero failure count and rerun before relying on private access for those recordings. The API also migrates a legacy recording when its owner requests playback. Previously distributed public URLs remain subject to Cloudinary's CDN invalidation delay.

## Verify with two test accounts

1. In a disposable staging environment, sign in as account A and upload a short test recording. Verify playback and seeking after the upload.
2. Use a separate browser profile for account B. Try opening A's meeting. Verify the meeting and its recording endpoint return 404 using B's own authenticated session. The recording endpoint is `GET /api/v1/meetings/{meetingId}/recording`. A request without a valid access token returns 401.
3. Confirm A's recording response has `Cache-Control: private, no-store` and contains media bytes with no redirect to a storage URL. Account B's deletion request for the same ID should also return 404.
4. Delete the meeting as A. Verify the API returns 202 and subsequent playback requests return 404. Confirm that the recording, transcript, insights, and notifications disappear from storage once the worker finishes.
5. In an isolated development fixture, simulate a temporary Cloudinary deletion error. Verify the hidden meeting retains its cleanup job and is removed only after a successful retry.

Cloudinary CDN invalidation and backup retention follow the configured provider policies.
