export interface Breadcrumbs3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Breadcrumbs3({ text = "Category", className }: Breadcrumbs3Props) {
  return (
    <div className={className ? "flex justify-center w-full " + className : "flex justify-center w-full"}>
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-1 text-sm text-gray-700 dark:text-gray-200">
          <li>
            <a href="#" className="block transition-colors hover:text-gray-900 dark:hover:text-white">
              Home
            </a>
          </li>
          <li className="rtl:rotate-180">
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              className="size-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m9 20.247 6-16.5" />
            </svg>
          </li>
          <li>
            <a href="#" className="block transition-colors hover:text-gray-900 dark:hover:text-white">
              {text}
            </a>
          </li>
          <li className="rtl:rotate-180">
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              className="size-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m9 20.247 6-16.5" />
            </svg>
          </li>
          <li>
            <a href="#" className="block transition-colors hover:text-gray-900 dark:hover:text-white">
              Product
            </a>
          </li>
        </ol>
      </nav>
    </div>
  )
}
