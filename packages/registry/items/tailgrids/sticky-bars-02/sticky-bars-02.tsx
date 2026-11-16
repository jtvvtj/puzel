export interface StickyBars02Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function StickyBars02({ text = "Sign up", className }: StickyBars02Props) {
  return (
    <section className={className ? "border-b border-[#DFE4EA] bg-white dark:border-[#374151] dark:bg-[#111928] " + className : "border-b border-[#DFE4EA] bg-white dark:border-[#374151] dark:bg-[#111928]"}>
      <div className="py-4 pl-7 pr-5">
        <div className="flex items-center justify-between gap-5">
          <div className="flex flex-wrap items-center gap-5 md:flex-nowrap">
            <a href="#">
              <img
                src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/logo/logo.svg"
                alt="logo"
                className="dark:hidden"
              />
              {" "}
              <img
                src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/logo/logo-white.svg"
                alt="logo"
                className="hidden dark:inline-block"
              />
            </a>
            {" "}
            <span className="hidden h-8 w-px bg-[#DFE4EA] md:inline-block dark:bg-white/10" />
            <p className="text-base font-medium text-[#637381] dark:text-[#9CA3AF]">
              500+ Tailwind CSS&nbsp;UI Components, Blocks and Templates Collections
            </p>
          </div>
          <div className="flex gap-3">
            <a
              href="#"
              className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-lg bg-[#3758F9] px-5 py-2 font-medium text-white duration-200 hover:bg-[#3758F9]/90"
            >
              {text}
            </a>
            {" "}
            <button className="flex h-10 w-[40px] items-center justify-center rounded-lg bg-[#F3F4F6] text-[#9CA3AF] duration-200 hover:bg-[#E5E7EB] hover:text-[#111928] dark:bg-white/5 dark:hover:bg-white/10 dark:hover:text-white">
              <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <g clipPath="url(#clip0_2386_77)">
                  <path
                    d="M1.14288 1.14285L8.00003 8M8.00003 8L14.8572 14.8571M8.00003 8L14.8572 1.14285M8.00003 8L1.14288 14.8571"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
                <defs>
                  <clipPath id="clip0_2386_77"><rect width="16" height="16" fill="white" /></clipPath>
                </defs>
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
