export interface Selects1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Selects1({ text = "Headliner", className }: Selects1Props) {
  return (
    <div className={className ? "mx-auto max-w-xs w-full " + className : "mx-auto max-w-xs w-full"}>
      <label htmlFor="Headline">
        <span className="text-sm font-medium text-gray-700 dark:text-gray-200">{text}</span>
        {" "}
        <select
          name="Headline"
          id="Headline"
          className="mt-0.5 w-full rounded border-gray-300 shadow-sm sm:text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
        >
          <option value="">Please select</option>
          <option value="JM">John Mayer</option>
          <option value="SRV">Stevie Ray Vaughn</option>
          <option value="JH">Jimi Hendrix</option>
          <option value="BBK">B.B King</option>
          <option value="AK">Albert King</option>
          <option value="BG">Buddy Guy</option>
          <option value="EC">Eric Clapton</option>
        </select>
      </label>
    </div>
  )
}
