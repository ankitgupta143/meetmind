import { Bot, Quote } from "lucide-react";

export default function AIShowcase() {
  return (
    <section className="motion-scroll border-y border-border bg-card py-14 sm:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-7 px-4 sm:gap-10 sm:px-6 lg:grid-cols-2 lg:gap-12">
        <div className="min-w-0">
          <h2 className="max-w-lg text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
            Find the answer in the meeting
          </h2>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
            Ask what was decided or who took an action item. When the assistant cites a transcript excerpt, open the
            source to check what was said before sharing the follow-up.
          </p>
        </div>

        <figure className="min-w-0 rounded-3xl border border-border bg-gradient-to-br from-primary/15 to-muted p-3 sm:p-5">
          <div className="space-y-4 rounded-2xl border border-border bg-card p-4 text-sm text-card-foreground shadow-lg sm:p-5">
            <figcaption className="flex items-center gap-2 font-semibold">
              <Bot aria-hidden="true" className="size-5 text-primary" />
              Meeting assistant example
            </figcaption>
            <p className="rounded-xl bg-muted p-3 font-medium">Who agreed to send the revised launch plan?</p>
            <p className="leading-relaxed">Jordan Lee agreed to send it by Friday.</p>
            <blockquote className="flex items-start gap-2 rounded-xl border border-border p-3 text-muted-foreground">
              <Quote aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
              <div>
                <p className="font-semibold text-primary">Product launch sync · 04:28</p>
                <p className="mt-1">“I’ll send the revised launch plan by Friday.”</p>
              </div>
            </blockquote>
          </div>
        </figure>
      </div>
    </section>
  );
}
