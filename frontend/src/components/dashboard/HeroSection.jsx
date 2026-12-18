"use client";

import RecordingDesk from "../art/RecordingDesk";
import Scene from "../art/Scene";
import Link from "next/link";
import { Upload, Search } from "lucide-react";
import { useUploadModal } from "@/context/UploadModalContext";
import { useAuth } from "@/context/AuthContext";

export default function HeroSection({ stats }) {
  const { setOpen } = useUploadModal();
  const { user } = useAuth();
  const name = user?.firstName || user?.name?.split(" ")[0];
  const today = new Date().toLocaleDateString("en-US", {
    weekday: "long", day: "numeric", month: "long",
  });

  return (
    <section className="desk-banner">
      <div>
        <p className="text-sm font-medium text-primary">{today}</p>
        <h1 className="mt-3">{name ? `${name}’s meetings` : "Your meetings"}</h1>
        <p className="mt-4 max-w-prose text-sm leading-relaxed text-muted-foreground">
          {stats?.totalMeetings
            ? "Review recent conversations, decisions and outstanding tasks."
            : "Upload a recording to get a transcript, a recap and a list of follow-ups."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button className="desk-action bg-primary text-primary-foreground" onClick={() => setOpen(true)}>
            <Upload size={16} /> Upload meeting
          </button>
          <Link href="/meetings" className="desk-action border border-border bg-card">
            <Search size={16} /> Browse meetings
          </Link>
        </div>
      </div>
      <Scene name="recording-desk"><RecordingDesk /></Scene>
    </section>
  );
}
