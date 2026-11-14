export interface RadioGroups1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function RadioGroups1({ text = "Delivery", className }: RadioGroups1Props) {
  return (
    <div className={className ? "mx-auto max-w-lg w-full " + className : "mx-auto max-w-lg w-full"}>
      <fieldset className="space-y-3">
        <legend className="sr-only">{text}</legend>
        <div>
          <label
            htmlFor="DeliveryStandard"
            className="flex items-center justify-between gap-4 rounded border border-gray-300 bg-white p-3 text-sm font-medium shadow-sm transition-colors hover:bg-gray-50 has-checked:border-blue-600 has-checked:ring-1 has-checked:ring-blue-600 dark:border-gray-600 dark:bg-gray-900 dark:hover:bg-gray-800"
          >
            <p className="text-gray-700 dark:text-gray-200">Standard</p>
            <p className="text-gray-900 dark:text-white">Free</p>
            <input
              type="radio"
              name="DeliveryOption"
              value="DeliveryStandard"
              id="DeliveryStandard"
              className="sr-only"
              defaultChecked
            />
          </label>
        </div>
        <div>
          <label
            htmlFor="DeliveryPriority"
            className="flex items-center justify-between gap-4 rounded border border-gray-300 bg-white p-3 text-sm font-medium shadow-sm transition-colors hover:bg-gray-50 has-checked:border-blue-600 has-checked:ring-1 has-checked:ring-blue-600 dark:border-gray-600 dark:bg-gray-900 dark:hover:bg-gray-800"
          >
            <p className="text-gray-700 dark:text-gray-200">Next Day</p>
            <p className="text-gray-900 dark:text-white">£9.99</p>
            <input
              type="radio"
              name="DeliveryOption"
              value="DeliveryPriority"
              id="DeliveryPriority"
              className="sr-only"
            />
          </label>
        </div>
      </fieldset>
    </div>
  )
}
