# MeetMind

AI-powered Meeting Intelligence Platform.

MeetMind turns uploaded meeting recordings into speaker-diarized transcripts, structured AI summaries, action items, key decisions, workspace knowledge, and interactive Q&A.

## Implemented Capabilities
- **Upload & Recording Playback**: Owner-scoped media storage via authenticated Cloudinary assets with HTTP `Range` streaming and short-lived playback tickets.
- **Speaker-Diarized Transcription & Insights**: Deepgram / Groq transcription pipeline, chunked long-meeting summarization with partial-coverage tracking, and executive/concise/technical summary preferences.
- **Workspace & Exports**: Cross-meeting action-item tracking, pinning, search, and multi-page PDF, Word (`.docx`), Markdown, and JSON exports.
- **AI Assistants & Integrations**: Per-meeting Q&A, cross-meeting Global Assistant, and Slack webhook summary delivery.

See [docs/deployment.md](docs/deployment.md) for deployment and privacy notes.