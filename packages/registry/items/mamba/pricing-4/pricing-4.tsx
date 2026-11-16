export interface Pricing4Props {
  /** Título */
  title?: string
  /** Clase CSS */
  className?: string
}

export function Pricing4({ title = "Starter", className }: Pricing4Props) {
  return (
    <section className={className ? "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100 " + className : "bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-100"}>
      <div className="container mx-auto p-6 overflow-x-auto">
        <table className="w-full">
          <caption className="sr-only">Pricing plan comparison</caption>
          <thead>
            <tr>
              <th />
              <th scope="col">
                <h2 className="px-2 text-lg font-medium">{title}</h2>
                <p className="mb-3">
                  <span className="text-2xl font-bold sm:text-4xl text-gray-900 dark:text-gray-50">
                    0€
                  </span>
                  {" "}
                  <span className="font-medium text-gray-600 dark:text-gray-400">/mo</span>
                </p>
              </th>
              <th scope="col">
                <h2 className="px-2 text-lg font-medium">Standard</h2>
                <p className="mb-3">
                  <span className="text-2xl font-bold sm:text-4xl text-gray-900 dark:text-gray-50">
                    19€
                  </span>
                  {" "}
                  <span className="font-medium text-gray-600 dark:text-gray-400">/mo</span>
                </p>
              </th>
              <th scope="col">
                <h2 className="px-2 text-lg font-medium">Premium</h2>
                <p className="mb-3">
                  <span className="text-2xl font-bold sm:text-4xl text-gray-900 dark:text-gray-50">
                    49€
                  </span>
                  {" "}
                  <span className="font-medium text-gray-600 dark:text-gray-400">/mo</span>
                </p>
              </th>
            </tr>
          </thead>
          <tbody className="space-y-6 text-center divide-y divide-gray-300 dark:divide-gray-700">
            <tr>
              <th className="text-left" scope="row"><h3 className="py-3">Euismod</h3></th>
              <td className=""><span className="block text-sm">1</span></td>
              <td className=""><span className="block text-sm">10</span></td>
              <td className=""><span className="block text-sm">100</span></td>
            </tr>
            <tr>
              <th className="text-left" scope="row"><h3 className="py-3">Principes et</h3></th>
              <td className=""><span className="block text-sm">0,5 GB</span></td>
              <td className=""><span className="block text-sm">5 GB</span></td>
              <td className=""><span className="block text-sm">500 GB</span></td>
            </tr>
            <tr>
              <th className="text-left" scope="row"><h3 className="py-3">Et mel porro</h3></th>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-violet-600 dark:text-violet-400"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Included in Free plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-violet-600 dark:text-violet-400"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Included in Standard plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-violet-600 dark:text-violet-400"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Included in Premium plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
            </tr>
            <tr>
              <th className="text-left" scope="row"><h3 className="py-3">Veniam suscipiantur</h3></th>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-gray-400 dark:text-gray-600"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Not included in Free plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-violet-600 dark:text-violet-400"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Included in Standard plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-violet-600 dark:text-violet-400"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Included in Premium plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
            </tr>
            <tr>
              <th className="text-left" scope="row"><h3 className="py-3">Ornatus tacimates</h3></th>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-gray-400 dark:text-gray-600"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Not included in Free plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-gray-400 dark:text-gray-600"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Not included in Standard plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-violet-600 dark:text-violet-400"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Included in Premium plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
            </tr>
            <tr>
              <th className="text-left" scope="row">
                <h3 className="py-3">Aliquam fastidii in mei</h3>
              </th>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-gray-400 dark:text-gray-600"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Not included in Free plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-gray-400 dark:text-gray-600"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Not included in Standard plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
              <td className="">
                <svg
                  className="w-5 h-5 mx-auto text-violet-600 dark:text-violet-400"
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  aria-label="Included in Premium plan"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                    clipRule="evenodd"
                  />
                </svg>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}
