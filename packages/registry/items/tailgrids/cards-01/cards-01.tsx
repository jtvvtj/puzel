export interface Cards01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Cards01({ text = "Creative Card Component designs graphic elements", className }: Cards01Props) {
  return (
    <section className={className ? "bg-[#F3F4F6] pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928] " + className : "bg-[#F3F4F6] pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="-mx-4 flex flex-wrap">
          <div className="w-full px-4 md:w-1/2 xl:w-1/3">
            <div className="mb-10 overflow-hidden rounded-lg bg-white shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] duration-300 hover:shadow-[0px_4px_12px_0px_rgba(13,10,44,0.06)] dark:bg-[#1F2A37] dark:shadow-[0px_1px_3px_rgba(0,0,0,0.12)] dark:hover:shadow-[0px_4px_12px_0px_rgba(13,10,44,0.06)]">
              <img
                src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/cards/card-01/image-01.jpg"
                alt="image"
                className="w-full"
              />
              <div className="p-8 text-center sm:p-9 md:p-7 xl:p-9">
                <h3>
                  <a
                    href="#"
                    className="mb-4 block text-xl font-semibold text-[#111928] hover:text-[#3758F9] sm:text-[22px] md:text-xl lg:text-[22px] xl:text-xl 2xl:text-[22px] dark:text-white"
                  >
                    50+ Best creative website themes & templates
                  </a>
                </h3>
                <p className="mb-7 text-base leading-relaxed text-[#637381] dark:text-[#9CA3AF]">
                  Lorem ipsum dolor sit amet pretium consectetur adipiscing elit. Lorem consectetur adipiscing elit.
                </p>
                <a
                  href="#"
                  className="inline-block rounded-full border border-[#E5E7EB] px-7 py-2 text-base font-medium text-[#637381] transition hover:border-[#3758F9] hover:bg-[#3758F9] hover:text-white dark:border-[#374151] dark:text-[#9CA3AF]"
                >
                  View Details
                </a>
              </div>
            </div>
          </div>
          <div className="w-full px-4 md:w-1/2 xl:w-1/3">
            <div className="mb-10 overflow-hidden rounded-lg bg-white shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] duration-300 hover:shadow-[0px_4px_12px_0px_rgba(13,10,44,0.06)] dark:bg-[#1F2A37] dark:shadow-[0px_1px_3px_rgba(0,0,0,0.12)] dark:hover:shadow-[0px_4px_12px_0px_rgba(13,10,44,0.06)]">
              <img
                src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/cards/card-01/image-02.jpg"
                alt="image"
                className="w-full"
              />
              <div className="p-8 text-center sm:p-9 md:p-7 xl:p-9">
                <h3>
                  <a
                    href="#"
                    className="mb-4 block text-xl font-semibold text-[#111928] hover:text-[#3758F9] sm:text-[22px] md:text-xl lg:text-[22px] xl:text-xl 2xl:text-[22px] dark:text-white"
                  >
                    The ultimate UX and UI guide to card design
                  </a>
                </h3>
                <p className="mb-7 text-base leading-relaxed text-[#637381]">
                  Lorem ipsum dolor sit amet pretium consectetur adipiscing elit. Lorem consectetur adipiscing elit.
                </p>
                <a
                  href="#"
                  className="inline-block rounded-full border border-[#E5E7EB] px-7 py-2 text-base font-medium text-[#637381] transition hover:border-[#3758F9] hover:bg-[#3758F9] hover:text-white dark:border-[#374151] dark:text-[#9CA3AF]"
                >
                  View Details
                </a>
              </div>
            </div>
          </div>
          <div className="w-full px-4 md:w-1/2 xl:w-1/3">
            <div className="mb-10 overflow-hidden rounded-lg bg-white shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] duration-300 hover:shadow-[0px_4px_12px_0px_rgba(13,10,44,0.06)] dark:bg-[#1F2A37] dark:shadow-[0px_1px_3px_rgba(0,0,0,0.12)] dark:hover:shadow-[0px_4px_12px_0px_rgba(13,10,44,0.06)]">
              <img
                src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/application/images/cards/card-01/image-03.jpg"
                alt="image"
                className="w-full"
              />
              <div className="p-8 text-center sm:p-9 md:p-7 xl:p-9">
                <h3>
                  <a
                    href="#"
                    className="mb-4 block text-xl font-semibold text-[#111928] hover:text-[#3758F9] sm:text-[22px] md:text-xl lg:text-[22px] xl:text-xl 2xl:text-[22px] dark:text-white"
                  >
                    {text}
                  </a>
                </h3>
                <p className="mb-7 text-base leading-relaxed text-[#637381]">
                  Lorem ipsum dolor sit amet pretium consectetur adipiscing elit. Lorem consectetur adipiscing elit.
                </p>
                <a
                  href="#"
                  className="inline-block rounded-full border border-[#E5E7EB] px-7 py-2 text-base font-medium text-[#637381] transition hover:border-[#3758F9] hover:bg-[#3758F9] hover:text-white dark:border-[#374151] dark:text-[#9CA3AF]"
                >
                  View Details
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
