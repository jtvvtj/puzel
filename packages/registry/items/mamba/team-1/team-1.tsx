export interface Team1Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Team1({ title = "Our team", description = "At a assumenda quas cum earum ut itaque commodi saepe rem aspernatur quam natus quis nihil quod, hic explicabo doloribus magnam neque, exercitationem eius sunt!", className }: Team1Props) {
  return (
    <section className={className ? "py-6 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "py-6 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container flex flex-col items-center justify-center p-4 mx-auto space-y-8 sm:p-10">
        <h1 className="text-4xl font-bold leading-none text-center sm:text-5xl">{title}</h1>
        <p className="max-w-2xl text-center text-gray-600 dark:text-gray-400">{description}</p>
        <div className="flex flex-row flex-wrap-reverse justify-center">
          <div className="flex flex-col justify-center m-8 text-center">
            <img
              className="self-center shrink-0 w-24 h-24 mb-4 bg-center bg-cover rounded-full bg-gray-500"
              src="https://picsum.photos/seed/mamba73/100/100"
              alt=""
            />
            <p className="text-xl font-semibold leading-tight">Leroy Jenkins</p>
            <p className="text-gray-600 dark:text-gray-400">Visual Designer</p>
          </div>
          <div className="flex flex-col justify-center m-8 text-center">
            <img
              className="self-center shrink-0 w-24 h-24 mb-4 bg-center bg-cover rounded-full bg-gray-500"
              src="https://picsum.photos/seed/mamba74/100/100"
              alt=""
            />
            <p className="text-xl font-semibold leading-tight">Leroy Jenkins</p>
            <p className="text-gray-600 dark:text-gray-400">Visual Designer</p>
          </div>
          <div className="flex flex-col justify-center m-8 text-center">
            <img
              className="self-center shrink-0 w-24 h-24 mb-4 bg-center bg-cover rounded-full bg-gray-500"
              src="https://picsum.photos/seed/mamba75/100/100"
              alt=""
            />
            <p className="text-xl font-semibold leading-tight">Leroy Jenkins</p>
            <p className="text-gray-600 dark:text-gray-400">Visual Designer</p>
          </div>
          <div className="flex flex-col justify-center m-8 text-center">
            <img
              className="self-center shrink-0 w-24 h-24 mb-4 bg-center bg-cover rounded-full bg-gray-500"
              src="https://picsum.photos/seed/mamba76/100/100"
              alt=""
            />
            <p className="text-xl font-semibold leading-tight">Leroy Jenkins</p>
            <p className="text-gray-600 dark:text-gray-400">Visual Designer</p>
          </div>
          <div className="flex flex-col justify-center m-8 text-center">
            <img
              className="self-center shrink-0 w-24 h-24 mb-4 bg-center bg-cover rounded-full bg-gray-500"
              src="https://picsum.photos/seed/mamba77/100/100"
              alt=""
            />
            <p className="text-xl font-semibold leading-tight">Leroy Jenkins</p>
            <p className="text-gray-600 dark:text-gray-400">Visual Designer</p>
          </div>
          <div className="flex flex-col justify-center m-8 text-center">
            <img
              className="self-center shrink-0 w-24 h-24 mb-4 bg-center bg-cover rounded-full bg-gray-500"
              src="https://picsum.photos/seed/mamba78/100/100"
              alt=""
            />
            <p className="text-xl font-semibold leading-tight">Leroy Jenkins</p>
            <p className="text-gray-600 dark:text-gray-400">Visual Designer</p>
          </div>
        </div>
      </div>
    </section>
  )
}
