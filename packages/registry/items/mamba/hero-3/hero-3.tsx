export interface Hero3Props {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Hero3({ title = "Build it with Mamba", buttonText = "Join the waitlist", className }: Hero3Props) {
  return (
    <section className={className ? "p-6 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "p-6 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container grid gap-6 mx-auto text-center lg:grid-cols-2 xl:grid-cols-5">
        <div className="w-full px-6 py-16 rounded-md sm:px-12 md:px-16 xl:col-span-2 bg-gray-50 dark:bg-gray-900">
          <span className="block mb-2 text-violet-600 dark:text-violet-400">Mamba design system</span>
          <h1 className="text-5xl font-extrabold text-gray-900 dark:text-gray-50">{title}</h1>
          <p className="my-8">
            <span className="font-medium text-gray-900 dark:text-gray-50">Modular and versatile.</span>
            {" "}Fugit vero facilis dolor sit neque cupiditate minus esse accusamus cumque at.
          </p>
          <form className="self-stretch space-y-3" {...{ action: "" }}>
            <div className="">
              <label className="text-sm sr-only" htmlFor="name">Your name</label>
              {" "}
              <input
                id="name"
                type="text"
                className="w-full rounded-md focus:ring-3 focus:ring-violet-600 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder="Your name"
              />
            </div>
            <div className="">
              <label className="text-sm sr-only" htmlFor="lastname">Email address</label>
              {" "}
              <input
                id="lastname"
                type="text"
                className="w-full rounded-md focus:ring-3 focus:ring-violet-600 dark:focus:ring-violet-400 border-gray-300 dark:border-gray-700"
                placeholder="Email address"
              />
            </div>
            <button
              type="button"
              className="w-full py-2 font-semibold rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
            >
              {buttonText}
            </button>
          </form>
        </div>
        <img
          src="https://picsum.photos/seed/mamba65/480/360"
          alt=""
          className="object-cover w-full rounded-md xl:col-span-3 bg-gray-500"
        />
      </div>
    </section>
  )
}
