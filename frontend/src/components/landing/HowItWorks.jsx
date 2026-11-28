const steps = [
  ["Upload a recording", "Add an MP3, M4A, WAV, MP4, or MOV file up to 25 MB."],
  ["Get a transcript and recap", "MeetMind separates speakers and drafts the key decisions and action items."],
  ["Review the details", "Check the transcript, rename speakers, and correct decisions or action items."],
  ["Share the follow-up", "Post the recap to Slack, copy the checklist, or download an export."],
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="motion-scroll scroll-mt-24 border-y border-border bg-card py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 className="max-w-xl text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
          From recording to follow-up
        </h2>

        <ol className="mt-7 grid list-decimal gap-5 marker:font-semibold marker:text-primary sm:mt-10 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([title, description]) => (
            <li key={title} className="ml-5 border-t border-border pt-3 pl-1">
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
