import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"

export interface ToastUndoProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ToastUndo({ text = "Close", className }: ToastUndoProps) {
  return (
    <FlowbiteScope
      className={className ? "flex justify-center " + className : "flex justify-center"}
    >
      <div
        id="toast-undo"
        className="flex items-center w-full max-w-xs p-4 text-gray-500 bg-white rounded-lg shadow-sm dark:text-gray-400 dark:bg-gray-800"
        role="alert"
      >
        <div className="text-sm font-normal">Conversation archived.</div>
        <div className="flex items-center ms-auto space-x-2 rtl:space-x-reverse">
          <a
            className="text-sm font-medium text-blue-600 p-1.5 hover:bg-blue-100 rounded-lg dark:text-blue-500 dark:hover:bg-gray-700"
            href="#"
          >
            Undo
          </a>
          {" "}
          <button
            type="button"
            className="ms-auto -mx-1.5 -my-1.5 bg-white text-gray-400 hover:text-gray-900 rounded-lg focus:ring-2 focus:ring-gray-300 p-1.5 hover:bg-gray-100 inline-flex items-center justify-center h-8 w-8 dark:text-gray-500 dark:hover:text-white dark:bg-gray-800 dark:hover:bg-gray-700"
            data-dismiss-target="#toast-undo"
            aria-label="Close"
          >
            <span className="sr-only">{text}</span>
            {" "}
            <svg
              className="w-3 h-3"
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 14 14"
            >
              <path
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="m1 1 6 6m0 0 6 6M7 7l6-6M7 7l-6 6"
              />
            </svg>
          </button>
        </div>
      </div>
    </FlowbiteScope>
  )
}
