"use client";

import * as React from "react";
import { motion, useReducedMotion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

/**
 * Shared Swiss International easing curve — crisp, confident, zero bounce.
 */
export const SWISS_EASE = [0.22, 1, 0.36, 1] as const;

export type RevealPreset =
  | "reveal-up"
  | "reveal-fade"
  | "reveal-left"
  | "reveal-right";

/**
 * Scroll-direction hook with threshold hysteresis to avoid jitter/flicker.
 */
export function useScrollDirection(threshold = 12) {
  const [direction, setDirection] = React.useState<"up" | "down">("up");
  const [scrolled, setScrolled] = React.useState(false);

  React.useEffect(() => {
    let lastY = window.scrollY;
    let ticking = false;

    const update = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      const delta = y - lastY;
      if (Math.abs(delta) >= threshold) {
        setDirection(delta > 0 && y > 64 ? "down" : "up");
        lastY = y;
      }
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);

  return { direction, scrolled };
}

function getOffset(preset: RevealPreset): { x: number; y: number } {
  switch (preset) {
    case "reveal-left":
      return { x: -24, y: 0 };
    case "reveal-right":
      return { x: 24, y: 0 };
    case "reveal-fade":
      return { x: 0, y: 0 };
    case "reveal-up":
    default:
      return { x: 0, y: 22 };
  }
}

interface RevealProps {
  children: React.ReactNode;
  preset?: RevealPreset;
  delay?: number;
  duration?: number;
  className?: string;
  /** Viewport visibility threshold. Uses "some" by default so tall sections never stay invisible. */
  amount?: "some" | "all" | number;
}

/**
 * Bidirectional scroll reveal — replays smoothly when scrolling BOTH down and up.
 */
export function Reveal({
  children,
  preset = "reveal-up",
  delay = 0,
  duration = 0.58,
  className,
  amount = "some",
}: RevealProps) {
  const reduced = useReducedMotion();
  const offset = getOffset(preset);

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x: offset.x, y: offset.y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: false, amount, margin: "-24px 0px -24px 0px" }}
      transition={{ duration, delay, ease: SWISS_EASE }}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGroupProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
  amount?: "some" | "all" | number;
}

/**
 * Bidirectional staggered container (`stagger-children`).
 */
export function StaggerGroup({
  children,
  className,
  stagger = 0.06,
  delayChildren = 0.02,
  amount = "some",
}: StaggerGroupProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  const containerVariants: Variants = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: stagger,
        delayChildren,
      },
    },
  };

  return (
    <motion.div
      className={className}
      variants={containerVariants}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount, margin: "-20px 0px -20px 0px" }}
    >
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  offsetY = 20,
}: {
  children: React.ReactNode;
  className?: string;
  offsetY?: number;
}) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: offsetY },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.54, ease: SWISS_EASE },
    },
  };

  return (
    <motion.div className={className} variants={itemVariants}>
      {children}
    </motion.div>
  );
}

interface ImageRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}

/**
 * Bidirectional image reveal (`image-reveal`) using subtle clip-path & scale settle.
 */
export function ImageReveal({
  children,
  className,
  delay = 0.04,
}: ImageRevealProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={cn("overflow-hidden", className)}
      initial={{
        opacity: 0.15,
        clipPath: "inset(6% 0% 0% 0%)",
        scale: 1.03,
      }}
      whileInView={{
        opacity: 1,
        clipPath: "inset(0% 0% 0% 0%)",
        scale: 1,
      }}
      viewport={{ once: false, amount: "some", margin: "-20px 0px -20px 0px" }}
      transition={{ duration: 0.7, delay, ease: SWISS_EASE }}
    >
      {children}
    </motion.div>
  );
}
