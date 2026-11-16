export interface NeoSelects2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NeoSelects2({ text = "Headliner", className }: NeoSelects2Props) {
  return (
    <div className={className ? "mx-auto max-w-xs w-full " + className : "mx-auto max-w-xs w-full"}>
      <label htmlFor="Headline" className="text-black dark:text-white">
        <span className="text-sm font-semibold">{text}</span>
        {" "}
        <select
          name="Headline"
          id="Headline"
          className="mt-0.5 w-full border-2 border-black bg-white placeholder-black shadow-[4px_4px_0_0] shadow-black focus:ring-2 focus:ring-yellow-300 sm:text-sm dark:border-white dark:bg-gray-900 dark:placeholder-white dark:shadow-white dark:focus:ring-yellow-600"
        >
          <option value="">Please select</option>
          <optgroup label="A"><option value="AK">Albert King</option></optgroup>
          <optgroup label="B">
            <option value="BBK">B.B King</option>
            <option value="BG">Buddy Guy</option>
          </optgroup>
          <optgroup label="E"><option value="EC">Eric Clapton</option></optgroup>
          <optgroup label="J">
            <option value="JM">John Mayer</option>
            <option value="JH">Jimi Hendrix</option>
          </optgroup>
          <optgroup label="S"><option value="SRV">Stevie Ray Vaughn</option></optgroup>
        </select>
      </label>
    </div>
  )
}
