export interface RangeInputs4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RangeInputs4({ text = "Max Volume", className }: RangeInputs4Props) {
  return (
    <div className={className ? "mx-auto max-w-sm w-full " + className : "mx-auto max-w-sm w-full"}>
      <label htmlFor="maxVolume">
        <span className="block text-sm font-medium text-gray-900">{text}</span>
        {" "}
        <input
          type="range"
          name="maxVolume"
          id="maxVolume"
          min="0"
          max="100"
          defaultValue="20"
          list="volumeTicks"
          className="mt-1 w-full"
        />
        {" "}
        <datalist id="volumeTicks">
          <option value="0" />
          <option value="25" />
          <option value="50" />
          <option value="75" />
          <option value="100" />
        </datalist>
      </label>
    </div>
  )
}
