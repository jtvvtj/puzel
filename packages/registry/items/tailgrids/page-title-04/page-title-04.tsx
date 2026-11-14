export interface PageTitle04Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function PageTitle04({ text = "Hey Devid Wisedom 👋", className }: PageTitle04Props) {
  return (
    <section className={className ? "bg-white py-[70px] dark:bg-[#111928] " + className : "bg-white py-[70px] dark:bg-[#111928]"}>
      <div className="mx-auto px-4 sm:container">
        <div className="flex items-center border-b border-[#DFE4EA] pb-6 dark:border-[#374151]">
          <div className="mr-[18px] h-[44px] w-full max-w-[44px] overflow-hidden rounded-xl">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/page-title/image.png"
              alt="page title"
              className="h-full w-full object-cover object-center"
            />
          </div>
          <div>
            <h4 className="mb-1 text-sm font-semibold text-[#111928] dark:text-white">{text}</h4>
            <p className="text-sm font-medium text-[#637381] dark:text-[#9CA3AF]">
              Lorem ipsum dolor sit amet, consectetur adipiscing elit ante.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
