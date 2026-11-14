export interface Avatar2Props {
  /** Clase CSS */
  className?: string
}

export function Avatar2({ className }: Avatar2Props) {
  return (
    <div className={className ? "flex flex-col items-center justify-center " + className : "flex flex-col items-center justify-center"}>
      <div className="flex flex-wrap gap-x-2 gap-y-2">
        <div className="relative shrink-0">
          <span className="absolute bottom-0 right-0 w-4 h-4 bg-green-600 border rounded-full text-gray-800 dark:text-gray-100 border-gray-50 dark:border-gray-900" />
          {" "}
          <img
            className="w-12 h-12 border rounded-full bg-gray-500 border-gray-300 dark:border-gray-700"
            src="https://picsum.photos/seed/mamba8/50/50"
            alt=""
          />
        </div>
        <div className="relative shrink-0">
          <span className="absolute bottom-0 right-0 w-4 h-4 border rounded-full bg-amber-500 border-gray-50 dark:border-gray-900" />
          {" "}
          <img
            className="w-12 h-12 border rounded-full bg-gray-500 border-gray-300 dark:border-gray-700"
            src="https://picsum.photos/seed/mamba9/50/50"
            alt=""
          />
        </div>
        <div className="relative shrink-0">
          <span className="absolute bottom-0 right-0 flex items-center justify-center w-4 h-4 bg-red-600 border rounded-full text-custom-dark border-gray-50 dark:border-gray-900">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 512 512"
              className="w-2 h-3 fill-current"
            >
              <rect width="368" height="32" x="72" y="240" />
            </svg>
          </span>
          {" "}
          <img
            className="w-12 h-12 border rounded-full bg-gray-500 border-gray-300 dark:border-gray-700"
            src="https://picsum.photos/seed/mamba10/50/50"
            alt=""
          />
        </div>
        <div className="relative shrink-0">
          <span className="absolute bottom-0 right-0 flex items-center justify-center w-4 h-4 border rounded-full bg-custom-dark text-custom-light border-gray-50 dark:border-gray-900">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 512 512"
              className="w-2 h-2 fill-current"
            >
              <polygon points="427.314 107.313 404.686 84.687 256 233.373 107.314 84.687 84.686 107.313 233.373 256 84.686 404.687 107.314 427.313 256 278.627 404.686 427.313 427.314 404.687 278.627 256 427.314 107.313" />
            </svg>
          </span>
          {" "}
          <img
            className="w-12 h-12 border rounded-full bg-gray-500 border-gray-300 dark:border-gray-700"
            src="https://picsum.photos/seed/mamba11/50/50"
            alt=""
          />
        </div>
      </div>
    </div>
  )
}
