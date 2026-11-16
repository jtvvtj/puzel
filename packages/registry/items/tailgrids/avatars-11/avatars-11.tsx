import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface Avatars11Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Avatars11({ text = "Devid Milinear", className }: Avatars11Props) {
  return (
    <AlpineScope className={className ? "contents " + className : "contents"}>
      <section className="bg-white py-[75px] dark:bg-[#111928]">
        <div className="mx-auto px-4 sm:container">
          <div className="-mx-4 flex flex-wrap justify-center">
            <div className="mb-8 w-full px-4 md:w-1/2 lg:w-1/3">
              <div data-x-data="{openDropDown: false}" className="relative inline-block">
                <button
                  data-x-click="openDropDown = !openDropDown"
                  className="flex items-center text-left"
                >
                  <div className="relative mr-4 h-[42px] w-[42px] rounded-full">
                    <img
                      src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-05.jpg"
                      alt="avatar"
                      className="h-full w-full rounded-full object-cover object-center"
                    />
                    {" "}
                    <span className="absolute -right-0.5 -top-0.5 block h-[14px] w-[14px] rounded-full border-[2.3px] border-white bg-[#219653] dark:border-[#111928]" />
                  </div>
                  <span className="text-base font-medium text-[#111928] dark:text-white">{text}</span>
                </button>
                <div
                  data-x-show="openDropDown"
                  data-x-click-outside="openDropDown = false"
                  className="absolute right-0 top-full z-40 w-[200px] space-y-1 rounded-sm bg-white p-2 shadow-[0px_1px_3px_rgba(0,0,0,0.12)] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]"
                >
                  <a
                    href="#"
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-[#637381] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#374151]"
                  >
                    Profile
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-[#637381] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#374151]"
                  >
                    Settings
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-[#637381] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#374151]"
                  >
                    Sign Out
                  </a>
                </div>
              </div>
            </div>
            <div className="mb-8 w-full px-4 md:w-1/2 lg:w-1/3">
              <div data-x-data="{openDropDown: false}" className="relative inline-block">
                <button
                  data-x-click="openDropDown = !openDropDown"
                  className="flex items-center text-left"
                >
                  <div className="relative mr-4 h-[42px] w-[42px] rounded-full">
                    <img
                      src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-05.jpg"
                      alt="avatar"
                      className="h-full w-full rounded-full object-cover object-center"
                    />
                    {" "}
                    <span className="absolute -right-0.5 -top-0.5 block h-[14px] w-[14px] rounded-full border-[2.3px] border-white bg-[#219653] dark:border-[#111928]" />
                  </div>
                  <span className="text-base font-medium text-[#111928] dark:text-white">
                    Devid Milinear
                  </span>
                  {" "}
                  <span className="pl-[10px] text-[#111928] dark:text-white">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="fill-current"
                    >
                      <path d="M10 14.25C9.8125 14.25 9.65625 14.1875 9.5 14.0625L2.3125 7C2.03125 6.71875 2.03125 6.28125 2.3125 6C2.59375 5.71875 3.03125 5.71875 3.3125 6L10 12.5312L16.6875 5.9375C16.9688 5.65625 17.4062 5.65625 17.6875 5.9375C17.9688 6.21875 17.9688 6.65625 17.6875 6.9375L10.5 14C10.3437 14.1562 10.1875 14.25 10 14.25Z" />
                    </svg>
                  </span>
                </button>
                <div
                  data-x-show="openDropDown"
                  data-x-click-outside="openDropDown = false"
                  className="absolute right-0 top-full z-40 w-[200px] space-y-1 rounded-sm bg-white p-2 shadow-[0px_1px_3px_rgba(0,0,0,0.12)] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]"
                >
                  <a
                    href="#"
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-[#637381] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#374151]"
                  >
                    Profile
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-[#637381] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#374151]"
                  >
                    Settings
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-[#637381] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#374151]"
                  >
                    Sign Out
                  </a>
                </div>
              </div>
            </div>
            <div className="mb-8 w-full px-4 md:w-1/2 lg:w-1/3">
              <div data-x-data="{openDropDown: false}" className="relative inline-block">
                <button
                  data-x-click="openDropDown = !openDropDown"
                  className="flex items-center text-left"
                >
                  <div className="relative mr-4 h-[42px] w-[42px] rounded-full">
                    <img
                      src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-05.jpg"
                      alt="avatar"
                      className="h-full w-full rounded-full object-cover object-center"
                    />
                    {" "}
                    <span className="absolute -right-0.5 -top-0.5 block h-[14px] w-[14px] rounded-full border-[2.3px] border-white bg-[#219653] dark:border-[#111928]" />
                  </div>
                  <span className="text-[#111928] dark:text-white">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                      className="fill-current"
                    >
                      <path d="M10 14.25C9.8125 14.25 9.65625 14.1875 9.5 14.0625L2.3125 7C2.03125 6.71875 2.03125 6.28125 2.3125 6C2.59375 5.71875 3.03125 5.71875 3.3125 6L10 12.5312L16.6875 5.9375C16.9688 5.65625 17.4062 5.65625 17.6875 5.9375C17.9688 6.21875 17.9688 6.65625 17.6875 6.9375L10.5 14C10.3437 14.1562 10.1875 14.25 10 14.25Z" />
                    </svg>
                  </span>
                </button>
                <div
                  data-x-show="openDropDown"
                  data-x-click-outside="openDropDown = false"
                  className="absolute right-0 top-full z-40 w-[200px] space-y-1 rounded-sm bg-white p-2 shadow-[0px_1px_3px_rgba(0,0,0,0.12)] dark:bg-[#1F2A37] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)]"
                >
                  <a
                    href="#"
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-[#637381] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#374151]"
                  >
                    Profile
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-[#637381] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#374151]"
                  >
                    Settings
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="block w-full rounded-sm px-3 py-2 text-left text-sm text-[#637381] hover:bg-[#F3F4F6] dark:text-[#9CA3AF] dark:hover:bg-[#374151]"
                  >
                    Sign Out
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </AlpineScope>
  )
}
