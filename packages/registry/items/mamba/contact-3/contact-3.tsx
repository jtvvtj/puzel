export interface Contact3Props {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Contact3({ title = "Contact us", buttonText = "Send", className }: Contact3Props) {
  return (
    <section className={className ? "p-6 text-gray-800 dark:text-gray-100 " + className : "p-6 text-gray-800 dark:text-gray-100"}>
      <form className="container w-full max-w-xl p-8 mx-auto space-y-6 rounded-md shadow-sm bg-gray-50 dark:bg-gray-900">
        <h2 className="w-full text-3xl font-bold leading-tight">{title}</h2>
        <div>
          <label htmlFor="name" className="block mb-1 ml-1">Name</label>
          {" "}
          <input
            className="block w-full p-2 rounded-sm focus:outline-hidden focus:ring-3 focus:ring-violet-600/25 dark:focus:ring-violet-400 bg-gray-100 dark:bg-gray-800"
            id="name"
            type="text"
            placeholder="Your name"
            required
          />
        </div>
        <div>
          <label htmlFor="email" className="block mb-1 ml-1">Email</label>
          {" "}
          <input
            className="block w-full p-2 rounded-sm focus:outline-hidden focus:ring-3 focus:ring-violet-600/25 dark:focus:ring-violet-400 bg-gray-100 dark:bg-gray-800"
            id="email"
            type="email"
            placeholder="Your email"
            required
          />
        </div>
        <div>
          <label htmlFor="message" className="block mb-1 ml-1">Message</label>
          {" "}
          <textarea
            className="block w-full p-2 rounded-sm autoexpand focus:outline-hidden focus:ring-3 focus:ring-violet-600/25 dark:focus:ring-violet-400 bg-gray-100 dark:bg-gray-800"
            id="message"
            placeholder="Message..."
            {...{ type: "text" }}
          />
        </div>
        <div className="">
          <button
            className="w-full px-4 py-2 font-bold rounded-sm shadow-sm focus:outline-hidden focus:ring-3 hover:ring-3 bg-violet-600 dark:bg-violet-400 focus:ring-violet-600/50 dark:focus:ring-violet-400 hover:ring-violet-600 dark:hover:ring-violet-400 text-gray-50 dark:text-gray-900"
            type="submit"
          >
            {buttonText}
          </button>
        </div>
      </form>
    </section>
  )
}
