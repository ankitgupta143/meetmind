import Link from "next/link";
import { CheckCircle2, MessageSquare, Video, ArrowUpRight } from "lucide-react";

const icons = { meeting: Video, chat: MessageSquare, task: CheckCircle2 };

export default function ActivityCard({ activity }) {
  const Icon = icons[activity.type] || Video;
  const content = <>
    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary"><Icon size={18} /></span>
    <span className="min-w-0 flex-1">
      <span className="block truncate font-medium">{activity.title}</span>
      <span className="block truncate text-sm text-muted-foreground">
        {[activity.time, activity.meta].filter(Boolean).join(" · ")}
      </span>
    </span>
    {activity.link && <ArrowUpRight size={17} className="shrink-0 text-muted-foreground" />}
  </>;
  const style = "flex items-center gap-3 rounded-xl border bg-background p-3";
  return activity.link
    ? <Link href={activity.link} className={style + " hover:bg-accent"}>{content}</Link>
    : <div className={style}>{content}</div>;
}
