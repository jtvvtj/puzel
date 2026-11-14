export interface EmptyStates4Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function EmptyStates4({ title = "Get started in seconds", description = "Complete these quick steps to set up your workspace.", buttonText = "Create Project", className }: EmptyStates4Props) {
  return (
    <div className={className ? "flex items-center justify-center w-full " + className : "flex items-center justify-center w-full"}>
      <div className="max-w-md text-center">
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.5"
          stroke="currentColor"
          className="mx-auto size-20 text-gray-400 dark:text-gray-500"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="m3.75 13.5 10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75Z"
          />
        </svg>
        <h2 className="mt-6 text-2xl font-bold text-gray-900 dark:text-white">{title}</h2>
        <p className="mt-4 text-pretty text-gray-700 dark:text-gray-200">{description}</p>
        <ol className="mt-6 space-y-2 text-left">
          <li className="flex items-center gap-2">
            <span className="grid size-6 shrink-0 place-content-center rounded-full bg-indigo-600 text-sm font-medium text-white">
              1
            </span>
            {" "}
            <span className="text-sm text-gray-700 dark:text-gray-200">Create your first project</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="grid size-6 shrink-0 place-content-center rounded-full bg-indigo-600 text-sm font-medium text-white">
              2
            </span>
            {" "}
            <span className="text-sm text-gray-700 dark:text-gray-200">Invite team members</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="grid size-6 shrink-0 place-content-center rounded-full bg-indigo-600 text-sm font-medium text-white">
              3
            </span>
            {" "}
            <span className="text-sm text-gray-700 dark:text-gray-200">Start collaborating</span>
          </li>
        </ol>
        <button className="mt-6 block w-full rounded-lg bg-indigo-600 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-indigo-700">
          {buttonText}
        </button>
      </div>
    </div>
  )
}
