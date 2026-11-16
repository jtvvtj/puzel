export interface NeoInputs1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NeoInputs1({ text = "Email", className }: NeoInputs1Props) {
  return (
    <div className={className ? "mx-auto max-w-sm w-full " + className : "mx-auto max-w-sm w-full"}>
      <label htmlFor="Email" className="text-black dark:text-white">
        <span className="text-sm font-semibold">{text}</span>
        {" "}
        <input
          type="email"
          id="Email"
          className="mt-0.5 w-full border-2 border-black bg-white shadow-[4px_4px_0_0] shadow-black focus:ring-2 focus:ring-yellow-300 sm:text-sm dark:border-white dark:bg-gray-900 dark:shadow-white dark:focus:ring-yellow-600"
        />
      </label>
    </div>
  )
}
