"use client";

import SmoothButton from "@reg/smoothui/smooth-button/smooth-button";
import { motion, useReducedMotion } from "motion/react";

const SPRING = {
  bounce: 0.1,
  duration: 0.25,
  type: "spring" as const,
};

export interface CtaBannerProps {
  title?: string;
  description?: string;
  buttonText?: string;
}

export function CtaBanner({
  title = "Start building today",
  description = "Install any component with a single command.",
  buttonText = "Get Started →",
}: CtaBannerProps = {}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <section aria-labelledby="cta-banner-heading">
      <div className="px-6 py-12">
        <motion.div
          className="mx-auto max-w-4xl overflow-hidden rounded-2xl border bg-gradient-to-r from-primary/5 via-background to-primary/5 p-8 md:p-12"
          initial={
            shouldReduceMotion ? { opacity: 1 } : { opacity: 0, scale: 0.97 }
          }
          transition={shouldReduceMotion ? { duration: 0 } : SPRING}
          viewport={{ once: true }}
          whileInView={
            shouldReduceMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }
          }
        >
          <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
            <div>
              <h2
                className="font-bold text-xl md:text-2xl"
                id="cta-banner-heading"
              >
                {title}
              </h2>
              <p className="mt-1 text-foreground/70 text-sm md:text-base">
                {description}
              </p>
            </div>
            <SmoothButton variant="candy">{buttonText}</SmoothButton>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export default CtaBanner;
