export interface RangeInputs2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RangeInputs2({ text = "Max Volume", className }: RangeInputs2Props) {
  return (
    <div className={className ? "mx-auto max-w-sm w-full " + className : "mx-auto max-w-sm w-full"}>
      <label htmlFor="maxVolume">
        <span className="block text-sm font-medium text-gray-900">{text}</span>
        <div className="mt-3 flex items-center gap-3">
          <input
            type="range"
            name="maxVolume"
            id="maxVolume"
            min="0"
            max="100"
            defaultValue="20"
            className="h-3.5 w-full appearance-none rounded-full bg-gray-300 [&::-webkit-slider-thumb]:size-7 [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-[6px] [&::-webkit-slider-thumb]:border-gray-500 [&::-webkit-slider-thumb]:bg-gray-200"
          />
          {" "}
          <span className="text-sm/none font-medium text-gray-700">20%</span>
        </div>
      </label>
    </div>
  )
}
