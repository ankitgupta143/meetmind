import Link from "next/link";
import { AudioLines } from "lucide-react";
import AuthSidePanel from "./AuthSidePanel";

export default function AuthLayout({ children }) {
  return (
    <main className="account-shell">
      <div className="account-frame">
        <div className="account-form motion-enter">
          <Link href="/" className="inline-flex items-center gap-2 text-xl font-semibold">
            <AudioLines className="text-primary" /> MeetMind
          </Link>
          {children}
        </div>
        <AuthSidePanel />
      </div>
    </main>
  );
}
