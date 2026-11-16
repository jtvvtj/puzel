export interface Announcements6Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Announcements6({ text = "sit amet consectetur", className }: Announcements6Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <div className="fixed inset-x-0 bottom-0 z-auto p-4">
        <div className="flex items-center justify-between rounded border border-gray-200 bg-gray-100 px-4 py-2 text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white">
          <span />
          <p className="text-center font-medium">
            Lorem, ipsum dolor{" "}
            <a href="#" className="inline-block underline">{text}</a>
          </p>
          <button
            type="button"
            aria-label="Dismiss"
            className="rounded border border-gray-300 bg-white p-1.5 shadow-sm transition-colors hover:bg-gray-50 dark:border-gray-600 dark:bg-gray-900 dark:hover:bg-gray-800"
          >
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              className="size-5"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  )
}
