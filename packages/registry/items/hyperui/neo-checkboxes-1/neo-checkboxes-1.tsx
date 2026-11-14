export interface NeoCheckboxes1Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NeoCheckboxes1({ text = "Checkboxes", className }: NeoCheckboxes1Props) {
  return (
    <div className={className ? "mx-auto max-w-lg w-full " + className : "mx-auto max-w-lg w-full"}>
      <fieldset>
        <legend className="sr-only">{text}</legend>
        <div className="flex flex-col items-start gap-3">
          <label
            htmlFor="Option1"
            className="inline-flex items-center gap-3 text-black dark:text-white"
          >
            <input
              type="checkbox"
              className="size-6 border-2 border-black bg-white shadow-[2px_2px_0_0] shadow-black checked:bg-black focus:ring-2 focus:ring-black dark:border-white dark:bg-gray-900 dark:shadow-white dark:focus:ring-white"
              id="Option1"
            />
            {" "}
            <span className="font-semibold">Option 1</span>
          </label>
          {" "}
          <label
            htmlFor="Option2"
            className="inline-flex items-center gap-3 text-black dark:text-white"
          >
            <input
              type="checkbox"
              className="size-6 border-2 border-black bg-white shadow-[2px_2px_0_0] shadow-black checked:bg-black focus:ring-2 focus:ring-black dark:border-white dark:bg-gray-900 dark:shadow-white dark:focus:ring-white"
              id="Option2"
            />
            {" "}
            <span className="font-semibold">Option 2</span>
          </label>
          {" "}
          <label
            htmlFor="Option3"
            className="inline-flex items-center gap-3 text-black dark:text-white"
          >
            <input
              type="checkbox"
              className="size-6 border-2 border-black bg-white shadow-[2px_2px_0_0] shadow-black checked:bg-black focus:ring-2 focus:ring-black dark:border-white dark:bg-gray-900 dark:shadow-white dark:focus:ring-white"
              id="Option3"
            />
            {" "}
            <span className="font-semibold">Option 3</span>
          </label>
        </div>
      </fieldset>
    </div>
  )
}
