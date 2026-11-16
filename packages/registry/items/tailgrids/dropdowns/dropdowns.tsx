import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface DropdownsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Dropdowns({ text = "Dropdown Button", className }: DropdownsProps) {
  return (
    <AlpineScope className={className ? "contents " + className : "contents"}>
      <section className="pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928]">
        <div className="container mx-auto px-4">
          <div className="-mx-4 flex flex-wrap">
            <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
              <div className="py-8 text-center">
                <div
                  data-x-data={"\n              {\n                dropdownOpen: false\n              }\n              "}
                  data-x-click-outside="dropdownOpen = false"
                  className="relative mb-8 inline-block text-left"
                >
                  <button
                    data-x-click="dropdownOpen = !dropdownOpen"
                    className="flex items-center rounded-[5px] bg-[#3758F9] px-5 py-[13px] text-base font-medium text-white"
                  >
                    {text}
                    {" "}
                    <span className="pl-4">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="fill-current"
                      >
                        <path d="M10 14.25C9.8125 14.25 9.65625 14.1875 9.5 14.0625L2.3125 7C2.03125 6.71875 2.03125 6.28125 2.3125 6C2.59375 5.71875 3.03125 5.71875 3.3125 6L10 12.5312L16.6875 5.9375C16.9688 5.65625 17.4063 5.65625 17.6875 5.9375C17.9687 6.21875 17.9687 6.65625 17.6875 6.9375L10.5 14C10.3437 14.1563 10.1875 14.25 10 14.25Z" />
                      </svg>
                    </span>
                  </button>
                  <div
                    data-x-class="dropdownOpen ? 'top-full opacity-100 visible' : 'top-[110%] invisible opacity-0'"
                    className="absolute left-0 z-40 mt-2 w-full rounded-md bg-white py-[10px] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] transition-all dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]"
                  >
                    <a
                      href="#"
                      className="block px-5 py-2 text-base text-[#637381] hover:bg-[#F5F7FD] hover:text-[#3758F9] dark:text-[#9CA3AF] dark:hover:bg-[#3758F9]/5"
                    >
                      Dashboard
                    </a>
                    {" "}
                    <a
                      href="#"
                      className="block px-5 py-2 text-base text-[#637381] hover:bg-[#F5F7FD] hover:text-[#3758F9] dark:text-[#9CA3AF] dark:hover:bg-[#3758F9]/5"
                    >
                      Settings
                    </a>
                    {" "}
                    <a
                      href="#"
                      className="block px-5 py-2 text-base text-[#637381] hover:bg-[#F5F7FD] hover:text-[#3758F9] dark:text-[#9CA3AF] dark:hover:bg-[#3758F9]/5"
                    >
                      Earnings
                    </a>
                    {" "}
                    <a
                      href="#"
                      className="block px-5 py-2 text-base text-[#637381] hover:bg-[#F5F7FD] hover:text-[#3758F9] dark:text-[#9CA3AF] dark:hover:bg-[#3758F9]/5"
                    >
                      Logout
                    </a>
                  </div>
                </div>
              </div>
            </div>
            <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
              <div className="py-8 text-center">
                <div
                  data-x-data={"\n              {\n                dropdownOpen: false\n              }\n              "}
                  data-x-click-outside="dropdownOpen = false"
                  className="relative mb-8 inline-block text-left"
                >
                  <button
                    data-x-click="dropdownOpen = !dropdownOpen"
                    className="flex items-center rounded-[5px] bg-[#3758F9] px-5 py-[13px] text-base font-medium text-white"
                  >
                    Dropdown Button{" "}
                    <span className="pl-4">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="fill-current"
                      >
                        <path d="M10 14.25C9.8125 14.25 9.65625 14.1875 9.5 14.0625L2.3125 7C2.03125 6.71875 2.03125 6.28125 2.3125 6C2.59375 5.71875 3.03125 5.71875 3.3125 6L10 12.5312L16.6875 5.9375C16.9688 5.65625 17.4063 5.65625 17.6875 5.9375C17.9687 6.21875 17.9687 6.65625 17.6875 6.9375L10.5 14C10.3437 14.1563 10.1875 14.25 10 14.25Z" />
                      </svg>
                    </span>
                  </button>
                  <div
                    data-x-class="dropdownOpen ? 'top-full opacity-100 visible' : 'top-[110%] invisible opacity-0'"
                    className="absolute left-0 z-40 mt-2 w-full rounded-md bg-[#3758F9] py-[10px] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] transition-all dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]"
                  >
                    <a href="#" className="block px-5 py-2 text-base text-white/60 hover:text-white">
                      Dashboard
                    </a>
                    {" "}
                    <a href="#" className="block px-5 py-2 text-base text-white/60 hover:text-white">
                      Settings
                    </a>
                    {" "}
                    <a href="#" className="block px-5 py-2 text-base text-white/60 hover:text-white">
                      Earnings
                    </a>
                    {" "}
                    <a href="#" className="block px-5 py-2 text-base text-white/60 hover:text-white">
                      Logout
                    </a>
                  </div>
                </div>
              </div>
            </div>
            <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
              <div className="py-8 text-center">
                <div
                  data-x-data={"\n              {\n                dropdownOpen: false\n              }\n              "}
                  data-x-click-outside="dropdownOpen = false"
                  className="relative mb-8 inline-block text-left"
                >
                  <button
                    data-x-click="dropdownOpen = !dropdownOpen"
                    className="flex items-center rounded-[5px] bg-[#111928] px-5 py-[13px] text-base font-medium text-white dark:bg-[#1F2A37]"
                  >
                    Dropdown Button{" "}
                    <span className="pl-4">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="fill-current"
                      >
                        <path d="M10 14.25C9.8125 14.25 9.65625 14.1875 9.5 14.0625L2.3125 7C2.03125 6.71875 2.03125 6.28125 2.3125 6C2.59375 5.71875 3.03125 5.71875 3.3125 6L10 12.5312L16.6875 5.9375C16.9688 5.65625 17.4063 5.65625 17.6875 5.9375C17.9687 6.21875 17.9687 6.65625 17.6875 6.9375L10.5 14C10.3437 14.1563 10.1875 14.25 10 14.25Z" />
                      </svg>
                    </span>
                  </button>
                  <div
                    data-x-class="dropdownOpen ? 'top-full opacity-100 visible' : 'top-[110%] invisible opacity-0'"
                    className="absolute left-0 z-40 mt-2 w-full rounded-md bg-[#111928] py-[10px] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] transition-all dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]"
                  >
                    <a href="#" className="block px-5 py-2 text-base text-[#6B7280] hover:text-white">
                      Dashboard
                    </a>
                    {" "}
                    <a href="#" className="block px-5 py-2 text-base text-[#6B7280] hover:text-white">
                      Settings
                    </a>
                    {" "}
                    <a href="#" className="block px-5 py-2 text-base text-[#6B7280] hover:text-white">
                      Earnings
                    </a>
                    {" "}
                    <a href="#" className="block px-5 py-2 text-base text-[#6B7280] hover:text-white">
                      Logout
                    </a>
                  </div>
                </div>
              </div>
            </div>
            <div className="w-full px-4 sm:w-1/2 lg:w-1/4">
              <div className="py-8 text-center">
                <div
                  data-x-data={"\n              {\n                dropdownOpen: false\n              }\n              "}
                  data-x-click-outside="dropdownOpen = false"
                  className="relative mb-8 inline-block text-left"
                >
                  <button
                    data-x-click="dropdownOpen = !dropdownOpen"
                    className="flex items-center rounded-[5px] bg-[#13C296] px-5 py-[13px] text-base font-medium text-white"
                  >
                    Dropdown Button{" "}
                    <span className="pl-4">
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 20 20"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                        className="fill-current"
                      >
                        <path d="M10 14.25C9.8125 14.25 9.65625 14.1875 9.5 14.0625L2.3125 7C2.03125 6.71875 2.03125 6.28125 2.3125 6C2.59375 5.71875 3.03125 5.71875 3.3125 6L10 12.5312L16.6875 5.9375C16.9688 5.65625 17.4063 5.65625 17.6875 5.9375C17.9687 6.21875 17.9687 6.65625 17.6875 6.9375L10.5 14C10.3437 14.1563 10.1875 14.25 10 14.25Z" />
                      </svg>
                    </span>
                  </button>
                  <div
                    data-x-class="dropdownOpen ? 'top-full opacity-100 visible' : 'top-[110%] invisible opacity-0'"
                    className="absolute left-0 z-40 mt-2 w-full rounded-md bg-white py-[10px] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] transition-all dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]"
                  >
                    <a
                      href="#"
                      className="block px-5 py-2 text-base text-[#637381] hover:bg-[#13C296]/5 hover:text-[#13C296] dark:text-[#9CA3AF]"
                    >
                      Dashboard
                    </a>
                    {" "}
                    <a
                      href="#"
                      className="block px-5 py-2 text-base text-[#637381] hover:bg-[#13C296]/5 hover:text-[#13C296] dark:text-[#9CA3AF]"
                    >
                      Settings
                    </a>
                    {" "}
                    <a
                      href="#"
                      className="block px-5 py-2 text-base text-[#637381] hover:bg-[#13C296]/5 hover:text-[#13C296] dark:text-[#9CA3AF]"
                    >
                      Earnings
                    </a>
                    {" "}
                    <a
                      href="#"
                      className="block px-5 py-2 text-base text-[#637381] hover:bg-[#13C296]/5 hover:text-[#13C296] dark:text-[#9CA3AF]"
                    >
                      Logout
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </AlpineScope>
  )
}
