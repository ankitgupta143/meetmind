import { ArrowUpRight, Check, Hash, Sparkles } from "lucide-react";

export default function SlackRecapPreview() {
  return (
    <section aria-labelledby="share-recap-heading" className="motion-scroll py-14 sm:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16">
        <div className="min-w-0">
          <h2 id="share-recap-heading" className="max-w-lg text-balance text-3xl font-semibold tracking-tight sm:text-5xl">
            Share the recap in Slack
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed text-muted-foreground">
            Once you’ve reviewed the recap, post it to your connected Slack channel so everyone can see the decisions,
            who owns each action item, and when it’s due.
          </p>
          <a href="#how-it-works" className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">
            See the workflow
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </div>

        <div className="min-w-0 rounded-3xl border border-border bg-gradient-to-br from-primary/20 via-card to-muted p-3 sm:p-6">
          <figure className="overflow-hidden rounded-2xl border border-border bg-card text-card-foreground shadow-lg">
            <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted px-4 py-3 text-sm sm:px-5">
              <span className="flex items-center gap-2 font-semibold">
                <Hash aria-hidden="true" className="size-4 text-primary" />
                product-launch
              </span>
              <span className="text-xs text-muted-foreground">Example Slack post</span>
            </figcaption>
            <div className="flex items-start gap-3 px-4 py-5 sm:px-5">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <Sparkles aria-hidden="true" className="size-4" />
              </span>
              <div className="min-w-0 flex-1 space-y-3 text-sm leading-relaxed">
                <div>
                  <p className="text-xs font-semibold text-muted-foreground">MeetMind</p>
                  <h3 className="mt-1 text-base font-semibold">Product launch sync</h3>
                  <p className="mt-1 text-muted-foreground">
                    The first beta will include 20 existing customers before the broader launch.
                  </p>
                </div>
                <div className="rounded-xl border border-border bg-muted p-3">
                  <p className="flex items-center gap-2 font-semibold">
                    <Check aria-hidden="true" className="size-4 shrink-0 text-primary" />
                    Send the revised launch plan
                  </p>
                  <p className="mt-1 text-muted-foreground">Jordan Lee · Due Friday</p>
                </div>
              </div>
            </div>
          </figure>
        </div>
      </div>
    </section>
  );
}
