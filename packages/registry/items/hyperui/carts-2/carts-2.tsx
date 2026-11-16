export interface Carts2Props {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function Carts2({ title = "Basic Tee 6-Pack", buttonText = "View my cart (2)", className }: Carts2Props) {
  return (
    <div className={className ? "flex justify-end w-full " + className : "flex justify-end w-full"}>
      <div
        className="relative w-screen max-w-sm border border-gray-300 bg-gray-100 px-4 py-8 sm:px-6 lg:px-8 dark:border-gray-600 dark:bg-gray-800"
        aria-modal="true"
        role="dialog"
        aria-label="Shopping cart"
        tabIndex={-1}
      >
        <button className="absolute inset-e-4 top-4 text-gray-600 transition hover:scale-110 dark:text-gray-300">
          <span className="sr-only">Close cart</span>
          {" "}
          <svg
            aria-hidden="true"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.5"
            stroke="currentColor"
            className="size-5"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <div className="mt-4 space-y-6">
          <ul className="space-y-4">
            <li className="flex items-center gap-4">
              <img
                src="https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&q=80&w=1160"
                alt=""
                className="size-16 rounded-sm object-cover"
              />
              <div>
                <h3 className="text-sm text-gray-900 dark:text-white">{title}</h3>
                <dl className="mt-0.5 space-y-px text-[10px] text-gray-600 dark:text-gray-300">
                  <div><dt className="inline">Size:</dt><dd className="inline">XXS</dd></div>
                  <div><dt className="inline">Color:</dt><dd className="inline">White</dd></div>
                </dl>
              </div>
              <div className="flex flex-1 items-center justify-end gap-2">
                <form>
                  <label htmlFor="Line1Qty" className="sr-only">Quantity</label>
                  {" "}
                  <input
                    type="number"
                    min="1"
                    defaultValue="1"
                    id="Line1Qty"
                    className="h-8 w-12 rounded-sm border-gray-300 bg-white p-0 text-center text-xs text-gray-700 [-moz-appearance:textfield] focus:outline-hidden dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200 [&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </form>
                <button className="text-gray-600 transition hover:text-red-600 dark:text-gray-300 dark:hover:text-red-300">
                  <span className="sr-only">Remove item</span>
                  {" "}
                  <svg
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="1.5"
                    stroke="currentColor"
                    className="size-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                    />
                  </svg>
                </button>
              </div>
            </li>
            <li className="flex items-center gap-4">
              <img
                src="https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&q=80&w=1160"
                alt=""
                className="size-16 rounded-sm object-cover"
              />
              <div>
                <h3 className="text-sm text-gray-900 dark:text-white">Basic Tee 6-Pack</h3>
                <dl className="mt-0.5 space-y-px text-[10px] text-gray-600 dark:text-gray-300">
                  <div><dt className="inline">Size:</dt><dd className="inline">XXS</dd></div>
                  <div><dt className="inline">Color:</dt><dd className="inline">White</dd></div>
                </dl>
              </div>
              <div className="flex flex-1 items-center justify-end gap-2">
                <form>
                  <label htmlFor="Line2Qty" className="sr-only">Quantity</label>
                  {" "}
                  <input
                    type="number"
                    min="1"
                    defaultValue="1"
                    id="Line2Qty"
                    className="h-8 w-12 rounded-sm border-gray-300 bg-white p-0 text-center text-xs text-gray-700 [-moz-appearance:textfield] focus:outline-hidden dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200 [&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </form>
                <button className="text-gray-600 transition hover:text-red-600 dark:text-gray-300 dark:hover:text-red-300">
                  <span className="sr-only">Remove item</span>
                  {" "}
                  <svg
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="1.5"
                    stroke="currentColor"
                    className="size-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                    />
                  </svg>
                </button>
              </div>
            </li>
            <li className="flex items-center gap-4">
              <img
                src="https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&q=80&w=1160"
                alt=""
                className="size-16 rounded-sm object-cover"
              />
              <div>
                <h3 className="text-sm text-gray-900 dark:text-white">Basic Tee 6-Pack</h3>
                <dl className="mt-0.5 space-y-px text-[10px] text-gray-600 dark:text-gray-300">
                  <div><dt className="inline">Size:</dt><dd className="inline">XXS</dd></div>
                  <div><dt className="inline">Color:</dt><dd className="inline">White</dd></div>
                </dl>
              </div>
              <div className="flex flex-1 items-center justify-end gap-2">
                <form>
                  <label htmlFor="Line3Qty" className="sr-only">Quantity</label>
                  {" "}
                  <input
                    type="number"
                    min="1"
                    defaultValue="2"
                    id="Line3Qty"
                    className="h-8 w-12 rounded-sm border-gray-300 bg-white p-0 text-center text-xs text-gray-700 [-moz-appearance:textfield] focus:outline-hidden dark:border-gray-600 dark:bg-gray-900 dark:text-gray-200 [&::-webkit-inner-spin-button]:m-0 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:m-0 [&::-webkit-outer-spin-button]:appearance-none"
                  />
                </form>
                <button className="text-gray-600 transition hover:text-red-600 dark:text-gray-300 dark:hover:text-red-300">
                  <span className="sr-only">Remove item</span>
                  {" "}
                  <svg
                    aria-hidden="true"
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth="1.5"
                    stroke="currentColor"
                    className="size-4"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                    />
                  </svg>
                </button>
              </div>
            </li>
          </ul>
          <div className="space-y-4 text-center">
            <a
              href="#"
              className="block rounded-sm border border-gray-300 bg-gray-50 px-5 py-3 text-sm text-gray-700 transition-colors hover:text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-gray-200 dark:hover:text-white"
            >
              {buttonText}
            </a>
            {" "}
            <a
              href="#"
              className="block rounded-sm border border-blue-600 bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-blue-700 hover:bg-blue-700 dark:border-blue-300 dark:bg-blue-300 dark:text-gray-900 dark:hover:border-blue-200 dark:hover:bg-blue-200"
            >
              Checkout
            </a>
            {" "}
            <a
              href="#"
              className="inline-block text-sm text-gray-600 underline underline-offset-4 transition-colors hover:text-gray-700 dark:text-gray-300 dark:hover:text-gray-200"
            >
              Continue shopping
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
