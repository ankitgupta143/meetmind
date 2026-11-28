"use client";

import { useEffect, useRef } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useMotionValue,
  useMotionTemplate,
  useInView,
  useReducedMotion,
  animate,
} from "framer-motion";
import { cn } from "@/lib/utils";

export const MOTION_EASE = [0.16, 1, 0.3, 1];
export const SPRING_SNAPPY = { type: "spring", stiffness: 420, damping: 30, mass: 0.8 };
export const SPRING_GENTLE = { type: "spring", stiffness: 260, damping: 24, mass: 0.9 };
export const SPRING_BOUNCY = { type: "spring", stiffness: 500, damping: 22 };

/**
 * Top viewport scroll progress indicator (Linear / Vercel style).
 */
export function ScrollProgressBar({ className }) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 280,
    damping: 32,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className={cn(
        "pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2px] origin-left bg-gradient-to-r from-indigo-500 via-violet-400 to-cyan-400 shadow-[0_0_12px_rgba(99,102,241,0.8)]",
        className
      )}
    />
  );
}

/**
 * Kinetic word-by-word masked headline reveal for hero titles.
 */
export function WordReveal({
  text,
  className,
  delay = 0,
  stagger = 0.045,
}) {
  const words = String(text).split(" ");
  return (
    <span className={cn("inline", className)}>
      {words.map((word, index) => (
        <span
          key={`${word}-${index}`}
          className="inline-block overflow-hidden align-bottom pb-[0.06em]"
        >
          <motion.span
            className="inline-block"
            initial={{ y: "105%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{
              duration: 0.55,
              delay: delay + index * stagger,
              ease: MOTION_EASE,
            }}
          >
            {word}
            {index < words.length - 1 ? "\u00A0" : ""}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/**
 * Scroll-triggered or mount-triggered directional reveal.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  duration = 0.5,
  y = 18,
  x = 0,
  scale = 1,
  mode = "scroll",
  amount = 0.15,
  as = "div",
  ...props
}) {
  const Component = motion[as] || motion.div;
  const initial = { opacity: 0, y, x, scale };
  const target = { opacity: 1, y: 0, x: 0, scale: 1 };

  if (mode === "mount") {
    return (
      <Component
        initial={initial}
        animate={target}
        transition={{ duration, delay, ease: MOTION_EASE }}
        className={className}
        {...props}
      >
        {children}
      </Component>
    );
  }

  return (
    <Component
      initial={initial}
      whileInView={target}
      viewport={{ once: true, amount }}
      transition={{ duration, delay, ease: MOTION_EASE }}
      className={className}
      {...props}
    >
      {children}
    </Component>
  );
}

/**
 * Staggered container + child items (supports mount or scroll reveal).
 */
export function StaggerGroup({
  children,
  className,
  stagger = 0.055,
  delay = 0,
  mode = "scroll",
  amount = 0.12,
  as = "div",
  ...props
}) {
  const Component = motion[as] || motion.div;
  const containerVariants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: stagger,
        delayChildren: delay,
      },
    },
  };

  if (mode === "mount") {
    return (
      <Component
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className={className}
        {...props}
      >
        {children}
      </Component>
    );
  }

  return (
    <Component
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount }}
      className={className}
      {...props}
    >
      {children}
    </Component>
  );
}

export function StaggerItem({
  children,
  className,
  y = 14,
  scale = 0.985,
  as = "div",
  ...props
}) {
  const Component = motion[as] || motion.div;
  const itemVariants = {
    hidden: { opacity: 0, y, scale },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: { duration: 0.42, ease: MOTION_EASE },
    },
  };

  return (
    <Component variants={itemVariants} className={className} {...props}>
      {children}
    </Component>
  );
}

/**
 * Pointer-tracking spotlight card inspired by Linear / Raycast.
 * Uses MotionValues so hover tracking runs with zero React re-renders.
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = "rgba(129, 140, 248, 0.14)",
  hoverLift = true,
  as = "div",
  onMouseMove,
  ...props
}) {
  const Component = motion[as] || motion.div;
  const mouseX = useMotionValue(-300);
  const mouseY = useMotionValue(-300);
  const shouldReduceMotion = useReducedMotion();

  const background = useMotionTemplate`radial-gradient(380px circle at ${mouseX}px ${mouseY}px, ${spotlightColor}, transparent 75%)`;

  const handleMouseMove = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    mouseX.set(event.clientX - rect.left);
    mouseY.set(event.clientY - rect.top);
    onMouseMove?.(event);
  };

  return (
    <Component
      onMouseMove={handleMouseMove}
      whileHover={hoverLift && !shouldReduceMotion ? { y: -3 } : undefined}
      transition={SPRING_SNAPPY}
      className={cn("group relative overflow-hidden", className)}
      {...props}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background }}
      />
      {children}
    </Component>
  );
}

/**
 * Smooth spring count-up for numeric KPI values (e.g. "42", "98%", "12h", "1,240").
 * Gracefully renders non-numeric strings (e.g. "Ready") with a subtle fade.
 */
export function AnimatedNumber({ value, className, duration = 0.85 }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const shouldReduceMotion = useReducedMotion();

  const raw = String(value ?? "");
  const match = raw.match(/^([^0-9.-]*)(-?[\d,]+(?:\.\d+)?)(.*)$/);
  const numericTarget = match ? Number(match[2].replaceAll(",", "")) : null;
  const hasCommas = match ? match[2].includes(",") : false;
  const decimals = match && match[2].includes(".") ? match[2].split(".")[1].length : 0;
  const prefix = match ? match[1] || "" : "";
  const suffix = match ? match[3] || "" : "";

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    if (numericTarget === null || !Number.isFinite(numericTarget)) {
      node.textContent = raw;
      return;
    }

    if (shouldReduceMotion || !inView) {
      node.textContent = raw;
      return;
    }

    const controls = animate(0, numericTarget, {
      duration,
      ease: MOTION_EASE,
      onUpdate: (latest) => {
        const formatted =
          decimals > 0
            ? latest.toFixed(decimals)
            : Math.round(latest).toString();
        const withCommas = hasCommas
          ? Number(formatted).toLocaleString("en-US", {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals,
            })
          : formatted;
        node.textContent = `${prefix}${withCommas}${suffix}`;
      },
    });

    return () => controls.stop();
  }, [raw, numericTarget, hasCommas, decimals, prefix, suffix, duration, inView, shouldReduceMotion]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {raw}
    </span>
  );
}

/**
 * Gentle organic floating container for badges, icons, and ambient hero elements.
 */
export function FloatingElement({
  children,
  className,
  amplitude = 6,
  duration = 4.5,
  delay = 0,
}) {
  const shouldReduceMotion = useReducedMotion();

  if (shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      animate={{ y: [-amplitude, amplitude, -amplitude] }}
      transition={{
        duration,
        delay,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Live audio equalizer micro-bars driven by Framer Motion.
 */
export function LiveEqualizer({
  active = true,
  className,
  barClassName = "bg-indigo-400",
  bars = 4,
}) {
  const shouldReduceMotion = useReducedMotion();
  const heights = [
    ["30%", "90%", "45%", "75%", "30%"],
    ["55%", "25%", "95%", "40%", "55%"],
    ["80%", "40%", "25%", "90%", "80%"],
    ["35%", "75%", "55%", "25%", "35%"],
  ];

  return (
    <span className={cn("inline-flex items-end gap-[2px] h-3.5", className)} aria-hidden="true">
      {Array.from({ length: bars }).map((_, idx) => (
        <motion.span
          key={idx}
          className={cn("w-0.5 rounded-full", barClassName)}
          animate={
            active && !shouldReduceMotion
              ? { height: heights[idx % heights.length] }
              : { height: ["45%", "45%"] }
          }
          transition={
            active && !shouldReduceMotion
              ? {
                  duration: 1.1 + (idx % 3) * 0.18,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
              : { duration: 0.2 }
          }
        />
      ))}
    </span>
  );
}
