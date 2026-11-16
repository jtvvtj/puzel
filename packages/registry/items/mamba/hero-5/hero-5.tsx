export interface Hero5Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Hero5({ buttonText = "Suspendisse", className }: Hero5Props) {
  return (
    <section className={className ? "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container flex flex-col justify-center p-6 mx-auto sm:py-12 lg:py-24 lg:flex-row lg:justify-between">
        <div className="flex flex-col justify-center p-6 text-center rounded-xs lg:max-w-md xl:max-w-lg lg:text-left">
          <h1 className="text-5xl font-bold leading-none sm:text-6xl">
            Ac mattis{" "}
            <span className="text-violet-600 dark:text-violet-400">senectus</span>
            {" "}erat pharetra
          </h1>
          <p className="mt-6 mb-8 text-lg sm:mb-12">
            Dictum aliquam porta in condimentum ac integer
            <br className="hidden md:inline lg:hidden" />
            turpis pulvinar, est scelerisque ligula sem
          </p>
          <div className="flex flex-col space-y-4 sm:items-center sm:justify-center sm:flex-row sm:space-y-0 sm:space-x-4 lg:justify-start">
            <a
              className="px-8 py-3 text-lg font-semibold rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
              rel="noopener noreferrer"
              href="#"
            >
              {buttonText}
            </a>
            {" "}
            <a
              className="px-8 py-3 text-lg font-semibold border rounded-sm border-gray-800 dark:border-gray-100"
              rel="noopener noreferrer"
              href="#"
            >
              Malesuada
            </a>
          </div>
        </div>
        <div className="flex items-center justify-center p-6 mt-8 lg:mt-0 h-72 sm:h-80 lg:h-96 xl:h-112 2xl:h-128">
          <img
            className="object-contain h-72 sm:h-80 lg:h-96 xl:h-112 2xl:h-128"
            src="https://cdn.jsdelivr.net/gh/Microwawe/mamba-ui@master/src/assets/svg/Business_SVG.svg"
            alt=""
          />
        </div>
      </div>
    </section>
  )
}
