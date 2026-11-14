export interface Timelines3Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Timelines3({ title = "Kickoff", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Fuga officiis tempora ipsum adipisci tenetur sunt quae exercitationem sed pariatur porro!", className }: Timelines3Props) {
  return (
    <div className={className ? "mx-auto max-w-5xl w-full " + className : "mx-auto max-w-5xl w-full"}>
      <ol className="relative flex gap-8 before:absolute before:-mt-px before:h-0.5 before:w-full before:rounded-full before:bg-gray-200 dark:before:bg-gray-700">
        <li className="relative -mt-1.5">
          <span className="block size-3 rounded-full bg-blue-600" />
          <div className="mt-4">
            <time className="text-xs/none font-medium text-gray-700 dark:text-gray-200">
              12/02/2025
            </time>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
            <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-200">{description}</p>
          </div>
        </li>
        <li className="relative -mt-1.5">
          <span className="block size-3 rounded-full bg-blue-600" />
          <div className="mt-4">
            <time className="text-xs/none font-medium text-gray-700 dark:text-gray-200">
              15/03/2025
            </time>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">First Milestone</h3>
            <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-200">
              Lorem ipsum dolor sit amet consectetur adipisicing elit. Fuga officiis tempora ipsum adipisci tenetur sunt quae exercitationem sed pariatur porro!
            </p>
          </div>
        </li>
        <li className="relative -mt-1.5">
          <span className="block size-3 rounded-full bg-blue-600" />
          <div className="mt-4">
            <time className="text-xs/none font-medium text-gray-700 dark:text-gray-200">
              24/04/2025
            </time>
            <h3 className="text-lg font-bold text-gray-900 dark:text-white">Launch</h3>
            <p className="mt-0.5 text-sm text-gray-700 dark:text-gray-200">
              Lorem ipsum dolor sit amet consectetur adipisicing elit. Fuga officiis tempora ipsum adipisci tenetur sunt quae exercitationem sed pariatur porro!
            </p>
          </div>
        </li>
      </ol>
    </div>
  )
}
