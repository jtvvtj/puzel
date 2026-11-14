export interface FloatingLabelHelperProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FloatingLabelHelper({ text = "Community Guidelines", className }: FloatingLabelHelperProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <div className="relative">
        <input
          type="text"
          id="floating_helper"
          aria-describedby="floating_helper_text"
          className="block rounded-t-lg px-2.5 pb-2.5 pt-5 w-full text-sm text-gray-900 bg-gray-50 dark:bg-gray-700 border-0 border-b-2 border-gray-300 appearance-none dark:text-white dark:border-gray-600 dark:focus:border-blue-500 focus:outline-none focus:ring-0 focus:border-blue-600 peer"
          placeholder=" "
        />
        {" "}
        <label
          htmlFor="floating_helper"
          className="absolute text-sm text-gray-500 dark:text-gray-400 duration-300 transform -translate-y-4 scale-75 top-4 z-10 origin-[0] start-2.5 peer-focus:text-blue-600 peer-focus:dark:text-blue-500 peer-placeholder-shown:scale-100 peer-placeholder-shown:translate-y-0 peer-focus:scale-75 peer-focus:-translate-y-4 rtl:peer-focus:translate-x-1/4 rtl:peer-focus:left-auto"
        >
          Floating helper
        </label>
      </div>
      <p id="floating_helper_text" className="mt-2 text-xs text-gray-500 dark:text-gray-400">
        Remember, contributions to this topic should follow our{" "}
        <a href="#" className="text-blue-600 dark:text-blue-500 hover:underline">{text}</a>
        .
      </p>
    </div>
  )
}
