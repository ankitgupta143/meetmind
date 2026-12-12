import { NOTIFICATION_FILTERS } from "./notification.constant";

export default function NotificationFilters({ activeFilter, onChange }) {
  return (
    <div className="flex gap-2 border-b border-white/[0.08] px-5 py-2.5">
      {NOTIFICATION_FILTERS.map((filter) => {
        const isActive = activeFilter === filter.value;
        return (
          <button
            aria-pressed={isActive}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${
              isActive
                ? "border border-primary/40 bg-primary/15 text-primary"
                : "border border-transparent text-muted-foreground hover:bg-surface-hover hover:text-foreground"
            }`}
            key={filter.value}
            onClick={() => onChange(filter.value)}
            type="button"
          >
            {filter.label}
          </button>
        );
      })}
    </div>
  );
}
