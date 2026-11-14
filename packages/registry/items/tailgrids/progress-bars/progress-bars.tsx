export interface ProgressBarsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ProgressBars({ text = "50%", className }: ProgressBarsProps) {
  return (
    <section className={className ? "pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928] " + className : "pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="-mx-4 flex flex-wrap justify-between">
          <div className="mb-10 w-full px-4 lg:w-5/12">
            <div className="mb-8">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-1/2 rounded-2xl bg-[#3758F9]" />
              </div>
            </div>
            <div className="mb-8">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-[75%] rounded-2xl bg-[#3758F9]" />
              </div>
            </div>
            <div className="mb-8">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-[90%] rounded-2xl bg-[#3758F9]" />
              </div>
            </div>
          </div>
          <div className="mb-10 w-full px-4 lg:w-5/12">
            <div className="mb-12">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-1/2 rounded-2xl bg-[#3758F9]">
                  <span className="absolute -right-4 bottom-full mb-2 rounded-xs bg-[#3758F9] px-3.5 py-1 text-sm text-white">
                    <span className="absolute bottom-[-2px] left-1/2 -z-10 h-2 w-2 -translate-x-1/2 rotate-45 rounded-xs bg-[#3758F9]" />
                    {" "}
                    {text}
                  </span>
                </div>
              </div>
            </div>
            <div className="mb-12">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-[75%] rounded-2xl bg-[#3758F9]">
                  <span className="absolute -right-4 bottom-full mb-2 rounded-xs bg-[#3758F9] px-3.5 py-1 text-sm text-white">
                    <span className="absolute bottom-[-2px] left-1/2 -z-10 h-2 w-2 -translate-x-1/2 rotate-45 rounded-xs bg-[#3758F9]" />
                    {" "}75%
                  </span>
                </div>
              </div>
            </div>
            <div className="mb-12">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-[90%] rounded-2xl bg-[#3758F9]">
                  <span className="absolute -right-4 bottom-full mb-2 rounded-xs bg-[#3758F9] px-3.5 py-1 text-sm text-white">
                    <span className="absolute bottom-[-2px] left-1/2 -z-10 h-2 w-2 -translate-x-1/2 rotate-45 rounded-xs bg-[#3758F9]" />
                    {" "}90%
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="mb-10 w-full px-4 lg:w-5/12">
            <div className="mb-8">
              <div className="relative h-4 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 flex h-full w-1/2 items-center justify-center rounded-2xl bg-[#3758F9] text-xs font-semibold text-white">
                  50%
                </div>
              </div>
            </div>
            <div className="mb-8">
              <div className="relative h-4 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 flex h-full w-[75%] items-center justify-center rounded-2xl bg-[#3758F9] text-xs font-semibold text-white">
                  75%
                </div>
              </div>
            </div>
            <div className="mb-8">
              <div className="relative h-4 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 flex h-full w-[90%] items-center justify-center rounded-2xl bg-[#3758F9] text-xs font-semibold text-white">
                  90%
                </div>
              </div>
            </div>
          </div>
          <div className="mb-10 w-full px-4 lg:w-5/12">
            <div className="mb-8">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-1/2 rounded-2xl bg-[#3758F9]" />
              </div>
            </div>
            <div className="mb-8">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-[75%] rounded-2xl bg-[#22AD5C]" />
              </div>
            </div>
            <div className="mb-8">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-[90%] rounded-2xl bg-[#FBBF24]" />
              </div>
            </div>
            <div className="mb-8">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-[63%] rounded-2xl bg-[#F23030]" />
              </div>
            </div>
            <div className="mb-8">
              <div className="relative h-2.5 w-full rounded-2xl bg-[#DFE4EA] dark:bg-[#374151]">
                <div className="absolute left-0 top-0 h-full w-[45%] rounded-2xl bg-[#01A9DB]" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
