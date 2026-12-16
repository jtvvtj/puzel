export interface NeoCards4Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Etiqueta */
  label?: string
  /** Clase CSS */
  className?: string
}

export function NeoCards4({ title = "Retro Window", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Magnam nihil, sit quod quos quibusdam quam ducimus dolore necessitatibus delectus perspiciatis.", label = "System Message", className }: NeoCards4Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <article className="border-2 border-black bg-white text-black shadow-[4px_4px_0_0,8px_8px_0_0] shadow-black dark:border-white dark:bg-gray-900 dark:text-white dark:shadow-white">
        <div className="bg-yellow-200 p-3 dark:bg-yellow-700">
          <div className="flex items-center justify-between">
            <strong className="text-xs/none font-bold uppercase">{label}</strong>
            <div className="flex gap-1">
              <div className="size-3 border-2 border-black bg-white dark:border-white dark:bg-gray-900" />
              <div className="size-3 border-2 border-black bg-white dark:border-white dark:bg-gray-900" />
            </div>
          </div>
        </div>
        <div className="border-t-2 border-black p-4 sm:p-6 dark:border-white">
          <h3 className="text-lg font-semibold">{title}</h3>
          <p className="mt-2 text-sm text-pretty">{description}</p>
        </div>
      </article>
    </div>
  )
}
