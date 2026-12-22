import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface Navbars01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Navbars01({ text = "Features", className }: Navbars01Props) {
  return (
    <div
      className={className ? "puzel-tailgrids-navbars-01 " + className : "puzel-tailgrids-navbars-01"}
      style={{ display: "contents" }}
    >
      <AlpineScope className="contents">
        <header
          data-x-data={"\n        {\n          navbarOpen: false\n        }\n      "}
          className="flex w-full items-center bg-white dark:bg-[#111928]"
        >
          <div className="container mx-auto px-4">
            <div className="relative -mx-4 flex items-center justify-between">
              <div className="w-60 max-w-full px-4">
                <a href="#" className="block w-full py-5">
                  <img
                    src="https://cdn.tailgrids.com/2.0/image/assets/images/logo/logo-primary.svg"
                    alt="logo"
                    className="dark:hidden"
                  />
                  {" "}
                  <img
                    src="https://cdn.tailgrids.com/2.0/image/assets/images/logo/logo-white.svg"
                    alt="logo"
                    className="hidden dark:block"
                  />
                </a>
              </div>
              <div className="flex w-full items-center justify-between px-4">
                <div>
                  <button
                    data-x-click="navbarOpen = !navbarOpen"
                    data-x-class="navbarOpen && 'navbarTogglerActive'"
                    id="navbarToggler"
                    className="absolute right-4 top-1/2 block -translate-y-1/2 rounded-lg px-3 py-[6px] ring-[#3758F9] focus:ring-2 lg:hidden"
                  >
                    <span className="relative my-[6px] block h-[2px] w-[30px] bg-[#637381] dark:bg-white" />
                    {" "}
                    <span className="relative my-[6px] block h-[2px] w-[30px] bg-[#637381] dark:bg-white" />
                    {" "}
                    <span className="relative my-[6px] block h-[2px] w-[30px] bg-[#637381] dark:bg-white" />
                  </button>
                  <nav
                    data-x-class="!navbarOpen && 'hidden'"
                    id="navbarCollapse"
                    className="absolute right-4 top-full w-full max-w-[250px] rounded-lg bg-white px-6 py-5 shadow-[0px_1px_3px_0px_rgba(16,24,40,0.10),0px_1px_2px_0px_rgba(16,24,40,0.06)] lg:static lg:block lg:w-full lg:max-w-full lg:shadow-none dark:bg-[#1F2A37] lg:dark:bg-transparent"
                  >
                    <ul className="block lg:flex">
                      <li>
                        <a
                          href="#"
                          className="flex py-2 text-base font-medium text-[#637381] hover:text-[#111928] lg:ml-12 lg:inline-flex dark:text-[#9CA3AF] dark:hover:text-white"
                        >
                          Home
                        </a>
                      </li>
                      <li>
                        <a
                          href="#"
                          className="flex py-2 text-base font-medium text-[#637381] hover:text-[#111928] lg:ml-12 lg:inline-flex dark:text-[#9CA3AF] dark:hover:text-white"
                        >
                          Payment
                        </a>
                      </li>
                      <li>
                        <a
                          href="#"
                          className="flex py-2 text-base font-medium text-[#637381] hover:text-[#111928] lg:ml-12 lg:inline-flex dark:text-[#9CA3AF] dark:hover:text-white"
                        >
                          {text}
                        </a>
                      </li>
                    </ul>
                  </nav>
                </div>
                <div className="hidden justify-end pr-16 sm:flex lg:pr-0">
                  <a
                    href="#"
                    className="px-7 py-3 text-base font-medium text-[#111928] hover:text-[#3758F9] dark:text-white"
                  >
                    Login
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="rounded-md bg-[#3758F9] px-7 py-3 text-base font-medium text-white hover:bg-[#3758F9]/90"
                  >
                    Sign Up
                  </a>
                </div>
              </div>
            </div>
          </div>
        </header>
      </AlpineScope>
    </div>
  )
}
