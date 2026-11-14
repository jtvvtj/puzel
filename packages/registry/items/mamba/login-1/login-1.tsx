export interface Login1Props {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Login1({ title = "Sign in to your account", buttonText = "Sign in", className }: Login1Props) {
  return (
    <div className={className ? "flex flex-col w-full max-w-md p-12 space-y-4 text-center bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex flex-col w-full max-w-md p-12 space-y-4 text-center bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <h1 className="text-3xl font-semibold">{title}</h1>
      <a href="#" className="text-sm text-gray-600 dark:text-gray-400">Or start your free trial</a>
      <form className="space-y-4">
        <div className="flex flex-col">
          <label htmlFor="email" className="sr-only">Email address</label>
          {" "}
          <input
            className="rounded-t-md border-gray-400 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 focus:ring-violet-600 dark:focus:ring-violet-400 focus:border-violet-600 dark:focus:border-violet-400 focus:ring-2"
            id="email"
            type="email"
            placeholder="Email address"
          />
          {" "}
          <label htmlFor="password" className="sr-only">Password</label>
          {" "}
          <input
            className="-mt-1 rounded-b-md border-gray-400 dark:border-gray-600 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 focus:ring-violet-600 dark:focus:ring-violet-400 focus:border-violet-600 dark:focus:border-violet-400 focus:ring-2"
            id="password"
            type="text"
            placeholder="Password"
          />
        </div>
        <div className="flex justify-between">
          <div className="flex items-center">
            <input
              type="checkbox"
              name="remember"
              id="remember"
              aria-label="Remember me"
              className="mr-1 rounded-xs focus:ring-violet-600 dark:focus:ring-violet-400 focus:border-violet-600 dark:focus:border-violet-400 focus:ring-2 accent-violet-600 dark:accent-violet-400"
            />
            {" "}
            <label htmlFor="remember" className="text-sm text-gray-600 dark:text-gray-400">
              Remember me
            </label>
          </div>
          <a href="#" className="text-sm text-gray-600 dark:text-gray-400">Forgot your password?</a>
        </div>
        <button
          type="button"
          className="px-8 py-3 space-x-2 font-semibold rounded-sm bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
        >
          {buttonText}
        </button>
      </form>
    </div>
  )
}
