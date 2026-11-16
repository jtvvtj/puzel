export interface Ctas2Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Ctas2({ title = "Lorem, ipsum dolor sit amet consectetur adipisicing elit", description = "Lorem ipsum dolor sit amet, consectetur adipisicing elit. Quae dolor officia blanditiis repellat in, vero, aperiam porro ipsum laboriosam consequuntur exercitationem incidunt tempora nisi?", className }: Ctas2Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <section className="bg-gray-50 dark:bg-gray-900">
        <div className="p-8 md:p-12 lg:px-16 lg:py-24">
          <div className="mx-auto max-w-lg text-center">
            <h2 className="text-2xl font-bold text-gray-900 md:text-3xl dark:text-white">{title}</h2>
            <p className="hidden text-gray-500 sm:mt-4 sm:block dark:text-gray-400">{description}</p>
          </div>
          <div className="mx-auto mt-8 max-w-xl">
            <form className="sm:flex sm:gap-4" {...{ action: "#" }}>
              <div className="sm:flex-1">
                <label htmlFor="email" className="sr-only">Email</label>
                {" "}
                <input
                  type="email"
                  placeholder="Email address"
                  className="w-full rounded-md border-gray-200 bg-white p-3 shadow-xs transition focus:border-white focus:ring-2 focus:ring-yellow-400 focus:outline-hidden dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="group mt-4 flex w-full items-center justify-center gap-2 rounded-md bg-rose-600 px-5 py-3 text-white transition focus:ring-2 focus:ring-yellow-400 focus:outline-hidden sm:mt-0 sm:w-auto"
              >
                <span className="text-sm font-medium">Sign Up</span>
                {" "}
                <svg
                  aria-hidden="true"
                  className="size-5 shadow-sm rtl:rotate-180"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M17 8l4 4m0 0l-4 4m4-4H3"
                  />
                </svg>
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  )
}
