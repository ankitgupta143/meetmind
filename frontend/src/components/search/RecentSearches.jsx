import Link from "next/link";
import { ArrowUpRight, Clock3, Search } from "lucide-react";

const labels = {
  meeting: "Meeting", transcript: "Transcript", speaker: "Speaker",
  action: "Action item", decision: "Decision",
};

export default function RecentSearches({ searches, onSelect, onClear, filter, context, onRetry }) {
  const meetings = context?.meetings ?? [];
  const options = context?.suggestions ?? [];
  // Show one suggestion of each kind before repeating a category.
  const grouped = Object.keys(labels).filter(type => filter === "all" || filter === type)
    .map(type => options.filter(item => item.type === type));
  const suggestions = [...grouped.map(group => group[0]), ...grouped.flatMap(group => group.slice(1))]
    .filter(Boolean).slice(0, 6);

  return (
    <div className="space-y-5">
      {searches.length > 0 && (
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Recent searches</h2>
            <button onClick={onClear} className="min-h-10 text-sm text-primary hover:underline">Clear history</button>
          </div>
          <div className="flex flex-wrap gap-2">
            {searches.map(term => (
              <button key={term} onClick={() => onSelect(term)}
                className="flex min-h-10 max-w-full items-center gap-2 rounded-lg border bg-card px-3 text-sm hover:bg-accent">
                <Clock3 size={15} className="shrink-0 text-muted-foreground" />
                <span className="truncate">{term}</span>
              </button>
            ))}
          </div>
        </section>
      )}
      {!context ? <p role="status">Loading recent meetings…</p> :
        context.error ? <p role="alert">Couldn’t load suggestions. <button className="underline" onClick={onRetry}>Retry</button></p> :
        meetings.length === 0 ? (
          <div className="rounded-xl border bg-card p-6">
            <h2 className="font-semibold">Search your first recording</h2>
            <p className="mt-2 text-sm text-muted-foreground">Upload a meeting to find conversations, decisions and follow-ups here.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.3fr_1fr]">
            <section className="min-w-0 rounded-2xl border bg-card p-5">
              <h2 className="mb-3 text-lg font-semibold">Try a search</h2>
              {!suggestions.length && <p className="text-sm text-muted-foreground">No suggestions in this category yet. Enter a keyword above or choose another filter.</p>}
              {suggestions.map(({ type, text, meetingTitle }) => (
                <button key={type + text} onClick={() => onSelect(text)}
                  className="flex w-full items-center gap-3 border-t py-3 text-left text-sm hover:text-primary">
                  <Search size={16} className="shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="line-clamp-2 wrap-anywhere font-medium">{text}</span>
                    <span className="block truncate text-muted-foreground">{labels[type]}{type !== "meeting" && " · " + meetingTitle}</span>
                  </span>
                </button>
              ))}
            </section>
            <section className="min-w-0 rounded-2xl bg-accent p-5">
              <h2 className="mb-3 text-lg font-semibold">Recent meetings</h2>
              {meetings.map(meeting => (
                <Link key={meeting.id} href={`/meetings/${meeting.id}`}
                  className="flex items-center justify-between gap-3 border-t border-primary/15 py-3 text-sm hover:text-primary">
                  <span className="min-w-0">
                    <span className="block truncate font-medium">{meeting.title}</span>
                    {meeting.date && <span className="text-muted-foreground">{new Date(meeting.date).toLocaleDateString(undefined, { dateStyle: "medium" })}</span>}
                  </span>
                  <ArrowUpRight className="shrink-0" size={18} />
                </Link>
              ))}
              <Link href="/meetings" className="mt-3 inline-block text-sm font-medium text-primary underline">Browse all meetings</Link>
            </section>
          </div>
        )}
    </div>
  );
}
