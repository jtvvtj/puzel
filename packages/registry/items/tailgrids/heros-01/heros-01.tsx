import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface Heros01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Heros01({ text = "Journey Of Online", className }: Heros01Props) {
  return (
    <div
      className={className ? "puzel-tailgrids-heros-01 " + className : "puzel-tailgrids-heros-01"}
      style={{ display: "contents" }}
    >
      <AlpineScope className="contents">
        <header
          data-x-data={"\n        {\n          navbarOpen: false,\n        }\n      "}
          className="absolute left-0 top-0 z-50 w-full"
        >
          <div className="container mx-auto px-4">
            <div className="relative -mx-4 flex items-center justify-between">
              <div className="w-60 max-w-full px-4">
                <a href="#" className="block w-full py-5">
                  <img
                    src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/logo/logo.svg"
                    alt="logo"
                    className="block w-full dark:hidden"
                  />
                  {" "}
                  <img
                    src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/logo/logo-white.svg"
                    alt="logo"
                    className="hidden w-full dark:block"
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
                    x-transition=""
                    data-x-class="!navbarOpen && 'hidden'"
                    id="navbarCollapse"
                    className="absolute right-4 top-full w-full max-w-[250px] rounded-lg bg-white px-6 py-5 shadow-[0px_1px_3px_0px_rgba(16,24,40,0.10),0px_1px_2px_0px_rgba(16,24,40,0.06)] transition-all lg:static lg:block lg:w-full lg:max-w-full lg:bg-transparent lg:shadow-none xl:ml-11 dark:bg-[#1F2A37]"
                  >
                    <ul className="block lg:flex">
                      <li>
                        <a
                          href="#"
                          className="flex py-2 text-base font-medium text-[#111928] hover:text-[#3758F9] lg:ml-10 lg:inline-flex dark:text-white"
                        >
                          Home
                        </a>
                      </li>
                      <li>
                        <a
                          href="#"
                          className="flex py-2 text-base font-medium text-[#111928] hover:text-[#3758F9] lg:ml-10 lg:inline-flex dark:text-white"
                        >
                          Payment
                        </a>
                      </li>
                      <li>
                        <a
                          href="#"
                          className="flex py-2 text-base font-medium text-[#111928] hover:text-[#3758F9] lg:ml-10 lg:inline-flex dark:text-white"
                        >
                          Features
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
                    className="rounded-md bg-[#3758F9] px-7 py-3 text-base font-medium text-white hover:bg-[#1C3FB7]"
                  >
                    Sign Up
                  </a>
                </div>
              </div>
            </div>
          </div>
        </header>
        <div className="relative bg-white pb-[110px] pt-[120px] lg:pt-[150px] dark:bg-[#111928]">
          <div className="container mx-auto px-4">
            <div className="-mx-4 flex flex-wrap items-center">
              <div className="w-full px-4 lg:w-5/12">
                <div className="hero-content">
                  <h1 className="mb-5 text-4xl font-bold leading-[1.208]! text-[#111928] sm:text-[42px] lg:text-[40px] xl:text-5xl dark:text-white">
                    The Greatest
                    <br />
                    {text}
                    <br />
                    Payment.
                  </h1>
                  <p className="mb-8 max-w-[480px] text-base text-[#637381] dark:text-[#9CA3AF]">
                    With TailGrids, business and students thrive together. Business can perfectly match their staffing to changing demand throughout the dayed.
                  </p>
                  <ul className="flex flex-wrap items-center">
                    <li>
                      <a
                        href="#"
                        className="inline-flex items-center justify-center rounded-md bg-[#3758F9] px-6 py-3 text-center text-base font-medium text-white hover:bg-[#1C3FB7] lg:px-7"
                      >
                        Get Started
                      </a>
                    </li>
                    <li>
                      <a
                        href="#"
                        className="inline-flex items-center justify-center px-5 py-3 text-center text-base font-medium text-[#464646] hover:text-[#3758F9] dark:text-white"
                      >
                        <span className="mr-2">
                          <svg
                            width="24"
                            height="25"
                            viewBox="0 0 24 25"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <circle cx="12" cy="12.6152" r="12" fill="#3758F9" />
                            <rect x="7.99893" y="14.979" width="8.18182" height="1.63636" fill="white" />
                            <rect
                              x="11.2717"
                              y="7.61523"
                              width="1.63636"
                              height="4.09091"
                              fill="white"
                            />
                            <path
                              d="M12.0898 14.1606L14.9241 11.0925H9.25557L12.0898 14.1606Z"
                              fill="white"
                            />
                          </svg>
                        </span>
                        {" "}Download App
                      </a>
                    </li>
                  </ul>
                  <div className="clients pt-16">
                    <h6 className="mb-6 flex items-center text-xs font-normal text-[#637381] dark:text-[#9CA3AF]">
                      Some Of Our Clients{" "}
                      <span className="ml-3 inline-block h-px w-8 bg-[#637381]" />
                    </h6>
                    <div className="flex items-center gap-4 xl:gap-[50px]">
                      <a href="#" className="block py-3">
                        <img
                          src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/oracle.svg"
                          alt="oracle"
                        />
                      </a>
                      {" "}
                      <a href="#" className="block py-3">
                        <img
                          src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/intel.svg"
                          alt="intel"
                        />
                      </a>
                      {" "}
                      <a href="#" className="block py-3">
                        <img
                          src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/assets/images/brands/logitech.svg"
                          alt="logitech"
                        />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
              <div className="hidden px-4 lg:block lg:w-1/12" />
              <div className="w-full px-4 lg:w-6/12">
                <div className="lg:ml-auto lg:text-right">
                  <div className="relative z-10 inline-block pt-11 lg:pt-0">
                    <img
                      src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/marketing/images/hero/hero-image-01.png"
                      alt="hero"
                      className="max-w-full lg:ml-auto"
                    />
                    {" "}
                    <span className="absolute -bottom-8 -left-8 z-[-1]">
                      <svg
                        width="93"
                        height="93"
                        viewBox="0 0 93 93"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <circle cx="2.5" cy="2.5" r="2.5" fill="#3056D3" />
                        <circle cx="2.5" cy="24.5" r="2.5" fill="#3056D3" />
                        <circle cx="2.5" cy="46.5" r="2.5" fill="#3056D3" />
                        <circle cx="2.5" cy="68.5" r="2.5" fill="#3056D3" />
                        <circle cx="2.5" cy="90.5" r="2.5" fill="#3056D3" />
                        <circle cx="24.5" cy="2.5" r="2.5" fill="#3056D3" />
                        <circle cx="24.5" cy="24.5" r="2.5" fill="#3056D3" />
                        <circle cx="24.5" cy="46.5" r="2.5" fill="#3056D3" />
                        <circle cx="24.5" cy="68.5" r="2.5" fill="#3056D3" />
                        <circle cx="24.5" cy="90.5" r="2.5" fill="#3056D3" />
                        <circle cx="46.5" cy="2.5" r="2.5" fill="#3056D3" />
                        <circle cx="46.5" cy="24.5" r="2.5" fill="#3056D3" />
                        <circle cx="46.5" cy="46.5" r="2.5" fill="#3056D3" />
                        <circle cx="46.5" cy="68.5" r="2.5" fill="#3056D3" />
                        <circle cx="46.5" cy="90.5" r="2.5" fill="#3056D3" />
                        <circle cx="68.5" cy="2.5" r="2.5" fill="#3056D3" />
                        <circle cx="68.5" cy="24.5" r="2.5" fill="#3056D3" />
                        <circle cx="68.5" cy="46.5" r="2.5" fill="#3056D3" />
                        <circle cx="68.5" cy="68.5" r="2.5" fill="#3056D3" />
                        <circle cx="68.5" cy="90.5" r="2.5" fill="#3056D3" />
                        <circle cx="90.5" cy="2.5" r="2.5" fill="#3056D3" />
                        <circle cx="90.5" cy="24.5" r="2.5" fill="#3056D3" />
                        <circle cx="90.5" cy="46.5" r="2.5" fill="#3056D3" />
                        <circle cx="90.5" cy="68.5" r="2.5" fill="#3056D3" />
                        <circle cx="90.5" cy="90.5" r="2.5" fill="#3056D3" />
                      </svg>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </AlpineScope>
    </div>
  )
}
