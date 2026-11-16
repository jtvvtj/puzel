export interface Banner2Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Banner2({ buttonText = "Shop Now", className }: Banner2Props) {
  return (
    <div className={className ? "p-6 py-12 bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900 " + className : "p-6 py-12 bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"}>
      <div className="container mx-auto">
        <div className="flex flex-col lg:flex-row items-center justify-between">
          <h2 className="text-center text-6xl tracking-tighter font-bold">
            Up to
            <br className="sm:hidden" />
            50% Off
          </h2>
          <div className="space-x-2 text-center py-2 lg:py-0">
            <span className="">Plus free shipping! Use code:</span>
            {" "}
            <span className="font-bold text-lg">MAMBA</span>
          </div>
          <a
            className="px-5 mt-4 lg:mt-0 py-3 rounded-md border block bg-gray-900 dark:bg-gray-50 text-gray-50 dark:text-gray-900 border-gray-600 dark:border-gray-400"
            href="#"
            rel="noreferrer noopener"
          >
            {buttonText}
          </a>
        </div>
      </div>
    </div>
  )
}
