export interface NeoTabs4Props {
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function NeoTabs4({ description = "Lorem, ipsum dolor sit amet consectetur adipisicing elit. Deserunt similique, quae hic dicta quo facere facilis praesentium a sunt, est quia pariatur nam, modi aut minus iste odio consectetur molestias iusto cupiditate ullam laborum veniam quos officia. Quos, temporibus perspiciatis!", buttonText = "General", className }: NeoTabs4Props) {
  return (
    <div className={className ? "mx-auto max-w-3xl w-full " + className : "mx-auto max-w-3xl w-full"}>
      <div className="flex gap-8">
        <div className="border-r-2 border-black py-2 dark:border-white">
          <div role="tablist" className="-mr-0.5 flex flex-col">
            <button
              role="tab"
              aria-selected="true"
              className="border-2 border-black bg-yellow-200 px-6 py-2 font-semibold text-black focus:ring-2 focus:ring-yellow-300 focus:outline-hidden dark:border-white dark:bg-yellow-700 dark:text-white dark:focus:ring-yellow-600"
            >
              {buttonText}
            </button>
            {" "}
            <button
              role="tab"
              aria-selected="false"
              className="border-2 border-transparent px-6 py-2 font-semibold text-black hover:bg-black hover:text-white focus:ring-2 focus:ring-yellow-300 focus:outline-hidden dark:text-white dark:hover:bg-white dark:hover:text-gray-900 dark:focus:ring-yellow-600"
            >
              Privacy
            </button>
            {" "}
            <button
              role="tab"
              aria-selected="false"
              className="border-2 border-transparent px-6 py-2 font-semibold text-black hover:bg-black hover:text-white focus:ring-2 focus:ring-yellow-300 focus:outline-hidden dark:text-white dark:hover:bg-white dark:hover:text-gray-900 dark:focus:ring-yellow-600"
            >
              Security
            </button>
          </div>
        </div>
        <div role="tabpanel" className="flex-1 py-2">
          <p className="text-black dark:text-white">{description}</p>
        </div>
      </div>
    </div>
  )
}
