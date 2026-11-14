export interface Inputs4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Inputs4({ text = "Email", className }: Inputs4Props) {
  return (
    <div className={className ? "mx-auto max-w-sm w-full " + className : "mx-auto max-w-sm w-full"}>
      <label htmlFor="Email" className="relative">
        <input
          type="email"
          id="Email"
          placeholder=""
          className="peer mt-0.5 w-full rounded border-gray-300 shadow-sm sm:text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
        />
        {" "}
        <span className="absolute inset-y-0 start-3 -translate-y-5 bg-white px-0.5 text-sm font-medium text-gray-700 transition-transform peer-placeholder-shown:translate-y-0 peer-focus:-translate-y-5 dark:bg-gray-900 dark:text-white">
          {text}
        </span>
      </label>
    </div>
  )
}
