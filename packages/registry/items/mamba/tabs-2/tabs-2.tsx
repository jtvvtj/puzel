export interface Tabs2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Tabs2({ text = "Consectetur", className }: Tabs2Props) {
  return (
    <div className={className ? "flex items-center -mx-4 space-x-2 overflow-x-auto overflow-y-hidden sm:justify-center flex-nowrap bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "flex items-center -mx-4 space-x-2 overflow-x-auto overflow-y-hidden sm:justify-center flex-nowrap bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <a
        className="flex items-center shrink-0 px-5 py-2 border-b-4 border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400"
        rel="noopener noreferrer"
        href="#"
      >
        Architecto
      </a>
      {" "}
      <a
        className="flex items-center shrink-0 px-5 py-2 border-b-4 border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400"
        rel="noopener noreferrer"
        href="#"
      >
        Corrupti
      </a>
      {" "}
      <a
        className="flex items-center shrink-0 px-5 py-2 border-b-4 border-violet-600 dark:border-violet-400 text-gray-900 dark:text-gray-50"
        rel="noopener noreferrer"
        href="#"
      >
        Excepturi
      </a>
      {" "}
      <a
        className="flex items-center shrink-0 px-5 py-2 border-b-4 border-gray-300 dark:border-gray-700 text-gray-600 dark:text-gray-400"
        rel="noopener noreferrer"
        href="#"
      >
        {text}
      </a>
    </div>
  )
}
