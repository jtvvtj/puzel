export interface RangeStepsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RangeSteps({ text = "Range steps", className }: RangeStepsProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <label
        htmlFor="steps-range"
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
      >
        {text}
      </label>
      {" "}
      <input
        id="steps-range"
        type="range"
        min="0"
        max="5"
        defaultValue="2.5"
        step="0.5"
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
      />
    </div>
  )
}
