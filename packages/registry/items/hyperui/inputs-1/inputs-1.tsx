export interface Inputs1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Inputs1({ text = "Email", className }: Inputs1Props) {
  return (
    <div className={className ? "mx-auto max-w-sm w-full " + className : "mx-auto max-w-sm w-full"}>
      <label htmlFor="Email">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{text}</span>
        {" "}
        <input
          type="email"
          id="Email"
          className="mt-0.5 w-full rounded border-gray-300 shadow-sm sm:text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
        />
      </label>
    </div>
  )
}
