import { ArrowRight } from "lucide-react";
import { EntryLink } from "./Navbar";
import ProductPreview from "./ProductPreview";

export default function HeroSection() {
  return (
    <section className="hero split">
      <div>
        <h1>Who promised<br />what, by when?</h1>
        <p>Upload a meeting recording. MeetMind drafts a recap with decisions, owners and deadlines you can check against the transcript.</p>
        <div className="actions">
          <EntryLink />
          <a href="#how-it-works">How it works <ArrowRight size={16} /></a>
        </div>
      </div>
      <ProductPreview />
    </section>
  );
}
