export interface RadioGroups3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioGroups3({ text = "Color", className }: RadioGroups3Props) {
  return (
    <div className={className ? "mx-auto max-w-lg w-full " + className : "mx-auto max-w-lg w-full"}>
      <fieldset className="flex flex-wrap gap-3">
        <legend className="sr-only">{text}</legend>
        <label
          htmlFor="ColorBlack"
          className="block size-8 rounded-full bg-black shadow-sm has-checked:ring-2 has-checked:ring-black has-checked:ring-offset-2"
        >
          <input
            type="radio"
            name="ColorOption"
            value="ColorBlack"
            id="ColorBlack"
            className="sr-only"
            defaultChecked
          />
          {" "}
          <span className="sr-only">Black</span>
        </label>
        {" "}
        <label
          htmlFor="ColorRed"
          className="block size-8 rounded-full bg-red-500 shadow-sm has-checked:ring-2 has-checked:ring-red-500 has-checked:ring-offset-2"
        >
          <input type="radio" name="ColorOption" value="ColorRed" id="ColorRed" className="sr-only" />
          {" "}
          <span className="sr-only">Red</span>
        </label>
        {" "}
        <label
          htmlFor="ColorBlue"
          className="block size-8 rounded-full bg-blue-500 shadow-sm has-checked:ring-2 has-checked:ring-blue-500 has-checked:ring-offset-2"
        >
          <input type="radio" name="ColorOption" value="ColorBlue" id="ColorBlue" className="sr-only" />
          {" "}
          <span className="sr-only">Blue</span>
        </label>
        {" "}
        <label
          htmlFor="ColorGold"
          className="block size-8 rounded-full bg-amber-500 shadow-sm has-checked:ring-2 has-checked:ring-amber-500 has-checked:ring-offset-2"
        >
          <input type="radio" name="ColorOption" value="ColorGold" id="ColorGold" className="sr-only" />
          {" "}
          <span className="sr-only">Gold</span>
        </label>
      </fieldset>
    </div>
  )
}
