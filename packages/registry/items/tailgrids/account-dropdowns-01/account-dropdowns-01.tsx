import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface AccountDropdowns01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AccountDropdowns01({ text = "Account", className }: AccountDropdowns01Props) {
  return (
    <AlpineScope className={className ? "contents " + className : "contents"}>
      <section className="bg-[#F3F4F6] py-20 dark:bg-[#111928]">
        <div className="container mx-auto px-4">
          {/* Account Dropdown Style One */}
          <div data-x-data="{showDropdown: true}" className="flex justify-center">
            <div data-x-click-outside="showDropdown = false" className="relative inline-block">
              <button
                data-x-click="showDropdown = !showDropdown"
                className="mb-3.5 inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-[#DFE4EA] bg-white px-6 py-3 text-base font-medium text-[#111928] dark:border-[#374151] dark:bg-[#1F2A37] dark:text-white"
              >
                {text}
                {" "}
                <span data-x-class="showDropdown ? '-scale-y-100' : ''" className="duration-100">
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
                data-x-class="showDropdown ? 'block' : 'hidden'"
                className="absolute right-0 top-full w-[240px] divide-y divide-[#DFE4EA] overflow-hidden rounded-lg bg-white dark:divide-[#374151] dark:bg-[#1F2A37]"
              >
                <div className="flex items-center gap-3 px-4 py-3">
                  <div className="relative aspect-square w-10 rounded-full">
                    <img
                      src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/account-dropdowns/image-1.jpg"
                      alt="account"
                      className="w-full rounded-full object-cover object-center"
                    />
                    {" "}
                    <span className="absolute -right-0.5 -top-0.5 block h-3.5 w-3.5 rounded-full border-2 border-white bg-[#22AD5C] dark:border-[#111928]" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#111928] dark:text-white">
                      Andrio Miller
                    </p>
                    <p className="text-sm text-[#637381] dark:text-[#9CA3AF]">miller@company.com</p>
                  </div>
                </div>
                <div>
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    View profile
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    Settings
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    Keyboard shortcuts{" "}
                    <span className="text-xs text-[#6B7280]">⌘K</span>
                  </a>
                </div>
                <div>
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    Company profile
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    Team
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    Invite colleagues
                  </a>
                </div>
                <div>
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    Changelog
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    Slack Community
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    Support
                  </a>
                  {" "}
                  <a
                    href="#"
                    className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5"
                  >
                    API
                  </a>
                </div>
                <div>
                  <button className="flex w-full items-center justify-between px-4 py-2.5 text-sm font-medium text-[#111928] hover:bg-gray-50 dark:text-white dark:hover:bg-white/5">
                    Log out
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </AlpineScope>
  )
}
