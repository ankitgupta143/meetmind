import PolicyPage from "@/components/layout/PolicyPage";

export const metadata = { title: "Terms of Use · MeetMind" };

const sections = [
  ["Using MeetMind", "When you create an account, you agree to these terms. MeetMind helps you transcribe recordings, review meeting notes and share follow-ups. Keep your sign-in details private and use an email address you control."],
  ["Recording and sharing", "Only upload recordings you have permission to process. Tell participants how you plan to use their information and obtain any required consent. Check who can access a destination before posting a recap or sharing an export."],
  ["Your content", "You retain your rights in the content you upload. You authorize MeetMind and its service providers to store and process that content to provide the features you use, including transcription, summaries and answers to questions."],
  ["Reviewing results", "Automated transcripts, speaker labels, sentiment estimates and summaries can contain mistakes. Check names, decisions and deadlines against the recording before relying on them or sharing them."],
  ["Acceptable use", "Do not use MeetMind to violate others’ privacy, access someone else’s account without permission, interfere with the service or distribute harmful content."],
  ["Leaving MeetMind", "You can delete individual meetings or use the account deletion option in Settings. Save any exports you want to keep first. Read the Privacy Policy for details about how MeetMind handles your information."],
];

export default function Terms() {
  return <PolicyPage title="Terms of Use" sections={sections} />;
}
