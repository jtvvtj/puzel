export interface ContactForms1Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function ContactForms1({ buttonText = "Send Message", className }: ContactForms1Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <form
        className="mx-auto max-w-md space-y-4 rounded-lg border border-gray-300 bg-gray-100 p-6 dark:border-gray-600 dark:bg-gray-800"
        {...{ action: "#" }}
      >
        <div>
          <label className="block text-sm font-medium text-gray-900 dark:text-white" htmlFor="name">
            Name
          </label>
          {" "}
          <input
            className="mt-1 w-full rounded-lg border-gray-300 focus:border-indigo-500 focus:outline-hidden dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            id="name"
            type="text"
            placeholder="Your name"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-900 dark:text-white" htmlFor="email">
            Email
          </label>
          {" "}
          <input
            className="mt-1 w-full rounded-lg border-gray-300 focus:border-indigo-500 focus:outline-hidden dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            id="email"
            type="email"
            placeholder="Your email"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-900 dark:text-white" htmlFor="message">
            Message
          </label>
          {" "}
          <textarea
            className="mt-1 w-full resize-none rounded-lg border-gray-300 focus:border-indigo-500 focus:outline-hidden dark:border-gray-600 dark:bg-gray-900 dark:text-white"
            id="message"
            rows={4}
            placeholder="Your message"
          />
        </div>
        <button
          className="block w-full rounded-lg border border-indigo-600 bg-indigo-600 px-12 py-3 text-sm font-medium text-white transition-colors hover:bg-transparent hover:text-indigo-600 dark:hover:bg-indigo-700 dark:hover:text-white"
          type="submit"
        >
          {buttonText}
        </button>
      </form>
    </div>
  )
}
