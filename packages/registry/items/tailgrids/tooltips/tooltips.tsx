export interface TooltipsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Tooltips({ text = "Tooltip on bottom", className }: TooltipsProps) {
  return (
    <section className={className ? "bg-[#F3F4F6] pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928] " + className : "bg-[#F3F4F6] pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928]"}>
      <div className="container mx-auto px-4 py-12">
        <div className="-mx-4 flex flex-wrap justify-center">
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#3758F9] px-[18px] py-2 text-base font-medium text-white">
                  Tooltip on top
                </button>
                <div className="absolute bottom-full left-1/2 z-20 mb-3 -translate-x-1/2 whitespace-nowrap rounded-[5px] bg-[#111928] px-3 py-2 text-sm font-medium text-white opacity-0 group-hover:opacity-100 dark:bg-[#1F2A37]">
                  <span className="absolute bottom-[-3px] left-1/2 -z-10 h-2 w-2 -translate-x-1/2 rotate-45 rounded-xs bg-[#111928] dark:bg-[#1F2A37]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#3758F9] px-[18px] py-2 text-base font-medium text-white">
                  Tooltip on right
                </button>
                <div className="absolute left-full top-1/2 z-20 ml-3 -translate-y-1/2 whitespace-nowrap rounded-[5px] bg-[#111928] px-3 py-2 text-sm font-medium text-white opacity-0 group-hover:opacity-100 dark:bg-[#1F2A37]">
                  <span className="absolute left-[-3px] top-1/2 -z-10 h-2 w-2 -translate-y-1/2 rotate-45 rounded-xs bg-[#111928] dark:bg-[#1F2A37]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#3758F9] px-[18px] py-2 text-base font-medium text-white">
                  {text}
                </button>
                <div className="absolute left-1/2 top-full z-20 mt-3 -translate-x-1/2 whitespace-nowrap rounded-[5px] bg-[#111928] px-3 py-2 text-sm font-medium text-white opacity-0 group-hover:opacity-100 dark:bg-[#1F2A37]">
                  <span className="absolute left-1/2 top-[-3px] -z-10 h-2 w-2 -translate-x-1/2 rotate-45 rounded-xs bg-[#111928] dark:bg-[#1F2A37]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14 text-right sm:text-left">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#3758F9] px-[18px] py-2 text-base font-medium text-white">
                  Tooltip on left
                </button>
                <div className="absolute right-full top-1/2 z-20 mr-3 -translate-y-1/2 whitespace-nowrap rounded-[5px] bg-[#111928] px-3 py-2 text-sm font-medium text-white opacity-0 group-hover:opacity-100 dark:bg-[#1F2A37]">
                  <span className="absolute right-[-3px] top-1/2 -z-10 h-2 w-2 -translate-y-1/2 rotate-45 rounded-xs bg-[#111928] dark:bg-[#1F2A37]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 py-12">
        <div className="-mx-4 flex flex-wrap justify-center">
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#3758F9] px-[18px] py-2 text-base font-medium text-white">
                  Tooltip on top
                </button>
                <div className="absolute bottom-full left-1/2 z-20 mb-3 -translate-x-1/2 whitespace-nowrap rounded-[5px] bg-white px-3 py-2 text-sm font-medium text-[#111928] opacity-0 shadow-lg group-hover:opacity-100 dark:bg-[#1F2A37] dark:text-white dark:shadow-none">
                  <span className="absolute -bottom-1 left-1/2 -z-10 h-2 w-2 -translate-x-1/2 rotate-45 bg-white dark:bg-[#1F2A37]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#3758F9] px-[18px] py-2 text-base font-medium text-white">
                  Tooltip on right
                </button>
                <div className="absolute left-full top-1/2 z-20 ml-3 -translate-y-1/2 whitespace-nowrap rounded-[5px] bg-white px-3 py-2 text-sm font-medium text-[#111928] opacity-0 shadow-lg group-hover:opacity-100 dark:bg-[#1F2A37] dark:text-white dark:shadow-none">
                  <span className="absolute -left-1 top-1/2 -z-10 h-2 w-2 -translate-y-1/2 rotate-45 bg-white dark:bg-[#1F2A37]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#3758F9] px-[18px] py-2 text-base font-medium text-white">
                  Tooltip on bottom
                </button>
                <div className="absolute left-1/2 top-full z-20 mt-3 -translate-x-1/2 whitespace-nowrap rounded-[5px] bg-white px-3 py-2 text-sm font-medium text-[#111928] opacity-0 shadow-lg group-hover:opacity-100 dark:bg-[#1F2A37] dark:text-white dark:shadow-none">
                  <span className="absolute -top-1 left-1/2 -z-10 h-2 w-2 -translate-x-1/2 rotate-45 bg-white dark:bg-[#1F2A37]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14 text-right sm:text-left">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#3758F9] px-[18px] py-2 text-base font-medium text-white">
                  Tooltip on left
                </button>
                <div className="absolute right-full top-1/2 z-20 mr-3 -translate-y-1/2 whitespace-nowrap rounded-[5px] bg-white px-3 py-2 text-sm font-medium text-[#111928] opacity-0 shadow-lg group-hover:opacity-100 dark:bg-[#1F2A37] dark:text-white dark:shadow-none">
                  <span className="absolute -right-1 top-1/2 -z-10 h-2 w-2 -translate-y-1/2 rotate-45 bg-white dark:bg-[#1F2A37]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 py-12">
        <div className="-mx-4 flex flex-wrap justify-center">
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#111928] px-[18px] py-2 text-base font-medium text-white dark:bg-[#1F2A37]">
                  Tooltip on top
                </button>
                <div className="absolute bottom-full left-1/2 z-20 mb-3 -translate-x-1/2 whitespace-nowrap rounded-[5px] bg-[#3758F9] px-3 py-2 text-sm font-medium text-white opacity-0 group-hover:opacity-100">
                  <span className="absolute bottom-[-3px] left-1/2 -z-10 h-2 w-2 -translate-x-1/2 rotate-45 rounded-xs bg-[#3758F9]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#111928] px-[18px] py-2 text-base font-medium text-white dark:bg-[#1F2A37]">
                  Tooltip on right
                </button>
                <div className="absolute left-full top-1/2 z-20 ml-3 -translate-y-1/2 whitespace-nowrap rounded-[5px] bg-[#3758F9] px-3 py-2 text-sm font-medium text-white opacity-0 group-hover:opacity-100">
                  <span className="absolute left-[-3px] top-1/2 -z-10 h-2 w-2 -translate-y-1/2 rotate-45 rounded-xs bg-[#3758F9]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#111928] px-[18px] py-2 text-base font-medium text-white dark:bg-[#1F2A37]">
                  Tooltip on bottom
                </button>
                <div className="absolute left-1/2 top-full z-20 mt-3 -translate-x-1/2 whitespace-nowrap rounded-[5px] bg-[#3758F9] px-3 py-2 text-sm font-medium text-white opacity-0 group-hover:opacity-100">
                  <span className="absolute left-1/2 top-[-3px] -z-10 h-2 w-2 -translate-x-1/2 rotate-45 rounded-xs bg-[#3758F9]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
          <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
            <div className="mb-14 text-right sm:text-left">
              <div className="group relative inline-block">
                <button className="inline-flex rounded-sm bg-[#111928] px-[18px] py-2 text-base font-medium text-white dark:bg-[#1F2A37]">
                  Tooltip on left
                </button>
                <div className="absolute right-full top-1/2 z-20 mr-3 -translate-y-1/2 whitespace-nowrap rounded-[5px] bg-[#3758F9] px-3 py-2 text-sm font-medium text-white opacity-0 group-hover:opacity-100">
                  <span className="absolute right-[-3px] top-1/2 -z-10 h-2 w-2 -translate-y-1/2 rotate-45 rounded-xs bg-[#3758F9]" />
                  {" "}Tooltip Text
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
