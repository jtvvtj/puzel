export interface DetailsList4Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DetailsList4({ text = "Lorem ipsum dolor, sit amet consectetur adipisicing elit. Et facilis debitis explicabo doloremque impedit nesciunt dolorem facere, dolor quasi veritatis quia fugit aperiam aspernatur neque molestiae labore aliquam soluta architecto?", className }: DetailsList4Props) {
  return (
    <div className={className ? "mx-auto max-w-3xl w-full " + className : "mx-auto max-w-3xl w-full"}>
      <div className="flow-root">
        <dl className="-my-3 divide-y divide-gray-200 rounded border border-gray-200 text-sm *:even:bg-gray-50 dark:divide-gray-700 dark:border-gray-800 dark:*:even:bg-gray-800">
          <div className="grid grid-cols-1 gap-1 p-3 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-gray-900 dark:text-white">Title</dt>
            <dd className="text-gray-700 sm:col-span-2 dark:text-gray-200">Mr</dd>
          </div>
          <div className="grid grid-cols-1 gap-1 p-3 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-gray-900 dark:text-white">Name</dt>
            <dd className="text-gray-700 sm:col-span-2 dark:text-gray-200">John Frusciante</dd>
          </div>
          <div className="grid grid-cols-1 gap-1 p-3 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-gray-900 dark:text-white">Occupation</dt>
            <dd className="text-gray-700 sm:col-span-2 dark:text-gray-200">Guitarist</dd>
          </div>
          <div className="grid grid-cols-1 gap-1 p-3 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-gray-900 dark:text-white">Salary</dt>
            <dd className="text-gray-700 sm:col-span-2 dark:text-gray-200">$1,000,000+</dd>
          </div>
          <div className="grid grid-cols-1 gap-1 p-3 sm:grid-cols-3 sm:gap-4">
            <dt className="font-medium text-gray-900 dark:text-white">Bio</dt>
            <dd className="text-gray-700 sm:col-span-2 dark:text-gray-200">{text}</dd>
          </div>
        </dl>
      </div>
    </div>
  )
}
