"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import Scene from "../art/Scene";
import AuthArtwork from "./AuthArtwork";

const panels = {
  "/login": ["login", "Pick up where the conversation left off"],
  "/register": ["registration", "Your first meeting starts here"],
  "/forgot-password": ["recovery", "A link back to your workspace"],
  "/reset-password": ["reset", "Keep your meeting notes private"],
  "/verify-email": ["verification", "One last step before your first meeting"],
  "/auth/callback": ["callback", "Your meetings, all in one place"],
};

export default function AuthSidePanel() {
  const panel = panels[usePathname()];
  if (!panel) return null;
  const [name, title] = panel;
  return (
    <aside className="account-art">
      <Scene key={name} name={name}>
        {name === "registration" ? (
          <>
            <Image src="/meeting-tour/register.webp" alt="A new teammate joining a video call"
              fill priority unoptimized />
            <div className="welcome-message" aria-hidden="true">
              <svg width="36" height="24" viewBox="0 0 36 24">
                {[8, 16, 22, 12, 18, 10, 6].map((height, index) => (
                  <rect key={index} x={2 + index * 5} y={12 - height / 2} width="3" height={height}
                    rx="1.5" fill="currentColor" style={{ animationDelay: index * -0.21 + "s" }} />
                ))}
              </svg>
              Welcome to the team!
            </div>
          </>
        ) : <AuthArtwork name={name} />}
      </Scene>
      <p>{title}</p>
    </aside>
  );
}
