export interface NeoCheckboxes2Props {
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function NeoCheckboxes2({ description = "Lorem, ipsum dolor sit amet consectetur adipisicing elit. Ea, distinctio.", className }: NeoCheckboxes2Props) {
  return (
    <div className={className ? "mx-auto max-w-lg w-full " + className : "mx-auto max-w-lg w-full"}>
      <fieldset>
        <legend className="sr-only">Checkboxes</legend>
        <div className="flex flex-col items-start gap-3">
          <label
            htmlFor="Option1"
            className="inline-flex items-start gap-3 text-black dark:text-white"
          >
            <input
              type="checkbox"
              className="size-6 border-2 border-black bg-white shadow-[2px_2px_0_0] shadow-black checked:bg-black focus:ring-2 focus:ring-black dark:border-white dark:bg-gray-900 dark:shadow-white dark:focus:ring-white"
              id="Option1"
            />
            <div>
              <strong className="font-semibold">Option 1</strong>
              <p className="mt-0.5 text-sm text-pretty">{description}</p>
            </div>
          </label>
          {" "}
          <label
            htmlFor="Option2"
            className="inline-flex items-start gap-3 text-black dark:text-white"
          >
            <input
              type="checkbox"
              className="size-6 border-2 border-black bg-white shadow-[2px_2px_0_0] shadow-black checked:bg-black focus:ring-2 focus:ring-black dark:border-white dark:bg-gray-900 dark:shadow-white dark:focus:ring-white"
              id="Option2"
            />
            <div>
              <strong className="font-semibold">Option 2</strong>
              <p className="mt-0.5 text-sm text-pretty">
                Lorem, ipsum dolor sit amet consectetur adipisicing elit. Ea, distinctio.
              </p>
            </div>
          </label>
          {" "}
          <label
            htmlFor="Option3"
            className="inline-flex items-start gap-3 text-black dark:text-white"
          >
            <input
              type="checkbox"
              className="size-6 border-2 border-black bg-white shadow-[2px_2px_0_0] shadow-black checked:bg-black focus:ring-2 focus:ring-black dark:border-white dark:bg-gray-900 dark:shadow-white dark:focus:ring-white"
              id="Option3"
            />
            <div>
              <strong className="font-semibold">Option 3</strong>
              <p className="mt-0.5 text-sm text-pretty">
                Lorem, ipsum dolor sit amet consectetur adipisicing elit. Ea, distinctio.
              </p>
            </div>
          </label>
        </div>
      </fieldset>
    </div>
  )
}
