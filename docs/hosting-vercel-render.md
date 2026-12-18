# Deploy MeetMind with Vercel, Render and MongoDB Atlas

## Recommended setup

- **Vercel** hosts the Next.js frontend from `frontend/`.
- **Render Web Service** runs the Express API and its meeting-processing and deletion workers from `backend/`.
- **MongoDB Atlas** stores accounts, sessions, meetings, transcripts, quotas and rate limits.
- **Cloudinary** stores recordings, **Groq** provides AI processing, **Resend** sends account emails and **Deepgram** is optional for diarization and larger uploads.

No container image is required. Keep local development running with the existing npm commands.

## 1. Prepare the repository

Run these checks from the repository root using Node 24.

```powershell
npm --prefix backend ci
npm --prefix frontend ci
npm --prefix backend test
npm --prefix frontend run lint
npm --prefix frontend run build
```

Use a Git repository connected to Vercel and Render. Commit the intended code and lockfiles. Confirm `backend/.env` and `frontend/.env.local` are ignored and never committed. Rotate any secret that was previously committed.

## 2. Prepare MongoDB Atlas

MeetMind uses one application database for all users. It creates individual user records within that database.

The current local configuration points to Atlas and has no explicit database name in its URI. Check the database actually used in Atlas before making changes. Keep the development data intact.

For live users, prefer a separate production Atlas project and cluster. If budget requires sharing an existing cluster, create a separate database such as `meetmind_prod` and a dedicated database user restricted to that database. Sharing a cluster still shares infrastructure and capacity.

1. Create the production cluster or choose the existing cluster for the separate database. It must support transactions through a replica set or sharded cluster.
2. Create a database user with read/write access to the production database, including permission to create indexes. Do not use an Atlas dashboard login as the database user.
3. In Render, find the web service's outbound IP ranges under **Connect → Outbound**. Add the required ranges to the Atlas project IP access list. Use a temporary narrowly scoped entry for setup if needed, then remove it. Avoid allowing the entire internet.
4. Copy the Atlas driver connection string into Render's secret environment setting. Specify `/meetmind_prod` before the query string. Use the actual Atlas-provided host and properly encoded credentials.
5. Configure backups, alerts and a restore procedure appropriate to the production tier.

A database is created when data is first written. Changing the URI does not move existing data. If real users or recordings already exist, plan a backed-up migration of database records and corresponding Cloudinary assets before switching traffic.

## 3. Prepare provider accounts

1. Create a Cloudinary environment for production recordings and store its cloud name, API key and API secret in Render.
2. Configure a Groq API key for transcription and AI. Configure Deepgram if needed.
3. Add a domain or subdomain you control to Resend, follow its DNS instructions and wait for sending verification. The website can remain unhosted while you verify email DNS. Set `EMAIL_FROM` to an address on that verified domain and use an API key from the same Resend team.
4. If using Google or GitHub sign-in, create production OAuth credentials. Configure the callback URLs after the API hostname is known. Leave all three variables for an unused provider unset.

Use separate production credentials and spending alerts where practical.

## 4. Create the Vercel frontend

1. In Vercel, choose **Add New → Project** and import the repository.
2. Set **Root Directory** to `frontend` and the framework preset to Next.js. Leave output settings at their defaults.
3. Select Node 24 if offered. Use the default install/build commands or `npm ci` and `npm run build`.
4. Add `NEXT_PUBLIC_API_URL` for the Production environment. If the API does not exist yet, use a temporary placeholder and update it in step 6.
5. Deploy and record the stable production URL. The frontend cannot work fully until its API URL is set correctly.

Public Next.js variables are embedded at build time. Redeploy after changing the value. Preview deployments need their own compatible API and allowed origin if you want them to work.

## 5. Create the Render backend

1. In Render choose **New → Web Service** and connect the same repository.
2. Select the Node runtime, set **Root Directory** to `backend`, **Build Command** to `npm ci` and **Start Command** to `npm start`.
3. Set `NODE_VERSION` to `24`. Leave `PORT` to Render.
4. Add the environment variables below through the Render dashboard. The values shown are examples. Never commit actual secrets.

```env
NODE_ENV=production
FRONTEND_URL=https://app.example.com
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER/meetmind_prod?retryWrites=true&w=majority
JWT_ACCESS_SECRET=REPLACE_WITH_A_UNIQUE_RANDOM_SECRET
TRUST_PROXY=false
CLOUDINARY_CLOUD_NAME=REPLACE
CLOUDINARY_API_KEY=REPLACE
CLOUDINARY_API_SECRET=REPLACE
GROQ_API_KEY=REPLACE
RESEND_API_KEY=REPLACE
EMAIL_FROM=MeetMind <noreply@mail.example.com>
DAILY_UPLOAD_LIMIT=20
DAILY_PROCESSING_LIMIT=30
DAILY_ASSISTANT_LIMIT=200
```

Use your actual Vercel origin for `FRONTEND_URL`, with no path. Generate a secret locally with `node -e "process.stdout.write(require('node:crypto').randomBytes(48).toString('base64url'))"` and store it only in the hosting secrets.

Optional OAuth variables use the public Render API hostname.

```env
GOOGLE_CLIENT_ID=REPLACE
GOOGLE_CLIENT_SECRET=REPLACE
GOOGLE_CALLBACK_URL=https://api.example.com/api/v1/auth/google/callback
GITHUB_CLIENT_ID=REPLACE
GITHUB_CLIENT_SECRET=REPLACE
GITHUB_CALLBACK_URL=https://api.example.com/api/v1/auth/github/callback
DEEPGRAM_API_KEY=REPLACE
```

5. Set the HTTP health check path to `/health` and deploy. Verify the API's public `/health` returns 200.
6. The API process also runs workers. Choose an always-on paid instance for public production so processing can continue without incoming web traffic. Free instances can spin down when idle.

The backend defaults to distrusting forwarded IP headers. Render uses proxies. Before public launch, set `TRUST_PROXY` to a trusted IP range or fixed hop count verified for your actual ingress path. Test that client-supplied forwarded headers cannot bypass limits. With the default `false`, users may share a proxy IP for rate limiting.

## 6. Connect the frontend and API

1. In Vercel **Settings → Environment Variables**, set `NEXT_PUBLIC_API_URL` to the real Render API base URL, for example `https://meetmind-api.onrender.com/api/v1`.
2. Redeploy the frontend. Set `FRONTEND_URL` on Render to the exact frontend origin and redeploy the backend if it changed.
3. Configure OAuth provider callback URLs to exactly match the API callback variables, and configure any required consent-screen settings.
4. Test login, refresh and logout in a browser. Production cookies are secure and use SameSite=None. Browsers may block cross-site cookies when using separate `vercel.app` and `onrender.com` sites.

For reliable production cookies, use custom HTTPS domains under the same registered domain, such as `app.example.com` on Vercel and `api.example.com` on Render. Add each custom domain in its hosting dashboard and follow its DNS instructions. Update the frontend URL, API URL and OAuth callbacks, then redeploy both services. A custom domain is also needed for a verified Resend sender.

## 7. Verify before opening registration

- Open the frontend and `/health` on the API.
- Register with an email you control, verify it, log in, reset the password and confirm old sessions fail.
- Test Google/GitHub sign-in and MeetMind 2FA if enabled. Save recovery codes.
- With two accounts, upload a short recording, verify transcription, insights and playback, and confirm the other account cannot access or delete it.
- Delete the recording and confirm the cleanup worker completes. Check logs for errors without exposing tokens.
- Check provider usage, database backups, alerts, rate limits and browser cookie behavior.

If moving existing accounts, older local accounts may need to reset their passwords. If moving legacy public recordings, back up first and follow the [recording privacy rollout](deployment.md). Run the protection command only against the intended environment.

## 8. Costs and operations

Vercel Hobby is limited to personal, non-commercial use under its terms. Render Free can spin down after inactivity and is not recommended for production. Check current plans for your intended use and budget for Atlas, media, AI and email usage. Set provider spending limits or alerts where available.

## Official references

- [Vercel build settings](https://vercel.com/docs/builds/configure-a-build)
- [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
- [Render Node deployment](https://render.com/docs/deploy-node-express-app)
- [Render outbound IP ranges](https://render.com/docs/outbound-ip-addresses)
- [MongoDB Atlas connections](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/)
- [Resend verified domains](https://resend.com/docs/dashboard/domains/introduction)
