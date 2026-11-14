export interface Footer5Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Footer5({ text = "Terms of Use", className }: Footer5Props) {
  return (
    <footer className={className ? "px-4 py-8 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 " + className : "px-4 py-8 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400"}>
      <div className="container flex flex-wrap items-center justify-center mx-auto space-y-4 sm:justify-between sm:space-y-0">
        <div className="flex flex-row pr-3 space-x-4 sm:space-x-8">
          <div className="flex items-center justify-center shrink-0 w-12 h-12 rounded-full bg-violet-600 dark:bg-violet-400">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5 rounded-full text-gray-50 dark:text-gray-900"
              viewBox="0 0 32 32"
              fill="currentColor"
            >
              <path d="M18.266 26.068l7.839-7.854 4.469 4.479c1.859 1.859 1.859 4.875 0 6.734l-1.104 1.104c-1.859 1.865-4.875 1.865-6.734 0zM30.563 2.531l-1.109-1.104c-1.859-1.859-4.875-1.859-6.734 0l-6.719 6.734-6.734-6.734c-1.859-1.859-4.875-1.859-6.734 0l-1.104 1.104c-1.859 1.859-1.859 4.875 0 6.734l6.734 6.734-6.734 6.734c-1.859 1.859-1.859 4.875 0 6.734l1.104 1.104c1.859 1.859 4.875 1.859 6.734 0l21.307-21.307c1.859-1.859 1.859-4.875 0-6.734z" />
            </svg>
          </div>
          <ul className="flex flex-wrap items-center space-x-4 sm:space-x-8">
            <li className=""><a className="" rel="noopener noreferrer" href="#">{text}</a></li>
            <li className=""><a className="" rel="noopener noreferrer" href="#">Privacy</a></li>
          </ul>
        </div>
        <ul className="flex flex-wrap pl-3 space-x-4 sm:space-x-8">
          <li className=""><a className="" rel="noopener noreferrer" href="#">Instagram</a></li>
          <li className=""><a className="" rel="noopener noreferrer" href="#">Facebook</a></li>
          <li className=""><a className="" rel="noopener noreferrer" href="#">Twitter</a></li>
        </ul>
      </div>
    </footer>
  )
}
