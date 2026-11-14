"use client"

// next
import Link from "./next-link"

// third-party
import { motion, Variants } from "motion/react"

// assets
import { ArrowRight, ArrowUp, Heart } from "lucide-react"

export default function Footer20() {
  const containerVariants: Variants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
        delayChildren: 0.1,
      },
    },
  }

  const itemVariants: Variants = {
    hidden: { opacity: 0, y: 40, filter: "blur(10px)" },
    visible: {
      opacity: 1,
      y: 0,
      filter: "blur(0px)",
      transition: { duration: 0.8, ease: [0.22, 1, 0.36, 1] },
    },
  }

  const scrollToTop = () => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  return (
    <footer className="dark relative z-10 overflow-hidden border-t border-white/5 bg-[#05080E] pt-12 pb-8 text-white sm:pt-16 md:pt-24">
      {/* Background Enhancements */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,#000_10%,transparent_100%)] bg-[size:4rem_4rem]"></div>
      <div className="absolute top-0 left-1/2 -z-10 h-[2px] w-3/4 -translate-x-1/2 bg-gradient-to-r from-transparent via-sky-400/60 to-transparent"></div>
      <div className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[300px] w-[800px] -translate-x-1/2 rounded-[100%] bg-sky-500/15 blur-[120px]"></div>

      <div className="relative z-10 container mx-auto px-4 md:px-6">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          className="mb-20 grid grid-cols-2 gap-12 md:grid-cols-5 lg:gap-16 xl:gap-24"
        >
          {/* Brand & Mission */}
          <motion.div
            variants={itemVariants}
            className="col-span-2 flex flex-col justify-between"
          >
            <div>
              <Link
                href="/"
                className="mb-8 inline-flex items-center gap-4 transition-transform hover:scale-105"
              >
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-gradient-to-br from-sky-500 via-sky-400 to-cyan-400 shadow-[0_0_30px_rgba(56,189,248,0.4)]">
                  <span className="text-2xl font-black text-slate-950">G</span>
                </div>
                <span className="bg-gradient-to-r from-white to-slate-300 bg-clip-text text-4xl font-black tracking-tighter text-transparent">
                  Growlivo.
                </span>
              </Link>
              <p className="mb-10 max-w-sm text-lg leading-relaxed font-light text-slate-400">
                The autonomous AI Search Intelligence & Generative Engine
                Optimization platform. Dominate Google AI Overviews, Perplexity,
                and ChatGPT with real-time citation radar.
              </p>
            </div>

            <div className="mt-auto flex items-center gap-5">
              {[
                {
                  id: "facebook",
                  name: "Facebook",
                  href: "https://facebook.com",
                  icon: (
                    <svg
                      className="relative z-10 h-5 w-5 transition-transform group-hover:scale-110"
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                    </svg>
                  ),
                },
                {
                  id: "instagram",
                  name: "Instagram",
                  href: "https://instagram.com",
                  icon: (
                    <svg
                      className="relative z-10 h-5 w-5 transition-transform group-hover:scale-110"
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                  ),
                },
                {
                  id: "x",
                  name: "X (Twitter)",
                  href: "https://x.com",
                  icon: (
                    <svg
                      className="relative z-10 h-5 w-5 transition-transform group-hover:scale-110"
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                    >
                      <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
                    </svg>
                  ),
                },
                {
                  id: "linkedin",
                  name: "LinkedIn",
                  href: "https://linkedin.com",
                  icon: (
                    <svg
                      className="relative z-10 h-5 w-5 transition-transform group-hover:scale-110"
                      xmlns="http://www.w3.org/2000/svg"
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                      <rect width="4" height="12" x="2" y="9" />
                      <circle cx="4" cy="4" r="2" />
                    </svg>
                  ),
                },
              ].map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.name}
                  title={item.name}
                  className="group relative flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-white/10 bg-white/[0.03] text-slate-400 shadow-xl transition-all hover:border-sky-500/50 hover:text-white"
                >
                  <span className="absolute inset-0 translate-y-full bg-gradient-to-t from-sky-500/30 to-transparent transition-transform duration-300 group-hover:translate-y-0"></span>
                  {item.icon}
                </a>
              ))}
            </div>
          </motion.div>

          {/* Columns */}
          <motion.div variants={itemVariants}>
            <h4 className="mb-8 bg-gradient-to-r from-white to-slate-400 bg-clip-text text-lg font-bold tracking-wide text-transparent uppercase">
              Platform
            </h4>
            <ul className="space-y-5 text-base font-medium text-slate-400">
              {[
                { name: "Features", href: "/features" },
                { name: "Pricing Plans", href: "/pricing" },
                { name: "AI Overview Radar", href: "/seo-research" },
                { name: "Download Apps", href: "/download" },
                { name: "Start Free Audit", href: "/signup" },
              ].map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="group flex items-center transition-colors hover:text-sky-400"
                  >
                    {item.name}{" "}
                    <ArrowRight className="ml-2 h-4 w-4 -translate-x-3 text-sky-400 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.div variants={itemVariants}>
            <h4 className="mb-8 bg-gradient-to-r from-white to-slate-400 bg-clip-text text-lg font-bold tracking-wide text-transparent uppercase">
              Company
            </h4>
            <ul className="space-y-5 text-base font-medium text-slate-400">
              <li>
                <Link
                  href="/contact"
                  className="group flex items-center transition-colors hover:text-sky-400"
                >
                  About Us{" "}
                  <ArrowRight className="ml-2 h-4 w-4 -translate-x-3 text-sky-400 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="group flex items-center transition-colors hover:text-sky-400"
                >
                  Sign In{" "}
                  <ArrowRight className="ml-2 h-4 w-4 -translate-x-3 text-sky-400 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="group flex items-center transition-colors hover:text-sky-400"
                >
                  Contact Sales{" "}
                  <ArrowRight className="ml-2 h-4 w-4 -translate-x-3 text-sky-400 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                </Link>
              </li>
            </ul>
          </motion.div>

          <motion.div variants={itemVariants}>
            <h4 className="mb-8 bg-gradient-to-r from-white to-slate-400 bg-clip-text text-lg font-bold tracking-wide text-transparent uppercase">
              Support
            </h4>
            <ul className="space-y-5 text-base font-medium text-slate-400">
              {[{ name: "Contact Support", href: "/contact" }].map((item) => (
                <li key={item.name}>
                  <Link
                    href={item.href}
                    className="group flex items-center transition-colors hover:text-sky-400"
                  >
                    {item.name}{" "}
                    <ArrowRight className="ml-2 h-4 w-4 -translate-x-3 text-sky-400 opacity-0 transition-all group-hover:translate-x-0 group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>

        {/* Horizon Light Accent Beam */}
        <div className="relative mt-16 mb-6 flex items-center justify-center md:mt-24">
          <div className="h-px w-full bg-gradient-to-r from-transparent via-white/10 to-transparent" />
          <div className="absolute h-[2px] w-2/5 max-w-lg bg-gradient-to-r from-transparent via-sky-400/80 to-transparent shadow-[0_0_20px_rgba(56,189,248,0.7)]" />
          <div className="pointer-events-none absolute -top-8 h-16 w-1/3 rounded-full bg-sky-500/20 blur-2xl" />
        </div>

        {/* Massive Brand Typography with Atmospheric Sky Glow */}
        <div className="relative flex items-center justify-center overflow-hidden py-4 select-none">
          {/* Ambient backdrop glow */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 mx-auto h-40 w-3/4 max-w-4xl rounded-full bg-gradient-to-t from-sky-500/20 via-sky-400/5 to-transparent blur-3xl" />
          <span className="pointer-events-none bg-gradient-to-b from-white/30 via-sky-100/15 to-sky-400/5 bg-clip-text text-[11.5vw] leading-[0.82] font-black tracking-tight text-transparent select-none sm:text-[11vw] md:text-[10vw] lg:text-[9.5vw] xl:text-[8.8vw]">
            GROWLIVO
          </span>
        </div>

        {/* Premium Floating Glassmorphic Utility Dock */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, delay: 0.15 }}
          className="relative z-20 mx-auto -mt-4 max-w-5xl rounded-2xl border border-white/10 bg-[#070B13]/90 p-3 shadow-[0_20px_50px_rgba(0,0,0,0.7),0_0_30px_rgba(56,189,248,0.08)] backdrop-blur-2xl sm:p-4 md:-mt-6 md:px-7 md:py-4"
        >
          <div className="flex flex-col items-center justify-between gap-4 md:flex-row md:gap-0">
            {/* Live Telemetry / Radar Status Badge */}
            <div className="flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/[0.08] px-3.5 py-1.5 text-xs font-semibold text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500"></span>
              </span>
              <span>All Systems Operational</span>
              <span className="text-emerald-500/40">•</span>
              <span className="font-mono text-[10px] tracking-wider text-emerald-400/90">
                RADAR v4.2
              </span>
            </div>

            {/* Centered Navigation Pills */}
            <div className="flex flex-wrap items-center justify-center gap-1 text-xs font-medium text-slate-300 sm:gap-2">
              <Link
                href="/"
                className="rounded-lg px-3 py-1.5 transition-all hover:bg-white/[0.07] hover:text-white"
              >
                Home
              </Link>
              <Link
                href="/login"
                className="rounded-lg px-3 py-1.5 transition-all hover:bg-white/[0.07] hover:text-white"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="rounded-lg px-3 py-1.5 font-semibold text-sky-400 transition-all hover:bg-white/[0.07] hover:text-sky-300"
              >
                Sign Up
              </Link>
            </div>

            {/* Back to Top Interactive Button */}
            <button
              onClick={scrollToTop}
              className="group flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 shadow-sm transition-all hover:border-sky-400/40 hover:bg-sky-500/15 hover:text-white hover:shadow-[0_0_15px_rgba(56,189,248,0.25)] active:scale-95"
            >
              <span>Back to top</span>
              <div className="flex h-5 w-5 items-center justify-center rounded-lg bg-sky-400/15 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:bg-sky-400/25">
                <ArrowUp className="h-3 w-3 text-sky-400" />
              </div>
            </button>
          </div>
        </motion.div>

        {/* Bottom Sub-row: Copyright & Credit */}
        <div className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-white/[0.04] pt-6 text-xs text-slate-500 md:flex-row">
          <p className="text-center font-medium md:text-left">
            &copy; {new Date().getFullYear()} Growlivo Inc. All rights reserved.
            Autonomous AI Search Intelligence &amp; Generative Engine
            Optimization.
          </p>
          <div className="flex items-center gap-2 font-medium text-slate-500">
            <span>Built for Search &amp; Growth Teams</span>
            <span className="text-slate-700">•</span>
            <span className="flex items-center gap-1.5">
              Crafted with{" "}
              <Heart className="inline-block h-3 w-3 fill-rose-500 text-rose-500" />{" "}
              by{" "}
              <span className="font-semibold text-slate-400 transition-colors hover:text-sky-400">
                UIable
              </span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  )
}

export { Footer20 }
