import Link from "next/link";
import { AudioLines } from "lucide-react";

export default function PolicyPage({ title, sections }) {
  return (
    <main className="mx-auto max-w-3xl px-5 py-10 text-foreground sm:px-10">
      <Link href="/" className="inline-flex items-center gap-2 text-xl font-semibold">
        <AudioLines className="text-primary" /> MeetMind
      </Link>
      <article className="my-10">
        <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">{title}</h1>
        {sections.map(([heading, body]) => (
          <section className="mt-8" key={heading}>
            <h2 className="text-lg font-semibold">{heading}</h2>
            <p className="mt-2 leading-7 text-muted-foreground">{body}</p>
          </section>
        ))}
      </article>
      <nav aria-label="Legal and account links" className="flex flex-wrap gap-6 border-t pt-6 text-primary underline underline-offset-4">
        <Link href="/terms">Terms of Use</Link>
        <Link href="/privacy">Privacy Policy</Link>
        <Link href="/register">Register</Link>
      </nav>
    </main>
  );
}
