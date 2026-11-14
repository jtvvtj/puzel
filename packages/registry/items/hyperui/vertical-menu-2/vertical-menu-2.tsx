export interface VerticalMenu2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function VerticalMenu2({ text = "Invoices", className }: VerticalMenu2Props) {
  return (
    <div className={className ? "mx-auto max-w-sm w-full " + className : "mx-auto max-w-sm w-full"}>
      <ul className="space-y-1">
        <li>
          <a
            href="#"
            className="group flex items-center justify-between rounded-lg bg-gray-100 px-4 py-2 text-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            <span className="text-sm font-medium">General</span>
          </a>
        </li>
        <li>
          <a
            href="#"
            className="group flex items-center justify-between rounded-lg px-4 py-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            <span className="text-sm font-medium">Teams</span>
            {" "}
            <span className="shrink-0 rounded-full bg-gray-100 px-3 py-0.5 text-xs text-gray-600 group-hover:bg-gray-200 group-hover:text-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:group-hover:bg-gray-700 dark:group-hover:text-gray-300">
              5
            </span>
          </a>
        </li>
        <li>
          <a
            href="#"
            className="group flex items-center justify-between rounded-lg px-4 py-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            <span className="text-sm font-medium">Billing</span>
          </a>
        </li>
        <li>
          <a
            href="#"
            className="group flex items-center justify-between rounded-lg px-4 py-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            <span className="text-sm font-medium">{text}</span>
            {" "}
            <span className="shrink-0 rounded-full bg-gray-100 px-3 py-0.5 text-xs text-gray-600 group-hover:bg-gray-200 group-hover:text-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:group-hover:bg-gray-700 dark:group-hover:text-gray-300">
              3
            </span>
          </a>
        </li>
        <li>
          <a
            href="#"
            className="group flex items-center justify-between rounded-lg px-4 py-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-gray-200"
          >
            <span className="text-sm font-medium">Account</span>
          </a>
        </li>
      </ul>
    </div>
  )
}
