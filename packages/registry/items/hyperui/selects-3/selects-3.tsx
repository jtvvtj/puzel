export interface Selects3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Selects3({ text = "Headliner", className }: Selects3Props) {
  return (
    <div className={className ? "mx-auto max-w-xs w-full " + className : "mx-auto max-w-xs w-full"}>
      <label htmlFor="Headline">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{text}</span>
        <div className="relative">
          <input
            type="text"
            id="Headline"
            list="HeadlineList"
            placeholder="Please select"
            className="mt-0.5 w-full rounded border-gray-300 pe-8 shadow-sm sm:text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white [&::-webkit-calendar-picker-indicator]:opacity-0"
          />
          {" "}
          <span className="absolute inset-y-0 end-0 grid w-8 place-content-center text-gray-700 dark:text-gray-200">
            <svg
              aria-hidden="true"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="1.5"
              stroke="currentColor"
              className="size-4"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
            </svg>
          </span>
        </div>
        <datalist id="HeadlineList" {...{ name: "Headline" }}>
          <option value="JM">John Mayer</option>
          <option value="SRV">Stevie Ray Vaughn</option>
          <option value="JH">Jimi Hendrix</option>
          <option value="BBK">B.B King</option>
          <option value="AK">Albert King</option>
          <option value="BG">Buddy Guy</option>
          <option value="EC">Eric Clapton</option>
        </datalist>
      </label>
    </div>
  )
}
