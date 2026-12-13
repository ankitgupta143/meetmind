import Link from "next/link";
import { navLinks } from "./constants";

export default function Footer() {
  return (
    <footer>
      <Link className="brand" href="/">MeetMind</Link>
      {navLinks.map(label => (
        <a key={label} href={"#" + label.toLowerCase().replaceAll(" ", "-")}>{label}</a>
      ))}
      <Link href="/terms">Terms</Link>
      <Link href="/privacy">Privacy</Link>
      <Link href="/login">Sign in</Link>
    </footer>
  );
}
