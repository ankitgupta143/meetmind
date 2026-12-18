"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, MessageSquare, Pin, Star } from "lucide-react";

const categories = {
  all: "Overview", tasks: "Tasks", pinned: "Pinned", favorites: "Favorites", chats: "Chats",
};

function Collection({ title, count, onExpand, children }) {
  return (
    <section className="rounded-2xl border bg-card px-4 sm:px-6">
      <div className="flex items-center justify-between gap-3 py-4">
        <h3 className="text-lg font-semibold">{title}</h3>
        {onExpand && <button onClick={onExpand} className="text-sm font-medium text-primary">View all ({count})</button>}
      </div>
      {children}
    </section>
  );
}

export default function WorkspaceGrid({ collections, onToggleFavorite, onTogglePin, onToggleActionItem }) {
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const matches = (...values) => values.some(value => String(value ?? "").toLowerCase().includes(query));
  const tasks = collections.actionItems.filter(item =>
    matches(item.title, item.description, item.meetingTitle, item.assignee, item.priority)
  ).sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed"));
  const pending = tasks.filter(item => item.status !== "completed");
  const list = [...new Map([...(collections.recentMeetings ?? []), ...collections.favoriteMeetings, ...collections.pinnedMeetings]
    .filter(item => matches(item.title, item.participants, item.date)).map(item => [item.id, item])).values()];
  const pinned = list.filter(item => item.isPinned);
  const favorites = list.filter(item => item.isFavorite);
  const chats = collections.savedConversations.filter(item => matches(item.title, item.lastMessage, item.meta));
  const overview = tab === "all";
  const rows = { tasks, pinned, favorites, chats };
  const meetings = overview
    ? [...pinned, ...favorites.filter(item => !item.isPinned), ...list.filter(item => !item.isPinned && !item.isFavorite)]
    : tab === "pinned" ? pinned : tab === "favorites" ? favorites : [];
  const compact = overview && !query && !expanded;
  const shownTasks = overview && !query ? pending.slice(0, 4) : tasks;
  const empty = overview ? !meetings.length && !shownTasks.length && !chats.length : !rows[tab].length;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Workspace views" className="flex flex-wrap gap-1">
          {Object.entries(categories).map(([id, label]) => (
            <button key={id} aria-label={id === "all" ? label : label + " " + rows[id].length} aria-pressed={tab === id} onClick={() => setTab(id)}
              className="min-h-10 rounded-lg px-3 text-sm font-medium hover:bg-accent aria-pressed:bg-primary aria-pressed:text-primary-foreground">
              {label}{id !== "all" && <span className="ml-2 tabular-nums">{rows[id].length}</span>}
            </button>
          ))}
        </div>
        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
          placeholder="Filter saved work" aria-label="Filter saved work"
          className="min-h-11 w-full rounded-lg border border-input bg-card px-3 text-sm sm:w-56" />
      </div>
      {empty && (
        <div className="rounded-xl border border-dashed p-6 text-sm">
          {query ? <>No matches in this view. <button className="text-primary underline" onClick={() => setSearch("")}>Clear filter</button></>
            : tab === "chats" ? <Link href="/ai-assistant" className="text-primary underline">Start a conversation</Link>
            : overview && tasks.length ? <button onClick={() => setTab("tasks")}>All caught up. View completed tasks →</button>
            : <><p>{tab === "tasks" ? "No tasks yet." : "Pin or star a meeting to keep it here."}</p>
              <Link className="mt-2 inline-block text-primary underline" href="/meetings">Browse meetings</Link></>}
        </div>
      )}
      {(overview || tab === "tasks") && shownTasks.length > 0 && (
        <Collection title={overview && !query ? "Open tasks" : "Tasks"} count={tasks.length}
          onExpand={overview && shownTasks.length < tasks.length ? () => setTab("tasks") : null}>
          {shownTasks.map(item => {
            const done = item.status === "completed";
            const id = item.itemId ?? item.itemIndex;
            return (
              <div key={item.meetingId + ":" + id} className="flex items-start gap-3 border-t py-4 text-sm">
                <input type="checkbox" checked={done} aria-label={item.title}
                  className="mt-0.5 size-5 shrink-0 accent-primary"
                  onChange={() => onToggleActionItem(item.meetingId, id, item.status)} />
                <div className="min-w-0 flex-1">
                  <p className={done ? "text-muted-foreground line-through" : "font-semibold"}>{item.title}</p>
                  {item.description && <p className="mt-1 text-muted-foreground">{item.description}</p>}
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground">
                    <Link href={`/meetings/${item.meetingId}?tab=action-items`} className="text-primary hover:underline">{item.meetingTitle}</Link>
                    {item.assignee && <span>{item.assignee}</span>}
                    {item.dueDate && <span>Due {new Date(item.dueDate).toLocaleDateString()}</span>}
                    {item.priority && <span className="capitalize">{item.priority} priority</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </Collection>
      )}
      {meetings.length > 0 && (
        <Collection title={overview ? "Saved and recent meetings" : categories[tab]} count={meetings.length}
          onExpand={compact && meetings.length > 5 ? () => setExpanded(true) : null}>
          {(compact ? meetings.slice(0, 5) : meetings).map(item => (
            <div key={item.id} className="flex items-center gap-2 border-t py-3 text-sm">
              <Link className="min-w-0 flex-1 hover:text-primary" href={`/meetings/${item.id}`}>
                <strong className="font-semibold">{item.title}</strong>
                <p className="mt-1 text-muted-foreground">{[item.date, item.duration, item.participants, item.status].filter(Boolean).join(" · ")}</p>
              </Link>
              {[[Pin, item.isPinned, "Pin", onTogglePin], [Star, item.isFavorite, "Favorite", onToggleFavorite]].map(([Icon, selected, label, toggle]) => (
                <button key={label} aria-label={label + " " + item.title} aria-pressed={!!selected}
                  onClick={() => toggle(item.id, item.title)}
                  className="grid size-10 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-accent aria-pressed:text-primary">
                  <Icon size={18} fill={selected ? "currentColor" : "none"} />
                </button>
              ))}
            </div>
          ))}
        </Collection>
      )}
      {(overview || tab === "chats") && chats.length > 0 && (
        <Collection title="Recent chats" count={chats.length}
          onExpand={overview && !query && chats.length > 3 ? () => setTab("chats") : null}>
          {(overview && !query ? chats.slice(0, 3) : chats).map(chat => (
            <Link key={chat.id} href={`/ai-assistant?id=${chat.id}`} onClick={() => {
              try {
                localStorage.setItem("meetmind_active_chat_id", chat.id);
                sessionStorage.removeItem("meetmind_force_new_chat");
                sessionStorage.removeItem("meetmind_prefill_prompt");
              } catch {}
            }} className="flex items-center gap-3 border-t py-4 text-sm hover:text-primary">
              <MessageSquare size={18} />
              <div className="min-w-0 flex-1">
                <strong className="font-semibold">{chat.title}</strong>
                <p className="truncate text-muted-foreground">{chat.lastMessage || chat.meta}</p>
              </div>
              <ArrowUpRight size={16} />
            </Link>
          ))}
        </Collection>
      )}
    </section>
  );
}
