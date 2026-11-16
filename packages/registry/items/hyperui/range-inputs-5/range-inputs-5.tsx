export interface RangeInputs5Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RangeInputs5({ text = "Max Volume", className }: RangeInputs5Props) {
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
        <datalist
          id="volumeTicks"
          className="flex w-full flex-col justify-between [writing-mode:vertical-lr]"
        >
          <option value="0" label="0" />
          <option value="25" label="25" />
          <option value="50" label="50" />
          <option value="75" label="75" />
          <option value="100" label="100" />
        </datalist>
      </label>
    </div>
  )
}
