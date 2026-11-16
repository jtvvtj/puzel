export interface ButtonGroups01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonGroups01({ text = "Button Text", className }: ButtonGroups01Props) {
  return (
    <section className={className ? "pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928] " + className : "pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="flex justify-center">
          <div className="inline-flex items-center overflow-hidden rounded-lg border border-[#DFE4EA] dark:border-[#374151]">
            <button className="border-r border-[#DFE4EA] px-4 py-3 text-base font-medium text-[#111928] last-of-type:border-r-0 hover:bg-[#F3F4F6] hover:text-[#3758F9] dark:border-[#374151] dark:text-white">
              {text}
            </button>
            {" "}
            <button className="border-r border-[#DFE4EA] px-4 py-3 text-base font-medium text-[#111928] last-of-type:border-r-0 hover:bg-[#F3F4F6] hover:text-[#3758F9] dark:border-[#374151] dark:text-white">
              Button Text
            </button>
            {" "}
            <button className="border-r border-[#DFE4EA] px-4 py-3 text-base font-medium text-[#111928] last-of-type:border-r-0 hover:bg-[#F3F4F6] hover:text-[#3758F9] dark:border-[#374151] dark:text-white">
              Button Text
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
