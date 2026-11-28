const filters = [
  { label: "All", value: "all" },
  { label: "Meetings", value: "meeting" },
  { label: "Transcripts", value: "transcript" },
  { label: "Action Items", value: "action" },
  { label: "Decisions", value: "decision" },
  { label: "Speakers", value: "speaker" },
];

export default function SearchFilters({
  active,
  onChange,
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {filters.map((filter) => (
        <button
          key={filter.value}
          type="button"
          aria-pressed={active === filter.value}
          onClick={() => onChange(filter.value)}
          className={`min-h-11 rounded-xl px-3 py-2 sm:min-h-0 sm:px-4 text-xs font-semibold capitalize transition cursor-pointer ${
            active === filter.value
              ? "border border-indigo-300/20 bg-indigo-300/10 text-indigo-100"
              : "border border-border bg-surface-raised text-muted-foreground hover:bg-surface-hover hover:text-foreground"
          }`}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}
