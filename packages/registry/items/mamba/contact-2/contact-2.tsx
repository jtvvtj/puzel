export interface Contact2Props {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Contact2({ title = "Let's talk!", buttonText = "Send Message", className }: Contact2Props) {
  return (
    <div className={className ? "grid max-w-screen-xl grid-cols-1 gap-8 px-8 py-16 mx-auto rounded-lg md:grid-cols-2 md:px-12 lg:px-16 xl:px-32 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "grid max-w-screen-xl grid-cols-1 gap-8 px-8 py-16 mx-auto rounded-lg md:grid-cols-2 md:px-12 lg:px-16 xl:px-32 bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="flex flex-col justify-between">
        <div className="space-y-2">
          <h2 className="text-4xl font-bold leading-tight lg:text-5xl">{title}</h2>
          <div className="text-gray-600 dark:text-gray-400">Vivamus in nisl metus? Phasellus.</div>
        </div>
        <img
          src="https://cdn.jsdelivr.net/gh/Microwawe/mamba-ui@master/src/assets/svg/doodle.svg"
          alt=""
          className="p-6 h-52 md:h-64"
        />
      </div>
      <form className="space-y-6">
        <div>
          <label htmlFor="name" className="text-sm">Full name</label>
          {" "}
          <input
            id="name"
            className="w-full p-3 rounded-sm bg-gray-100 dark:bg-gray-800"
            type="text"
            placeholder=""
          />
        </div>
        <div className="">
          <label htmlFor="email" className="text-sm">Email</label>
          {" "}
          <input
            id="email"
            className="w-full p-3 rounded-sm bg-gray-100 dark:bg-gray-800"
            type="email"
          />
        </div>
        <div className="">
          <label htmlFor="message" className="text-sm">Message</label>
          {" "}
          <textarea
            id="message"
            rows={3}
            className="w-full p-3 rounded-sm bg-gray-100 dark:bg-gray-800"
          />
        </div>
        <button
          type="submit"
          className="w-full p-3 text-sm font-bold tracking-wide uppercase rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
        >
          {buttonText}
        </button>
      </form>
    </div>
  )
}
