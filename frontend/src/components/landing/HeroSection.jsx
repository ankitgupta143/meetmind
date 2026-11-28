import ProductPreview from "./ProductPreview";
import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";

export default function HeroSection() {
  return (
    <section className="relative border-b border-white/10 py-12 sm:py-20 lg:py-24">
      <div className="motion-stagger mx-auto grid max-w-7xl items-center gap-8 px-4 sm:gap-12 sm:px-6 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0">
          <h1 className="text-balance text-4xl font-semibold leading-[1.06] tracking-[-0.05em] text-foreground sm:text-6xl xl:text-7xl">
            Turn meetings into <span className="text-primary">clear next steps.</span>
          </h1>

          <p className="mt-5 max-w-lg text-base leading-relaxed text-muted-foreground sm:mt-6 sm:text-lg">
            Upload a recording. Get a searchable transcript, a recap, and action items you can share.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              href="/register"
              className="motion-press group inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Get started free
              <ArrowRight className="size-4 shrink-0 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="#how-it-works"
              className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
            >
              See how it works
              <ArrowDown className="size-4 shrink-0 text-primary" />
            </Link>
          </div>
        </div>

        <ProductPreview />
      </div>
    </section>
  );
}
