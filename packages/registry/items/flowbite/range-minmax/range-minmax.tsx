export interface RangeMinmaxProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RangeMinmax({ text = "Min-max range", className }: RangeMinmaxProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <label
        htmlFor="minmax-range"
        className="block mb-2 text-sm font-medium text-gray-900 dark:text-white"
      >
        {text}
      </label>
      {" "}
      <input
        id="minmax-range"
        type="range"
        min="0"
        max="10"
        defaultValue="5"
        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700"
      />
    </div>
  )
}
