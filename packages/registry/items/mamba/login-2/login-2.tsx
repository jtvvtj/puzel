export interface Login2Props {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Login2({ buttonText = "Login", className }: Login2Props) {
  return (
    <div className={className ? "flex items-center justify-center text-center bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex items-center justify-center text-center bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <form
        className="flex flex-col w-full max-w-lg p-12 rounded-sm shadow-lg text-gray-800 dark:text-gray-100"
        {...{ action: "" }}
      >
        <label className="self-start text-xs font-semibold" htmlFor="username">Username or Email</label>
        {" "}
        <input
          id="username"
          className="flex items-center h-12 px-4 mt-2 rounded-sm text-custom-dark focus:outline-hidden focus:ring-2 focus:border-violet-600 dark:focus:border-violet-400 focus:ring-violet-600 dark:focus:ring-violet-400"
          type="text"
        />
        {" "}
        <label className="self-start mt-3 text-xs font-semibold" htmlFor="password">Password</label>
        {" "}
        <input
          id="password"
          className="flex items-center h-12 px-4 mt-2 rounded-sm text-custom-dark focus:outline-hidden focus:ring-2 focus:border-violet-600 dark:focus:border-violet-400 focus:ring-violet-600 dark:focus:ring-violet-400"
          type="password"
        />
        {" "}
        <button
          className="flex items-center justify-center h-12 px-6 mt-8 text-sm font-semibold rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
          type="submit"
        >
          {buttonText}
        </button>
        <div className="flex justify-center mt-6 space-x-2 text-xs">
          <a className="text-gray-600 dark:text-gray-400" rel="noopener noreferrer" href="#">
            Forgot Password?
          </a>
          {" "}
          <span className="text-gray-600 dark:text-gray-400">/</span>
          {" "}
          <a className="text-gray-600 dark:text-gray-400" rel="noopener noreferrer" href="#">Sign Up</a>
        </div>
      </form>
    </div>
  )
}
