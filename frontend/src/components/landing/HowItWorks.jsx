import RecordingIllustration from "./RecordingIllustration";

const steps = [
  ["Upload a recording", "Add an MP3, M4A, WAV, MP4, or MOV file up to 100 MB."],
  ["Get a transcript and recap", "MeetMind separates speakers and drafts the key decisions and action items."],
  ["Review the details", "Check the transcript, rename speakers, and correct decisions or action items."],
  ["Share the follow-up", "Post the recap to Slack, copy the checklist, or download an export."],
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="split">
      <div>
        <h2>From recording to follow-up</h2>
        <RecordingIllustration />
      </div>
      <ol>
        {steps.map(([title, body], index) => (
          <li key={title}>
            <span>{index + 1}</span>
            <div><h3>{title}</h3><p>{body}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}
