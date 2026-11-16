export interface CheckboxManishTamangQuickBulldog81Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CheckboxManishTamangQuickBulldog81({ text = "Lorem ipsum dolor sit amet consectetur adipisicing elit.", className }: CheckboxManishTamangQuickBulldog81Props) {
  // From Uiverse.io by Manish-Tamang - Tags: checkbox, tailwind, tailwindcss
  return (
    <fieldset className={className}>
      <legend className="sr-only">Checkboxes</legend>
      <div className="space-y-2">
        <label
          className="flex cursor-pointer items-start gap-4 rounded-lg border border-gray-200 p-4 transition hover:bg-gray-50 has-[:checked]:bg-blue-50"
          htmlFor="Option1"
        >
          <div className="flex items-center">
            ​{" "}
            <input id="Option1" className="size-4 rounded border-gray-300" type="checkbox" />
          </div>
          <div>
            <strong className="font-medium text-gray-900">Manish Tamang</strong>
            <p className="mt-1 text-pretty text-sm text-gray-700">{text}</p>
          </div>
        </label>
        {" "}
        <label
          className="flex cursor-pointer items-start gap-4 rounded-lg border border-gray-200 p-4 transition hover:bg-gray-50 has-[:checked]:bg-blue-50"
          htmlFor="Option2"
        >
          <div className="flex items-center">
            ​{" "}
            <input id="Option2" className="size-4 rounded border-gray-300" type="checkbox" />
          </div>
          <div>
            <strong className="font-medium text-gray-900">Sajak Dhital</strong>
            <p className="mt-1 text-pretty text-sm text-gray-700">
              Lorem ipsum dolor sit amet consectetur.
            </p>
          </div>
        </label>
        {" "}
        <label
          className="flex cursor-pointer items-start gap-4 rounded-lg border border-gray-200 p-4 transition hover:bg-gray-50 has-[:checked]:bg-blue-50"
          htmlFor="Option3"
        >
          <div className="flex items-center">
            ​{" "}
            <input id="Option3" className="size-4 rounded border-gray-300" type="checkbox" />
          </div>
          <div>
            <strong className="text-pretty font-medium text-gray-900">Nishan Basnet</strong>
            <p className="mt-1 text-pretty text-sm text-gray-700">
              Lorem ipsum dolor sit amet consectetur adipisicing elit.
            </p>
          </div>
        </label>
      </div>
    </fieldset>
  )
}
