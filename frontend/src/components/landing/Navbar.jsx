"use client";

import Link from "next/link";
import { useState } from "react";
import { AudioLines, Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { navLinks } from "./constants";

export function EntryLink() {
  const { user } = useAuth();
  const ready = user?.onboardingCompleted;
  return (
    <Link className="entry" href={!user ? "/register" : ready ? "/dashboard" : "/onboarding"}>
      {!user ? "Get started free" : ready ? "Dashboard" : "Continue setup"}
    </Link>
  );
}

export default function Navbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  return (
    <header onKeyDown={event => {
      if (event.key === "Escape") setOpen(false);
    }}>
      <nav aria-label="Main">
        <Link className="brand" href="/"><AudioLines aria-hidden />MeetMind</Link>
        <button className="menu" aria-label="Navigation" aria-expanded={open}
          aria-controls="home-links" onClick={() => setOpen(!open)}>
          {open ? <X /> : <Menu />}
        </button>
        <div id="home-links" data-open={open}>
          {navLinks.map(label => (
            <a key={label} href={"#" + label.toLowerCase().replaceAll(" ", "-")}
              onClick={() => setOpen(false)}>{label}</a>
          ))}
          {!user && <Link href="/login">Log in</Link>}
        </div>
        <EntryLink />
      </nav>
    </header>
  );
}
