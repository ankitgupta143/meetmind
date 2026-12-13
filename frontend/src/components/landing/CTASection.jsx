import Image from "next/image";
import { EntryLink } from "./Navbar";

export default function CTASection() {
  return (
    <section className="closing">
      <div>
        <h2>Get notes from your last meeting</h2>
        <EntryLink />
      </div>
      <Image src="/meeting-tour/team.webp" width={621} height={621} unoptimized alt="" />
    </section>
  );
}
