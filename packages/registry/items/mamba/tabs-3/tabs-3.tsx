export interface Tabs3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Tabs3({ text = "Consectetur", className }: Tabs3Props) {
  return (
    <div className={className ? "flex items-center bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "flex items-center bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <a
        rel="noopener noreferrer"
        href="#"
        className="px-5 py-1 border-b-2 border-violet-600 dark:border-violet-400 text-violet-600 dark:text-violet-400"
      >
        Architecto
      </a>
      {" "}
      <a
        rel="noopener noreferrer"
        href="#"
        className="px-5 py-1 border-b-2 border-gray-300 dark:border-gray-700"
      >
        Corrupti
      </a>
      {" "}
      <a
        rel="noopener noreferrer"
        href="#"
        className="px-5 py-1 border-b-2 border-gray-300 dark:border-gray-700"
      >
        Excepturi
      </a>
      {" "}
      <a
        rel="noopener noreferrer"
        href="#"
        className="px-5 py-1 border-b-2 border-gray-300 dark:border-gray-700"
      >
        {text}
      </a>
    </div>
  )
}
