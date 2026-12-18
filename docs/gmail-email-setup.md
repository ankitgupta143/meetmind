# Configure MeetMind's Gmail sender

MeetMind sends account verification and password reset emails through the Gmail API over HTTPS. The same configuration works locally and on Render Free. The frontend can use its free Vercel URL.

## 1. Create the sender

Create a dedicated Gmail account for MeetMind, or choose an account you control. This account will appear as the sender on verification and reset emails. Enable two-step verification on it.

## 2. Configure Google Cloud

1. Open [Google Cloud Console](https://console.cloud.google.com/) while signed in to the sender account. Create a project for MeetMind email delivery.
2. In **APIs & Services → Library**, find **Gmail API** and enable it.
3. Open **Google Auth Platform**. Configure **Branding** with your app name, support email and developer contact email.
4. Under **Audience**, choose **External** for a personal Gmail account. Add the sender account as a test user if the app remains in Testing during setup.
5. Under **Data Access**, add the scope `https://www.googleapis.com/auth/gmail.send`.
6. Under **Clients**, create an OAuth client ID of type **Web application**. Add `https://developers.google.com/oauthplayground` under authorized redirect URIs. Save the client ID and client secret.
7. For ongoing delivery, publish the OAuth app via **Audience** before obtaining the long-lived refresh token. External apps in Testing receive refresh tokens that expire after seven days for Gmail scopes. Google may show an unverified-app warning or require verification depending on the app and account. Only the dedicated sender account authorizes this client. MeetMind users receiving messages do not need to authorize it.

Use separate email OAuth credentials from any Google sign-in credentials for MeetMind.

## 3. Obtain the refresh token

1. Open [Google OAuth 2.0 Playground](https://developers.google.com/oauthplayground/).
2. Open the settings gear. Enable **Use your own OAuth credentials** and enter the client ID and secret from step 2. Leave access type set to Offline.
3. In step 1, enter `https://www.googleapis.com/auth/gmail.send` in the scope field and select **Authorize APIs**.
4. Sign in as the dedicated Gmail sender and consent to sending email.
5. In step 2, select **Exchange authorization code for tokens** and copy the **Refresh token**. Store it securely with the client secret.

Use your own OAuth client in the playground so you can use the resulting refresh token with the same client in MeetMind. Google can revoke refresh tokens, including after account password changes. If authorization stops working, repeat the token setup.

## 4. Set environment variables

For local development, edit the ignored `backend/.env` file.

```env
GMAIL_USER=your-dedicated-account@gmail.com
GMAIL_CLIENT_ID=your_oauth_client_id
GMAIL_CLIENT_SECRET=your_oauth_client_secret
GMAIL_REFRESH_TOKEN=your_refresh_token
```

The service uses the sender address from `GMAIL_USER`, with the display name MeetMind. Remove the old Resend environment variables from your hosting dashboard. For an unconfigured local development environment, leave all four Gmail variables empty to print verification and reset links to the local console. Live deployments require all four.

For production, copy the four settings into the **Environment** tab of your Render backend and set `FRONTEND_URL` to your actual Vercel production URL (without a trailing path). Redeploy the backend. Keep the client secret and refresh token out of Git and frontend environment variables.

## 5. Verify delivery

1. Restart the backend locally or redeploy on Render after setting the variables.
2. Sign up with an address different from the sender account. Check the inbox and spam folder, open the verification link and complete verification.
3. Request a password reset for the verified account and test the reset link.
4. If delivery fails, check backend logs for authorization or delivery errors. Check the Google OAuth publishing status, credentials, enabled Gmail API and sender account.
5. Monitor Gmail sending limits. Personal Gmail accounts normally allow up to 500 outgoing messages per day, subject to Google abuse protections.

## References

- [Gmail API email sending](https://developers.google.com/workspace/gmail/api/guides/sending)
- [Google OAuth refresh tokens](https://developers.google.com/identity/protocols/oauth2)
- [Google OAuth Playground](https://developers.google.com/oauthplayground/)
- [Gmail sending limits](https://support.google.com/mail/answer/22839)
- [Render outbound connection limits](https://render.com/docs/outbound-connections)
