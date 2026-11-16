export interface CallToActions01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CallToActions01({ text = "Get started with", className }: CallToActions01Props) {
  return (
    <section className={className ? "bg-white py-20 lg:py-[120px] dark:bg-[#111928] " + className : "bg-white py-20 lg:py-[120px] dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="relative z-10 overflow-hidden rounded-sm bg-[#3758F9] px-8 py-12 md:p-[70px]">
          <div className="-mx-4 flex flex-wrap items-center">
            <div className="w-full px-4 lg:w-1/2">
              <span className="mb-4 block text-base font-medium text-white">
                Find Your Next Dream App
              </span>
              <h2 className="mb-6 text-3xl font-bold leading-tight text-white sm:mb-8 sm:text-[40px]/[48px] lg:mb-0">
                <span className="min-[400px]:block">{text}</span>
                {" "}
                <span>our free trial</span>
              </h2>
            </div>
            <div className="w-full px-4 lg:w-1/2">
              <div className="flex flex-wrap lg:justify-end">
                <a
                  href="#"
                  className="hover:bg-shadow-1 my-1 mr-4 inline-flex rounded-md bg-white px-7 py-3 text-base font-medium text-[#3758F9] transition"
                >
                  Get Pro Version
                </a>
                {" "}
                <a
                  href="#"
                  className="my-1 inline-flex rounded-md bg-[#13C296] px-7 py-3 text-base font-medium text-white transition hover:bg-[#13C296]/90"
                >
                  Start Free Trial
                </a>
              </div>
            </div>
          </div>
          <div>
            <span className="absolute left-0 top-0 z-[-1]">
              <svg
                width="189"
                height="162"
                viewBox="0 0 189 162"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <ellipse
                  cx="16"
                  cy="-16.5"
                  rx="173"
                  ry="178.5"
                  transform="rotate(180 16 -16.5)"
                  fill="url(#paint0_linear)"
                />
                <defs>
                  <linearGradient
                    id="paint0_linear"
                    x1="-157"
                    y1="-107.754"
                    x2="98.5011"
                    y2="-106.425"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="white" stopOpacity="0.07" />
                    <stop offset="1" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
            {" "}
            <span className="absolute bottom-0 right-0 z-[-1]">
              <svg
                width="191"
                height="208"
                viewBox="0 0 191 208"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <ellipse cx="173" cy="178.5" rx="173" ry="178.5" fill="url(#paint0_linear)" />
                <defs>
                  <linearGradient
                    id="paint0_linear"
                    x1="-3.27832e-05"
                    y1="87.2457"
                    x2="255.501"
                    y2="88.5747"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop stopColor="white" stopOpacity="0.07" />
                    <stop offset="1" stopColor="white" stopOpacity="0" />
                  </linearGradient>
                </defs>
              </svg>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
