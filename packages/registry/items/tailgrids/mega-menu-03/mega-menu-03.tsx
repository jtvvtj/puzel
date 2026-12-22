import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface MegaMenu03Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function MegaMenu03({ text = "Products", className }: MegaMenu03Props) {
  return (
    <div
      className={className ? "puzel-tailgrids-mega-menu-03 " + className : "puzel-tailgrids-mega-menu-03"}
      style={{ display: "contents" }}
    >
      <AlpineScope className="contents">
        <header data-x-data={"\n        {\n          navbarOpen: false,\n          showMegaMenu: false\n        }\n      "}>
          <div className="bg-white dark:bg-[#111928]">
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
                      className="absolute right-4 top-full w-full max-w-[300px] rounded-lg bg-white px-6 py-5 shadow-[0px_1px_3px_0px_rgba(16,24,40,0.10),0px_1px_2px_0px_rgba(16,24,40,0.06)] lg:static lg:block lg:w-full lg:max-w-full lg:shadow-none dark:bg-[#1F2A37] lg:dark:bg-transparent"
                    >
                      <ul className="block lg:flex">
                        <li className="relative" data-x-click-outside="showMegaMenu = false">
                          <button
                            data-x-click="showMegaMenu = !showMegaMenu"
                            className="flex w-full items-center justify-between gap-2 py-2 text-base font-medium text-[#637381] hover:text-[#111928] lg:ml-12 lg:inline-flex lg:w-auto lg:justify-center dark:text-[#9CA3AF] dark:hover:text-white"
                          >
                            {text}
                            {" "}
                            <span
                              data-x-class="showMegaMenu ? '-scale-y-100' : ''"
                              className="duration-200"
                            >
                              <svg
                                width="20"
                                height="20"
                                viewBox="0 0 20 20"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                              >
                                <path
                                  d="M10 14.25C9.8125 14.25 9.65625 14.1875 9.5 14.0625L2.3125 7C2.03125 6.71875 2.03125 6.28125 2.3125 6C2.59375 5.71875 3.03125 5.71875 3.3125 6L10 12.5312L16.6875 5.9375C16.9688 5.65625 17.4062 5.65625 17.6875 5.9375C17.9688 6.21875 17.9688 6.65625 17.6875 6.9375L10.5 14C10.3437 14.1562 10.1875 14.25 10 14.25Z"
                                  fill="currentColor"
                                />
                              </svg>
                            </span>
                          </button>
                          <div
                            data-x-class="showMegaMenu ? 'block' : 'hidden'"
                            className="w-full rounded-xl bg-white p-2 lg:absolute lg:left-0 lg:top-full lg:w-[630px] lg:p-8 lg:shadow-lg dark:bg-[#111928]"
                          >
                            <div className="grid gap-5 lg:grid-cols-3">
                              <div>
                                <h4 className="mb-3 text-sm font-semibold text-[#111928] dark:text-white">
                                  New Arrivals
                                </h4>
                                <div className="flex flex-col space-y-3">
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Dresses
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Jackets
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Sweatshirts
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Tops & Tees
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Party Dresses
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Electronics
                                  </a>
                                </div>
                              </div>
                              <div>
                                <h4 className="mb-3 text-sm font-semibold text-[#111928] dark:text-white">
                                  Trending
                                </h4>
                                <div className="flex flex-col space-y-3">
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Pants
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Accessories
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Tops & Tees
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Casual Shorts
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Jeans
                                  </a>
                                  {" "}
                                  <a
                                    href="#"
                                    className="text-base font-medium text-[#637381] hover:text-[#3758F9] dark:text-[#9CA3AF]"
                                  >
                                    Watch
                                  </a>
                                </div>
                              </div>
                              <div className="h-full w-full">
                                <a
                                  href="#"
                                  className="relative block h-full w-full overflow-hidden rounded-lg"
                                >
                                  <div className="absolute inset-0 flex h-full w-full items-center justify-center bg-[#3758F9]/60">
                                    <div className="text-center">
                                      <span className="mb-1 block text-4xl font-bold text-white">
                                        50%
                                      </span>
                                      {" "}
                                      <span className="mb-4 block text-lg font-medium text-white">
                                        Flat Discount
                                      </span>
                                      {" "}
                                      <span className="rounded-lg bg-[#3758F9] px-5 py-2.5 text-sm font-medium text-white">
                                        Shop Now
                                      </span>
                                    </div>
                                  </div>
                                  <img
                                    src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/mega-menu/image-1.jpg"
                                    alt="product image"
                                    className="h-full w-full object-cover object-center"
                                  />
                                </a>
                              </div>
                            </div>
                          </div>
                        </li>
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
                            Features
                          </a>
                        </li>
                      </ul>
                    </nav>
                  </div>
                  <div className="hidden justify-end gap-3 pr-16 sm:flex lg:pr-0">
                    <a
                      href="#"
                      className="rounded-lg bg-[#F3F4F6] px-5 py-2.5 text-base font-medium text-[#111928] hover:text-[#3758F9] dark:bg-white/5 dark:text-white"
                    >
                      Login
                    </a>
                    {" "}
                    <a
                      href="#"
                      className="rounded-lg bg-[#3758F9] px-5 py-2.5 text-base font-medium text-white hover:bg-[#3758F9]/90"
                    >
                      Sign Up
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </header>
      </AlpineScope>
    </div>
  )
}
