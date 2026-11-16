export interface QuantityInputs3Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function QuantityInputs3({ text = "Quantity", className }: QuantityInputs3Props) {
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
            className="h-10 w-16 rounded-sm border-gray-200 text-center [-moz-appearance:textfield] sm:text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white [&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none"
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
