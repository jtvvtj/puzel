import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface Portfolios01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Portfolios01({ text = "All Projects", className }: Portfolios01Props) {
  return (
    <AlpineScope className={className ? "contents " + className : "contents"}>
      <section
        data-x-data={"\n        {\n          showCards: 'all',\n          activeClasses: 'bg-[#3758F9] text-white',\n          inactiveClasses: 'text-[#637381] dark:text-[#9CA3AF] hover:bg-[#3758F9] hover:text-white',\n        }\n      "}
        className="pb-12 pt-20 lg:pb-[90px] lg:pt-[120px] dark:bg-[#111928]"
      >
        <div className="container mx-auto px-4">
          <div className="-mx-4 flex flex-wrap">
            <div className="w-full px-4">
              <div className="mx-auto mb-[60px] max-w-[510px] text-center">
                <span className="mb-2 block text-lg font-semibold text-[#3758F9]">Our Portfolio</span>
                <h2 className="mb-3 text-3xl font-bold leading-[1.208] text-[#111928] sm:text-4xl md:text-[40px]">
                  Our Recent Projects
                </h2>
                <p className="text-base text-[#637381] dark:text-[#9CA3AF]">
                  There are many variations of passages of Lorem Ipsum available but the majority have suffered alteration in some form.
                </p>
              </div>
            </div>
          </div>
          <div className="-mx-4 flex flex-wrap justify-center">
            <div className="w-full px-4">
              <ul className="mb-12 flex flex-wrap justify-center space-x-1">
                <li className="mb-1">
                  <button
                    data-x-click="showCards = 'all' "
                    data-x-class="showCards == 'all' ? activeClasses : inactiveClasses"
                    className="inline-block rounded-lg px-5 py-2 text-center text-base font-semibold transition md:py-3 lg:px-8"
                  >
                    {text}
                  </button>
                </li>
                <li className="mb-1">
                  <button
                    data-x-click="showCards = 'branding' "
                    data-x-class="showCards == 'branding' ? activeClasses : inactiveClasses"
                    className="inline-block rounded-lg px-5 py-2 text-center text-base font-semibold transition md:py-3 lg:px-8"
                  >
                    Branding
                  </button>
                </li>
                <li className="mb-1">
                  <button
                    data-x-click="showCards = 'design' "
                    data-x-class="showCards == 'design' ? activeClasses : inactiveClasses"
                    className="inline-block rounded-lg px-5 py-2 text-center text-base font-semibold transition md:py-3 lg:px-8"
                  >
                    Design
                  </button>
                </li>
                <li className="mb-1">
                  <button
                    data-x-click="showCards = 'marketing' "
                    data-x-class="showCards == 'marketing' ? activeClasses : inactiveClasses"
                    className="inline-block rounded-lg px-5 py-2 text-center text-base font-semibold transition md:py-3 lg:px-8"
                  >
                    Marketing
                  </button>
                </li>
                <li className="mb-1">
                  <button
                    data-x-click="showCards = 'development' "
                    data-x-class="showCards == 'development' ? activeClasses : inactiveClasses"
                    className="inline-block rounded-lg px-5 py-2 text-center text-base font-semibold transition md:py-3 lg:px-8"
                  >
                    Development
                  </button>
                </li>
              </ul>
            </div>
          </div>
          <div className="-mx-4 flex flex-wrap">
            <div
              data-x-class="showCards == 'all' || 'branding' ? 'block' : 'hidden'"
              className="w-full px-4 md:w-1/2 xl:w-1/3"
            >
              <div className="relative mb-12">
                <div className="overflow-hidden rounded-[10px]">
                  <img
                    src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/marketing/images/portfolio/portfolio-01/image-01.jpg"
                    alt="portfolio"
                    className="w-full"
                  />
                </div>
                <div className="relative z-10 mx-7 -mt-20 rounded-lg bg-white px-3 py-[34px] text-center shadow-[0px_4px_30px_0px_rgba(0,0,0,0.08)] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]">
                  <span className="mb-2 block text-sm font-medium text-[#3758F9]">Branding</span>
                  <h3 className="mb-5 text-xl font-bold text-[#111928] dark:text-white">
                    Branding Design
                  </h3>
                  <a
                    href="#"
                    className="inline-block rounded-md border border-[#DFE4EA] px-7 py-[10px] text-sm font-medium text-[#637381] transition hover:border-[#3758F9] hover:bg-[#3758F9] hover:text-white dark:border-[#374151] dark:text-[#9CA3AF]"
                  >
                    View Details
                  </a>
                </div>
              </div>
            </div>
            <div
              data-x-class="showCards == 'all' || 'marketing' ? 'block' : 'hidden'"
              className="w-full px-4 md:w-1/2 xl:w-1/3"
            >
              <div className="relative mb-12">
                <div className="overflow-hidden rounded-[10px]">
                  <img
                    src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/marketing/images/portfolio/portfolio-01/image-02.jpg"
                    alt="portfolio"
                    className="w-full"
                  />
                </div>
                <div className="relative z-10 mx-7 -mt-20 rounded-lg bg-white px-3 py-[34px] text-center shadow-[0px_4px_30px_0px_rgba(0,0,0,0.08)] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]">
                  <span className="mb-2 block text-sm font-medium text-[#3758F9]">Marketing</span>
                  <h3 className="mb-5 text-xl font-bold text-[#111928] dark:text-white">
                    Best Marketing tips
                  </h3>
                  <a
                    href="#"
                    className="inline-block rounded-md border border-[#DFE4EA] px-7 py-[10px] text-sm font-medium text-[#637381] transition hover:border-[#3758F9] hover:bg-[#3758F9] hover:text-white dark:border-[#374151] dark:text-[#9CA3AF]"
                  >
                    View Details
                  </a>
                </div>
              </div>
            </div>
            <div
              data-x-class="showCards == 'all' || 'development' ? 'block' : 'hidden'"
              className="w-full px-4 md:w-1/2 xl:w-1/3"
            >
              <div className="relative mb-12">
                <div className="overflow-hidden rounded-[10px]">
                  <img
                    src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/marketing/images/portfolio/portfolio-01/image-03.jpg"
                    alt="portfolio"
                    className="w-full"
                  />
                </div>
                <div className="relative z-10 mx-7 -mt-20 rounded-lg bg-white px-3 py-[34px] text-center shadow-[0px_4px_30px_0px_rgba(0,0,0,0.08)] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]">
                  <span className="mb-2 block text-sm font-medium text-[#3758F9]">Development</span>
                  <h3 className="mb-5 text-xl font-bold text-[#111928] dark:text-white">
                    Web Design Trend
                  </h3>
                  <a
                    href="#"
                    className="inline-block rounded-md border border-[#DFE4EA] px-7 py-[10px] text-sm font-medium text-[#637381] transition hover:border-[#3758F9] hover:bg-[#3758F9] hover:text-white dark:border-[#374151] dark:text-[#9CA3AF]"
                  >
                    View Details
                  </a>
                </div>
              </div>
            </div>
            <div
              data-x-class="showCards == 'all' || 'design' ? 'block' : 'hidden'"
              className="w-full px-4 md:w-1/2 xl:w-1/3"
            >
              <div className="relative mb-12">
                <div className="overflow-hidden rounded-[10px]">
                  <img
                    src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/marketing/images/portfolio/portfolio-01/image-04.jpg"
                    alt="portfolio"
                    className="w-full"
                  />
                </div>
                <div className="relative z-10 mx-7 -mt-20 rounded-lg bg-white px-3 py-[34px] text-center shadow-[0px_4px_30px_0px_rgba(0,0,0,0.08)] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]">
                  <span className="mb-2 block text-sm font-medium text-[#3758F9]">Design</span>
                  <h3 className="mb-5 text-xl font-bold text-[#111928] dark:text-white">
                    Business Card Design
                  </h3>
                  <a
                    href="#"
                    className="inline-block rounded-md border border-[#DFE4EA] px-7 py-[10px] text-sm font-medium text-[#637381] transition hover:border-[#3758F9] hover:bg-[#3758F9] hover:text-white dark:border-[#374151] dark:text-[#9CA3AF]"
                  >
                    View Details
                  </a>
                </div>
              </div>
            </div>
            <div
              data-x-class="showCards == 'all' || 'marketing' ? 'block' : 'hidden'"
              className="w-full px-4 md:w-1/2 xl:w-1/3"
            >
              <div className="relative mb-12">
                <div className="overflow-hidden rounded-[10px]">
                  <img
                    src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/marketing/images/portfolio/portfolio-01/image-05.jpg"
                    alt="portfolio"
                    className="w-full"
                  />
                </div>
                <div className="relative z-10 mx-7 -mt-20 rounded-lg bg-white px-3 py-[34px] text-center shadow-[0px_4px_30px_0px_rgba(0,0,0,0.08)] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]">
                  <span className="mb-2 block text-sm font-medium text-[#3758F9]">Marketing</span>
                  <h3 className="mb-5 text-xl font-bold text-[#111928] dark:text-white">
                    Digital marketing
                  </h3>
                  <a
                    href="#"
                    className="inline-block rounded-md border border-[#DFE4EA] px-7 py-[10px] text-sm font-medium text-[#637381] transition hover:border-[#3758F9] hover:bg-[#3758F9] hover:text-white dark:border-[#374151] dark:text-[#9CA3AF]"
                  >
                    View Details
                  </a>
                </div>
              </div>
            </div>
            <div
              data-x-class="showCards == 'all' || 'branding' ? 'block' : 'hidden'"
              className="w-full px-4 md:w-1/2 xl:w-1/3"
            >
              <div className="relative mb-12">
                <div className="overflow-hidden rounded-[10px]">
                  <img
                    src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/marketing/images/portfolio/portfolio-01/image-06.jpg"
                    alt="portfolio"
                    className="w-full"
                  />
                </div>
                <div className="relative z-10 mx-7 -mt-20 rounded-lg bg-white px-3 py-[34px] text-center shadow-[0px_4px_30px_0px_rgba(0,0,0,0.08)] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]">
                  <span className="mb-2 block text-sm font-medium text-[#3758F9]">Branding</span>
                  <h3 className="mb-5 text-xl font-bold text-[#111928] dark:text-white">
                    Creative Agency
                  </h3>
                  <a
                    href="#"
                    className="inline-block rounded-md border border-[#DFE4EA] px-7 py-[10px] text-sm font-medium text-[#637381] transition hover:border-[#3758F9] hover:bg-[#3758F9] hover:text-white dark:border-[#374151] dark:text-[#9CA3AF]"
                  >
                    View Details
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </AlpineScope>
  )
}
