export interface Steps3Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Steps3({ title = "Building with Mamba is simple", className }: Steps3Props) {
  return (
    <section className={className ? "p-6 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "p-6 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container mx-auto">
        <span className="block mb-2 text-xs font-medium tracking-widest text-center uppercase text-violet-600 dark:text-violet-400">
          How it works
        </span>
        <h2 className="text-5xl font-bold text-center text-gray-900 dark:text-gray-50">{title}</h2>
        <div className="grid gap-6 my-16 lg:grid-cols-3">
          <div className="flex flex-col p-8 space-y-4 rounded-md bg-gray-50 dark:bg-gray-900">
            <div className="flex items-center justify-center shrink-0 w-12 h-12 text-xl font-bold rounded-full bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
              1
            </div>
            <p className="text-2xl font-semibold">
              <b>Nulla.</b>
              {" "}Nostrum, corrupti blanditiis. Illum, architecto?
            </p>
          </div>
          <div className="flex flex-col p-8 space-y-4 rounded-md bg-gray-50 dark:bg-gray-900">
            <div className="flex items-center justify-center shrink-0 w-12 h-12 text-xl font-bold rounded-full bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
              2
            </div>
            <p className="text-2xl font-semibold">
              <b>Accusantium.</b>
              {" "}Vitae saepe atque neque sunt eius dolor veniam alias debitis?
            </p>
          </div>
          <div className="flex flex-col p-8 space-y-4 rounded-md bg-gray-50 dark:bg-gray-900">
            <div className="flex items-center justify-center shrink-0 w-12 h-12 text-xl font-bold rounded-full bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900">
              3
            </div>
            <p className="text-2xl font-semibold">
              <b>Maxime.</b>
              {" "}Expedita temporibus culpa reprehenderit doloribus consectetur odio!
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}
