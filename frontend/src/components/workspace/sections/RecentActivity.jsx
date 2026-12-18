"use client";

import { Activity } from "lucide-react";
import ActivityCard from "../cards/ActivityCard";

export default function RecentActivity({ activities = [] }) {
  return (
    <section>
      <div className="flex items-center gap-2.5">
        <div className="flex size-9 items-center justify-center rounded-lg bg-accent text-primary">
          <Activity size={18} />
        </div>
        <div>
          <h2 className="font-semibold">Latest changes</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Recordings, chats and open tasks.
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {activities.length === 0 ? (
          <p className="py-4 text-sm text-muted-foreground">
            No activity recorded yet. Upload a meeting or chat with AI to see events here.
          </p>
        ) : (
          activities.map((activity) => (
            <ActivityCard key={activity.id || activity.title} activity={activity} />
          ))
        )}
      </div>
    </section>
  );
}
