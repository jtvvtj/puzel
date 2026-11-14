export interface Tables01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Tables01({ text = "Sign Up", className }: Tables01Props) {
  return (
    <section className={className ? "bg-white py-20 lg:py-[120px] dark:bg-[#111928] " + className : "bg-white py-20 lg:py-[120px] dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="-mx-4 flex flex-wrap">
          <div className="w-full px-4">
            <div className="max-w-full overflow-x-auto">
              <table className="w-full table-auto">
                <thead>
                  <tr className="bg-[#3758F9] text-center">
                    <th className="w-1/6 min-w-[160px] border-l border-transparent px-3 py-4 text-lg font-medium text-white lg:px-4 lg:py-7">
                      TLD
                    </th>
                    <th className="w-1/6 min-w-[160px] px-3 py-4 text-lg font-medium text-white lg:px-4 lg:py-7">
                      Duration
                    </th>
                    <th className="w-1/6 min-w-[160px] px-3 py-4 text-lg font-medium text-white lg:px-4 lg:py-7">
                      Registration
                    </th>
                    <th className="w-1/6 min-w-[160px] px-3 py-4 text-lg font-medium text-white lg:px-4 lg:py-7">
                      Renewal
                    </th>
                    <th className="w-1/6 min-w-[160px] px-3 py-4 text-lg font-medium text-white lg:px-4 lg:py-7">
                      Transfer
                    </th>
                    <th className="w-1/6 min-w-[160px] border-r border-transparent px-3 py-4 text-lg font-medium text-white lg:px-4 lg:py-7">
                      Register
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border-b border-l border-[#E8E8E8] bg-[#F3F6FF] px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#374151] dark:text-[#D1D5DB]">
                      .com
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-white px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#1F2A37] dark:text-[#D1D5DB]">
                      1 Year
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-[#F3F6FF] px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#374151] dark:text-[#D1D5DB]">
                      $75.00
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-white px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#1F2A37] dark:text-[#D1D5DB]">
                      $5.00
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-[#F3F6FF] px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#374151] dark:text-[#D1D5DB]">
                      $10.00
                    </td>
                    <td className="border-b border-r border-[#E8E8E8] bg-white px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#1F2A37] dark:text-[#D1D5DB]">
                      <a
                        href="#"
                        className="inline-block rounded-md border border-[#3758F9] px-6 py-2.5 font-medium text-[#3758F9] hover:bg-[#3758F9] hover:text-white"
                      >
                        {text}
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="border-b border-l border-[#E8E8E8] bg-[#F3F6FF] px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#374151] dark:text-[#D1D5DB]">
                      .com
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-white px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#1F2A37] dark:text-[#D1D5DB]">
                      1 Year
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-[#F3F6FF] px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#374151] dark:text-[#D1D5DB]">
                      $75.00
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-white px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#1F2A37] dark:text-[#D1D5DB]">
                      $5.00
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-[#F3F6FF] px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#374151] dark:text-[#D1D5DB]">
                      $10.00
                    </td>
                    <td className="border-b border-r border-[#E8E8E8] bg-white px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#1F2A37] dark:text-[#D1D5DB]">
                      <a
                        href="#"
                        className="inline-block rounded-md border border-[#3758F9] px-6 py-2.5 font-medium text-[#3758F9] hover:bg-[#3758F9] hover:text-white"
                      >
                        Sign Up
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="border-b border-l border-[#E8E8E8] bg-[#F3F6FF] px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#374151] dark:text-[#D1D5DB]">
                      .com
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-white px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#1F2A37] dark:text-[#D1D5DB]">
                      1 Year
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-[#F3F6FF] px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#374151] dark:text-[#D1D5DB]">
                      $75.00
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-white px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#1F2A37] dark:text-[#D1D5DB]">
                      $5.00
                    </td>
                    <td className="border-b border-[#E8E8E8] bg-[#F3F6FF] px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#374151] dark:text-[#D1D5DB]">
                      $10.00
                    </td>
                    <td className="border-b border-r border-[#E8E8E8] bg-white px-2 py-5 text-center text-base font-medium text-[#111928] dark:border-[#111928] dark:bg-[#1F2A37] dark:text-[#D1D5DB]">
                      <a
                        href="#"
                        className="inline-block rounded-md border border-[#3758F9] px-6 py-2.5 font-medium text-[#3758F9] hover:bg-[#3758F9] hover:text-white"
                      >
                        Sign Up
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
