# Recording privacy rollout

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
