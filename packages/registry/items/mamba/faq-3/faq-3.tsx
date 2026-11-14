export interface Faq3Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Faq3({ title = "Help Center", className }: Faq3Props) {
  return (
    <section className={className ? "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container flex flex-col items-center p-4 mx-auto md:p-8">
        <h1 className="text-3xl font-bold leading-none text-center sm:text-4xl">{title}</h1>
        <div className="relative mt-6 mb-12">
          <span className="absolute inset-y-0 flex items-center pl-2 mx-auto">
            <button type="submit" title="Search" className="p-1 focus:outline-hidden focus:ring-3">
              <svg
                fill="currentColor"
                viewBox="0 0 512 512"
                className="w-4 h-4 text-gray-800 dark:text-gray-100"
              >
                <path d="M479.6,399.716l-81.084-81.084-62.368-25.767A175.014,175.014,0,0,0,368,192c0-97.047-78.953-176-176-176S16,94.953,16,192,94.953,368,192,368a175.034,175.034,0,0,0,101.619-32.377l25.7,62.2L400.4,478.911a56,56,0,1,0,79.2-79.195ZM48,192c0-79.4,64.6-144,144-144s144,64.6,144,144S271.4,336,192,336,48,271.4,48,192ZM456.971,456.284a24.028,24.028,0,0,1-33.942,0l-76.572-76.572-23.894-57.835L380.4,345.771l76.573,76.572A24.028,24.028,0,0,1,456.971,456.284Z" />
              </svg>
            </button>
          </span>
          {" "}
          <input
            type="search"
            name="Search"
            className="w-full py-3 pl-12 text-sm rounded-full sm:w-96 focus:outline-hidden bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 focus:bg-gray-50 dark:focus:bg-gray-900"
            placeholder="Search..."
          />
        </div>
        <div className="flex flex-col w-full divide-y sm:flex-row sm:divide-y-0 sm:divide-x sm:px-8 lg:px-12 xl:px-32 divide-gray-300 dark:divide-gray-700">
          <div className="flex flex-col w-full divide-y divide-gray-300 dark:divide-gray-700">
            <a
              className="flex items-center justify-center p-4 sm:py-8 lg:py-12"
              rel="noopener noreferrer"
              href="#"
            >
              Billing
            </a>
            {" "}
            <a
              className="flex items-center justify-center p-4 sm:py-8 lg:py-12"
              rel="noopener noreferrer"
              href="#"
            >
              Support
            </a>
            {" "}
            <a
              className="flex items-center justify-center p-4 sm:py-8 lg:py-12"
              rel="noopener noreferrer"
              href="#"
            >
              Account
            </a>
          </div>
          <div className="flex flex-col w-full divide-y divide-gray-300 dark:divide-gray-700">
            <a
              className="flex items-center justify-center p-4 sm:py-8 lg:py-12"
              rel="noopener noreferrer"
              href="#"
            >
              Features
            </a>
            {" "}
            <a
              className="flex items-center justify-center p-4 sm:py-8 lg:py-12"
              rel="noopener noreferrer"
              href="#"
            >
              Contact us
            </a>
            {" "}
            <a
              className="flex items-center justify-center p-4 sm:py-8 lg:py-12"
              rel="noopener noreferrer"
              href="#"
            >
              My orders
            </a>
          </div>
          <div className="hidden w-full divide-y sm:flex-col sm:flex divide-gray-300 dark:divide-gray-700">
            <a
              className="flex items-center justify-center p-4 sm:py-8 lg:py-12"
              rel="noopener noreferrer"
              href="#"
            >
              Enterprise
            </a>
            {" "}
            <a
              className="flex items-center justify-center p-4 sm:py-8 lg:py-12"
              rel="noopener noreferrer"
              href="#"
            >
              Privacy
            </a>
            {" "}
            <a
              className="flex items-center justify-center p-4 sm:py-8 lg:py-12"
              rel="noopener noreferrer"
              href="#"
            >
              Developers
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
