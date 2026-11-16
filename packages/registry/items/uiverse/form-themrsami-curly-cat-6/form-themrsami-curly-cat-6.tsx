export interface FormThemrsamiCurlyCat6Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormThemrsamiCurlyCat6({ text = "Subscribe", className }: FormThemrsamiCurlyCat6Props) {
  return (
    <div className={className ? "flex flex-col items-center justify-center h-screen dark " + className : "flex flex-col items-center justify-center h-screen dark"}>
      <div className="w-full max-w-md bg-gray-800 rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-200 mb-4">Subscribe to Our Newsletter</h2>
        <form onSubmit={(e) => e.preventDefault()} className="flex flex-col">
          <input
            placeholder="Enter your email address"
            className="bg-gray-700 text-gray-200 border-0 rounded-md p-2 mb-4 focus:bg-gray-600 focus:outline-none focus:ring-1 focus:ring-blue-500 transition ease-in-out duration-150"
            type="email"
          />
          {" "}
          <button
            className="bg-gradient-to-r from-green-500 to-blue-500 text-white font-bold py-2 px-4 rounded-md mt-4 hover:bg-green-600 hover:to-blue-600 transition ease-in-out duration-150"
            type="submit"
          >
            {text}
          </button>
        </form>
        <div className="flex justify-center mt-4">
          <a className="text-sm text-gray-400 hover:underline" href="#">Privacy Policy</a>
        </div>
      </div>
    </div>
  )
}
