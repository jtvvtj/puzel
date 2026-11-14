export interface TabsPillProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function TabsPill({ text = "Tab 1", className }: TabsPillProps) {
  return (
    <ul className={className ? "flex flex-wrap text-sm font-medium text-center text-gray-500 dark:text-gray-400 " + className : "flex flex-wrap text-sm font-medium text-center text-gray-500 dark:text-gray-400"}>
      <li className="me-2">
        <a
          href="#"
          className="inline-block px-4 py-3 text-white bg-blue-600 rounded-lg active"
          aria-current="page"
        >
          {text}
        </a>
      </li>
      <li className="me-2">
        <a
          href="#"
          className="inline-block px-4 py-3 rounded-lg hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          Tab 2
        </a>
      </li>
      <li className="me-2">
        <a
          href="#"
          className="inline-block px-4 py-3 rounded-lg hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          Tab 3
        </a>
      </li>
      <li className="me-2">
        <a
          href="#"
          className="inline-block px-4 py-3 rounded-lg hover:text-gray-900 hover:bg-gray-100 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          Tab 4
        </a>
      </li>
      <li>
        <a className="inline-block px-4 py-3 text-gray-400 cursor-not-allowed dark:text-gray-500">
          Tab 5
        </a>
      </li>
    </ul>
  )
}
