export interface Login3Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Login3({ title = "Sign in", className }: Login3Props) {
  return (
    <div className={className ? "flex flex-col max-w-md p-6 rounded-md sm:p-10 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100 " + className : "flex flex-col max-w-md p-6 rounded-md sm:p-10 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"}>
      <div className="mb-8 text-center">
        <h1 className="my-3 text-4xl font-bold">{title}</h1>
        <p className="text-sm text-gray-600 dark:text-gray-400">Sign in to access your account</p>
      </div>
      <form className="space-y-12" {...{ action: "" }}>
        <div className="space-y-4">
          <div className="">
            <label htmlFor="email" className="block mb-2 text-sm">Email address</label>
            {" "}
            <input
              type="email"
              name="email"
              id="email"
              placeholder="leroy@jenkins.com"
              className="w-full px-3 py-2 border rounded-md border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"
            />
          </div>
          <div className="">
            <div className="flex justify-between mb-2">
              <label htmlFor="password" className="text-sm">Password</label>
              {" "}
              <a
                rel="noopener noreferrer"
                href="#"
                className="text-xs hover:underline text-gray-600 dark:text-gray-400"
              >
                Forgot password?
              </a>
            </div>
            <input
              type="password"
              name="password"
              id="password"
              placeholder="*****"
              className="w-full px-3 py-2 border rounded-md border-gray-300 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100"
            />
          </div>
        </div>
        <div className="space-y-2">
          <div className="">
            <button
              type="button"
              className="w-full px-8 py-3 font-semibold rounded-md bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
            >
              Sign in
            </button>
          </div>
          <p className="px-6 text-sm text-center text-gray-600 dark:text-gray-400">
            Don't have an account yet?{" "}
            <a
              rel="noopener noreferrer"
              href="#"
              className="hover:underline text-violet-600 dark:text-violet-400"
            >
              Sign up
            </a>
            {" "}.
          </p>
        </div>
      </form>
    </div>
  )
}
