import PolicyPage from "@/components/layout/PolicyPage";

export const metadata = { title: "Privacy Policy · MeetMind" };

const sections = [
  ["Account information", "MeetMind uses your name, email address, sign-in details and optional profile information to manage your account. If you sign in through Google or GitHub, MeetMind receives account information from that provider."],
  ["Recordings and notes", "MeetMind processes uploaded audio and video, meeting details, participant names and spoken words. It stores meeting records, transcripts, speaker labels, summaries, decisions, tasks and assistant conversations so you can review and search them."],
  ["Service providers", "Depending on the setup, MeetMind uses Cloudinary for media storage, Deepgram or Groq for transcription, and AI providers such as Groq to process transcript excerpts and questions. An email service delivers verification and recovery messages."],
  ["Sharing and integrations", "Connecting an integration lets MeetMind use its connection details to carry out your requests. When you post a recap to Slack, people with access to that channel may see it. Recipients may keep copies of exported or shared content."],
  ["Browser storage", "MeetMind uses cookies to manage sessions and local browser storage to remember preferences such as the theme and the selected conversation."],
  ["Managing your information", "You can edit your profile, change notification settings, disconnect integrations and delete meetings. Use Settings to request account deletion. Deletion includes associated meeting files, transcripts, summaries and chats. Removing a meeting does not remove copies already exported or sent to another service."],
];

export default function Privacy() {
  return <PolicyPage title="Privacy Policy" sections={sections} />;
}
