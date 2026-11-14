export interface QuantityInputs1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function QuantityInputs1({ text = "Quantity", className }: QuantityInputs1Props) {
  return (
    <div className={className ? "flex justify-center w-full " + className : "flex justify-center w-full"}>
      <div>
        <label htmlFor="Quantity" className="sr-only">{text}</label>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="size-10 leading-10 text-gray-600 transition hover:opacity-75 dark:text-gray-300"
          >
            −
          </button>
          {" "}
          <input
            type="number"
            id="Quantity"
            defaultValue="1"
            className="h-10 w-24 rounded-sm border-gray-200 sm:text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          />
          {" "}
          <button
            type="button"
            className="size-10 leading-10 text-gray-600 transition hover:opacity-75 dark:text-gray-300"
          >
            +
          </button>
        </div>
      </div>
    </div>
  )
}
