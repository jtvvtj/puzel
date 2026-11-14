export interface Stats01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Stats01({ text = "500+", className }: Stats01Props) {
  return (
    <section className={className ? "relative z-10 overflow-hidden bg-[#3758F9] py-24 " + className : "relative z-10 overflow-hidden bg-[#3758F9] py-24"}>
      <div className="mx-auto px-4 sm:container">
        <div className="-mx-4 flex flex-wrap justify-center">
          <div className="w-full px-4 md:w-1/2 lg:w-1/3">
            <div className="mx-auto mb-10 max-w-[325px] text-center lg:mb-0">
              <h3 className="mb-4 text-4xl font-bold leading-[1.2] text-white lg:text-5xl">5M+</h3>
              <p className="text-base text-white sm:text-lg">
                Customers visit Omega every month to get their service done.
              </p>
            </div>
          </div>
          <div className="w-full px-4 md:w-1/2 lg:w-1/3">
            <div className="mx-auto mb-10 max-w-[325px] text-center lg:mb-0">
              <h3 className="mb-4 text-4xl font-bold leading-[1.2] text-white lg:text-5xl">92%</h3>
              <p className="text-base text-white sm:text-lg">
                Satisfaction rate comes from our awesome customers.
              </p>
            </div>
          </div>
          <div className="w-full px-4 md:w-1/2 lg:w-1/3">
            <div className="mx-auto max-w-[325px] text-center">
              <h3 className="mb-4 text-4xl font-bold leading-[1.2] text-white lg:text-5xl">{text}</h3>
              <p className="text-base text-white sm:text-lg">
                Average Award we have got all over internet.
              </p>
            </div>
          </div>
        </div>
      </div>
      <div className="absolute left-1/2 top-0 -z-10 h-full w-full -translate-x-1/2">
        <img
          src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/marketing/images/stats/background-shape.svg"
          alt="graphic"
          className="h-full w-full"
        />
      </div>
    </section>
  )
}
