export interface Tabs1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Tabs1({ text = "Consectetur", className }: Tabs1Props) {
  return (
    <div className={className ? "flex items-center -mx-4 overflow-x-auto overflow-y-hidden sm:justify-center flex-nowrap bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "flex items-center -mx-4 overflow-x-auto overflow-y-hidden sm:justify-center flex-nowrap bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <a
        className="flex items-center shrink-0 px-5 py-3 space-x-2 border-b border-gray-600 dark:border-gray-400 text-gray-600 dark:text-gray-400"
        rel="noopener noreferrer"
        href="#"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
        </svg>
        {" "}
        <span>Architecto</span>
      </a>
      {" "}
      <a
        className="flex items-center shrink-0 px-5 py-3 space-x-2 border border-b-0 rounded-t-lg border-gray-600 dark:border-gray-400 text-gray-900 dark:text-gray-50"
        rel="noopener noreferrer"
        href="#"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
          <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
        </svg>
        {" "}
        <span>Corrupti</span>
      </a>
      {" "}
      <a
        className="flex items-center shrink-0 px-5 py-3 space-x-2 border-b border-gray-600 dark:border-gray-400 text-gray-600 dark:text-gray-400"
        rel="noopener noreferrer"
        href="#"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
        </svg>
        {" "}
        <span>Excepturi</span>
      </a>
      {" "}
      <a
        className="flex items-center shrink-0 px-5 py-3 space-x-2 border-b border-gray-600 dark:border-gray-400 text-gray-600 dark:text-gray-400"
        rel="noopener noreferrer"
        href="#"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="w-4 h-4"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76" />
        </svg>
        {" "}
        <span>{text}</span>
      </a>
    </div>
  )
}
