export interface SwitchesSwitchProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function SwitchesSwitch({ text = "Switch Version", className }: SwitchesSwitchProps) {
  return (
    <div
      className={className ? "puzel-tailgrids-switches-switch " + className : "puzel-tailgrids-switches-switch"}
      style={{ display: "contents" }}
    >
      <section className="relative z-10 overflow-hidden bg-white py-20 lg:py-[100px] dark:bg-[#111928]">
        <div className="container mx-auto px-4">
          <div className="-mx-4 flex flex-wrap items-center">
            <div className="w-full px-4">
              <div className="mb-10">
                <div className="flex w-full flex-wrap items-center justify-center">
                  <div className="m-10">
                    <label
                      htmlFor="toggle"
                      className="flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                    >
                      <div className="relative">
                        <input type="checkbox" id="toggle" className="peer sr-only" />
                        <div className="block h-8 w-14 rounded-full bg-[#E5E7EB] dark:bg-[#1F2A37]" />
                        <div className="dot absolute left-1 top-1 h-6 w-6 rounded-full bg-white transition peer-checked:translate-x-full peer-checked:bg-[#3758F9] dark:bg-[#4B5563]" />
                      </div>
                    </label>
                  </div>
                  <div className="m-10">
                    <label
                      htmlFor="toogle2"
                      className="flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                    >
                      <div className="relative">
                        <input id="toogle2" type="checkbox" className="peer sr-only" />
                        <div className="h-5 w-14 rounded-full bg-[#E5E7EB] shadow-inner dark:bg-[#1F2A37]" />
                        <div className="dot absolute -top-1 left-0 h-7 w-7 rounded-full bg-white shadow-[0px_0px_5px_rgba(0,0,0,0.15)] transition peer-checked:translate-x-full peer-checked:bg-[#3758F9] dark:bg-[#4B5563]" />
                      </div>
                    </label>
                  </div>
                  <div className="m-10">
                    <label
                      htmlFor="toggle3"
                      className="flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                    >
                      <div className="relative">
                        <input type="checkbox" id="toggle3" className="peer sr-only" />
                        <div className="block h-8 w-14 rounded-full bg-[#E5E7EB] dark:bg-[#1F2A37]" />
                        <div className="dot absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white transition peer-checked:translate-x-full peer-checked:bg-[#3758F9] dark:bg-[#6B7280]">
                          <span className="active hidden">
                            <svg
                              width="11"
                              height="8"
                              viewBox="0 0 11 8"
                              fill="none"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                d="M10.0915 0.951972L10.0867 0.946075L10.0813 0.940568C9.90076 0.753564 9.61034 0.753146 9.42927 0.939309L4.16201 6.22962L1.58507 3.63469C1.40401 3.44841 1.11351 3.44879 0.932892 3.63584C0.755703 3.81933 0.755703 4.10875 0.932892 4.29224L0.932878 4.29225L0.934851 4.29424L3.58046 6.95832C3.73676 7.11955 3.94983 7.2 4.1473 7.2C4.36196 7.2 4.55963 7.11773 4.71406 6.9584L10.0468 1.60234C10.2436 1.4199 10.2421 1.1339 10.0915 0.951972ZM4.2327 6.30081L4.2317 6.2998C4.23206 6.30015 4.23237 6.30049 4.23269 6.30082L4.2327 6.30081Z"
                                fill="white"
                                stroke="white"
                                strokeWidth="0.4"
                              />
                            </svg>
                          </span>
                          {" "}
                          <span className="inactive text-[#637381] dark:text-[#efefef]">
                            <svg
                              className="h-4 w-4 stroke-current"
                              fill="none"
                              viewBox="0 0 24 24"
                              xmlns="http://www.w3.org/2000/svg"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </span>
                        </div>
                      </div>
                    </label>
                  </div>
                  <div className="m-10">
                    <label
                      htmlFor="toggle4"
                      className="flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                    >
                      <div className="relative">
                        <input type="checkbox" id="toggle4" className="peer sr-only" />
                        <div className="box block h-8 w-14 rounded-full bg-[#111928] peer-checked:bg-[#3758F9] dark:bg-[#1F2A37]" />
                        <div className="dot absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white transition peer-checked:translate-x-full dark:bg-[#6B7280] dark:peer-checked:bg-white" />
                      </div>
                    </label>
                  </div>
                  <div className="m-10">
                    <label
                      htmlFor="toggle5"
                      className="group flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                    >
                      <div className="relative">
                        <input id="toggle5" type="checkbox" className="peer sr-only" />
                        <div className="h-5 w-14 rounded-full bg-[#E5E7EB] shadow-inner dark:bg-[#1F2A37]" />
                        <div className="absolute -top-1 left-0 flex h-7 w-7 items-center justify-center rounded-full bg-white shadow-[0px_0px_5px_rgba(0,0,0,0.15)] transition peer-checked:translate-x-full dark:bg-[#6B7280] dark:peer-checked:bg-[#374151]">
                          <span className="h-4 w-4 rounded-full bg-[#E5E7EB] group-has-checked:bg-[#3758F9] dark:bg-[#1F2A37]" />
                        </div>
                      </div>
                    </label>
                  </div>
                  <div className="m-10">
                    <label
                      htmlFor="toggle6"
                      className="flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                    >
                      <div className="relative">
                        <input type="checkbox" id="toggle6" className="peer sr-only" />
                        <div className="box block h-8 w-14 rounded-full bg-[#3758F9]" />
                        <div className="absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white transition peer-checked:translate-x-full peer-checked:bg-white" />
                      </div>
                    </label>
                  </div>
                  <div className="m-10">
                    <label
                      htmlFor="toggle7"
                      className="flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                    >
                      <div className="relative">
                        <input type="checkbox" id="toggle7" className="peer sr-only" />
                        <div className="block h-8 w-14 rounded-full border border-[#BFCEFF] bg-[#E5E7EB] dark:border-[#374151] dark:bg-[#1F2A37]" />
                        <div className="absolute left-1 top-1 h-6 w-6 rounded-full bg-[#3758F9] transition peer-checked:translate-x-full peer-checked:bg-[#3758F9]" />
                      </div>
                    </label>
                  </div>
                  <div className="m-10">
                    <label
                      htmlFor="toggle8"
                      className="flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                    >
                      <div className="relative">
                        <input id="toggle8" type="checkbox" className="peer sr-only" />
                        <div className="h-5 w-14 rounded-full bg-[#111928] shadow-inner transition peer-checked:bg-[#EAEEFB] dark:bg-[#1F2A37] dark:peer-checked:bg-[#374151]" />
                        <div className="absolute -top-1 left-0 flex h-7 w-7 items-center justify-center rounded-full bg-white text-[#111928] shadow-[0px_0px_5px_rgba(0,0,0,0.15)] transition peer-checked:translate-x-full peer-checked:bg-[#3758F9] peer-checked:text-white dark:bg-[#374151]">
                          <span className="h-4 w-4 rounded-full border border-current bg-inherit" />
                        </div>
                      </div>
                    </label>
                  </div>
                  <div className="m-10">
                    <label
                      htmlFor="toggle9"
                      className="group flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                    >
                      <div className="relative">
                        <input type="checkbox" id="toggle9" className="peer sr-only" />
                        <div className="block h-8 w-14 rounded-full bg-[#E5E7EB] dark:bg-[#1F2A37]" />
                        <div className="absolute left-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-white transition peer-checked:translate-x-full peer-checked:bg-[#3758F9] dark:bg-[#374151]">
                          <span className="h-3 w-3 rounded-full bg-[#3758F9] group-has-checked:bg-white" />
                        </div>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            </div>
            <div className="w-full">
              <div className="-mx-4 flex flex-wrap">
                <div className="mb-8 w-full px-4 md:w-1/2 lg:w-1/3">
                  <label
                    htmlFor="checkboxLabel1"
                    className="group flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                  >
                    <div className="relative">
                      <input type="checkbox" id="checkboxLabel1" className="peer sr-only" />
                      <div className="mr-2.5 flex h-5 w-5 items-center justify-center rounded-sm border border-[#DFE4EA] peer-checked:border-[#3758F9] peer-checked:bg-[#3758F9]/10 dark:border-[#374151]">
                        <span className="h-2.5 w-2.5 rounded-xs group-has-checked:bg-[#3758F9]" />
                      </div>
                    </div>
                    Checkbox Text
                  </label>
                </div>
                <div className="mb-8 w-full px-4 md:w-1/2 lg:w-1/3">
                  <label
                    htmlFor="checkboxLabel2"
                    className="group flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                  >
                    <div className="relative">
                      <input type="checkbox" id="checkboxLabel2" className="peer sr-only" />
                      <div className="mr-2.5 flex h-5 w-5 items-center justify-center rounded-sm border border-[#DFE4EA] peer-checked:border-[#3758F9] peer-checked:bg-[#3758F9] dark:border-[#374151]">
                        <span className="opacity-0 group-has-checked:opacity-100">
                          <svg
                            width="11"
                            height="8"
                            viewBox="0 0 11 8"
                            fill="none"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              d="M10.0915 0.951972L10.0867 0.946075L10.0813 0.940568C9.90076 0.753564 9.61034 0.753146 9.42927 0.939309L4.16201 6.22962L1.58507 3.63469C1.40401 3.44841 1.11351 3.44879 0.932892 3.63584C0.755703 3.81933 0.755703 4.10875 0.932892 4.29224L0.932878 4.29225L0.934851 4.29424L3.58046 6.95832C3.73676 7.11955 3.94983 7.2 4.1473 7.2C4.36196 7.2 4.55963 7.11773 4.71406 6.9584L10.0468 1.60234C10.2436 1.4199 10.2421 1.1339 10.0915 0.951972ZM4.2327 6.30081L4.2317 6.2998C4.23206 6.30015 4.23237 6.30049 4.23269 6.30082L4.2327 6.30081Z"
                              fill="white"
                              stroke="white"
                              strokeWidth="0.4"
                            />
                          </svg>
                        </span>
                      </div>
                    </div>
                    Checkbox Text
                  </label>
                </div>
                <div className="mb-8 w-full px-4 md:w-1/2 lg:w-1/3">
                  <label
                    htmlFor="checkboxLabel3"
                    className="group flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                  >
                    <div className="relative">
                      <input type="checkbox" id="checkboxLabel3" className="peer sr-only" />
                      <div className="mr-2.5 flex h-5 w-5 items-center justify-center rounded-sm border border-[#DFE4EA] peer-checked:border-[#3758F9] peer-checked:bg-[#3758F9]/10 dark:border-[#374151]">
                        <span className="text-[#3758F9] opacity-0 group-has-checked:opacity-100">
                          <svg
                            className="h-[14px] w-[14px] stroke-current"
                            fill="none"
                            viewBox="0 0 24 24"
                            xmlns="http://www.w3.org/2000/svg"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </span>
                      </div>
                    </div>
                    Checkbox Text
                  </label>
                </div>
                <div className="mb-8 w-full px-4 md:w-1/2 lg:w-1/3">
                  <label
                    htmlFor="checkboxLabel4"
                    className="group flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                  >
                    <div className="relative">
                      <input type="checkbox" id="checkboxLabel4" className="peer sr-only" />
                      <div className="mr-2.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#DFE4EA] peer-checked:border-[#3758F9] peer-checked:bg-[#3758F9]/10 dark:border-[#374151]">
                        <span className="block h-2.5 w-2.5 rounded-full bg-transparent group-has-checked:bg-[#3758F9]" />
                      </div>
                    </div>
                    Checkbox Text
                  </label>
                </div>
                <div className="mb-8 w-full px-4 md:w-1/2 lg:w-1/3">
                  <label
                    htmlFor="checkboxLabel5"
                    className="group flex cursor-pointer select-none items-center text-[#111928] dark:text-white"
                  >
                    <div className="relative">
                      <input type="checkbox" id="checkboxLabel5" className="peer sr-only" />
                      <div className="mr-2.5 flex h-5 w-5 items-center justify-center rounded-full border border-[#3758F9] bg-transparent peer-checked:bg-[#3758F9]">
                        <span className="h-2.5 w-2.5 rounded-full bg-white" />
                      </div>
                    </div>
                    Checkbox Text
                  </label>
                </div>
              </div>
            </div>
            <div className="w-full">
              <div className="mb-12">
                <label
                  htmlFor="autoSaver"
                  className="autoSaverSwitch relative inline-flex cursor-pointer select-none items-center"
                >
                  <input type="checkbox" name="autoSaver" id="autoSaver" className="sr-only" />
                  {" "}
                  <span className="slider mr-3 flex h-[26px] w-[50px] items-center rounded-full bg-[#CCCCCE] p-1 duration-200 dark:bg-[#1F2A37]">
                    <span className="dot h-[18px] w-[18px] rounded-full bg-white duration-200" />
                  </span>
                  {" "}
                  <span className="label flex items-center text-sm font-medium text-[#111928] dark:text-white">
                    Auto Saver{" "}
                    <span className="on hidden pl-1">On</span>
                    {" "}
                    <span className="off pl-1">Off</span>
                  </span>
                </label>
              </div>
              <div className="mb-12">
                <label
                  htmlFor="themeSwitcherOne"
                  className="themeSwitcherTwo relative inline-flex cursor-pointer select-none items-center justify-center rounded-md bg-white p-1 shadow-[0px_1px_4px_rgba(0,0,0,0.12)] dark:bg-[#1F2A37]"
                >
                  <input
                    type="checkbox"
                    name="themeSwitcherOne"
                    id="themeSwitcherOne"
                    className="sr-only"
                  />
                  {" "}
                  <span className="light flex items-center space-x-[6px] rounded-sm bg-[#F9FAFB] px-[18px] py-2 text-sm font-medium text-[#3758F9] dark:bg-[#374151]">
                    <svg width="16" height="16" viewBox="0 0 16 16" className="mr-[6px] fill-current">
                      <g clipPath="url(#clip0_3122_652)">
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M8 0C8.36819 0 8.66667 0.298477 8.66667 0.666667V2C8.66667 2.36819 8.36819 2.66667 8 2.66667C7.63181 2.66667 7.33333 2.36819 7.33333 2V0.666667C7.33333 0.298477 7.63181 0 8 0ZM8 5.33333C6.52724 5.33333 5.33333 6.52724 5.33333 8C5.33333 9.47276 6.52724 10.6667 8 10.6667C9.47276 10.6667 10.6667 9.47276 10.6667 8C10.6667 6.52724 9.47276 5.33333 8 5.33333ZM4 8C4 5.79086 5.79086 4 8 4C10.2091 4 12 5.79086 12 8C12 10.2091 10.2091 12 8 12C5.79086 12 4 10.2091 4 8ZM8.66667 14C8.66667 13.6318 8.36819 13.3333 8 13.3333C7.63181 13.3333 7.33333 13.6318 7.33333 14V15.3333C7.33333 15.7015 7.63181 16 8 16C8.36819 16 8.66667 15.7015 8.66667 15.3333V14ZM2.3411 2.3424C2.60145 2.08205 3.02356 2.08205 3.28391 2.3424L4.23057 3.28906C4.49092 3.54941 4.49092 3.97152 4.23057 4.23187C3.97022 4.49222 3.54811 4.49222 3.28776 4.23187L2.3411 3.28521C2.08075 3.02486 2.08075 2.60275 2.3411 2.3424ZM12.711 11.7682C12.4506 11.5078 12.0285 11.5078 11.7682 11.7682C11.5078 12.0285 11.5078 12.4506 11.7682 12.711L12.7148 13.6577C12.9752 13.918 13.3973 13.918 13.6577 13.6577C13.918 13.3973 13.918 12.9752 13.6577 12.7148L12.711 11.7682ZM0 8C0 7.63181 0.298477 7.33333 0.666667 7.33333H2C2.36819 7.33333 2.66667 7.63181 2.66667 8C2.66667 8.36819 2.36819 8.66667 2 8.66667H0.666667C0.298477 8.66667 0 8.36819 0 8ZM14 7.33333C13.6318 7.33333 13.3333 7.63181 13.3333 8C13.3333 8.36819 13.6318 8.66667 14 8.66667H15.3333C15.7015 8.66667 16 8.36819 16 8C16 7.63181 15.7015 7.33333 15.3333 7.33333H14ZM4.23057 11.7682C4.49092 12.0285 4.49092 12.4506 4.23057 12.711L3.28391 13.6577C3.02356 13.918 2.60145 13.918 2.3411 13.6577C2.08075 13.3973 2.08075 12.9752 2.3411 12.7148L3.28776 11.7682C3.54811 11.5078 3.97022 11.5078 4.23057 11.7682ZM13.6577 3.28521C13.918 3.02486 13.918 2.60275 13.6577 2.3424C13.3973 2.08205 12.9752 2.08205 12.7148 2.3424L11.7682 3.28906C11.5078 3.54941 11.5078 3.97152 11.7682 4.23187C12.0285 4.49222 12.4506 4.49222 12.711 4.23187L13.6577 3.28521Z"
                        />
                      </g>
                      <defs>
                        <clipPath id="clip0_3122_652">
                          <rect width="16" height="16" fill="white" />
                        </clipPath>
                      </defs>
                    </svg>
                    {" "}Light Mode
                  </span>
                  {" "}
                  <span className="dark flex items-center space-x-[6px] rounded-sm px-[18px] py-2 text-sm font-medium text-[#637381]">
                    <svg width="16" height="16" viewBox="0 0 16 16" className="mr-[6px] fill-current">
                      <path
                        fillRule="evenodd"
                        clipRule="evenodd"
                        d="M8.0547 1.67334C8.18372 1.90227 8.16622 2.18562 8.01003 2.39693C7.44055 3.16737 7.16651 4.11662 7.23776 5.07203C7.30901 6.02744 7.72081 6.92554 8.39826 7.60299C9.07571 8.28044 9.97381 8.69224 10.9292 8.76349C11.8846 8.83473 12.8339 8.5607 13.6043 7.99122C13.8156 7.83502 14.099 7.81753 14.3279 7.94655C14.5568 8.07556 14.6886 8.32702 14.6644 8.58868C14.5479 9.84957 14.0747 11.0512 13.3002 12.053C12.5256 13.0547 11.4818 13.8152 10.2909 14.2454C9.09992 14.6756 7.81108 14.7577 6.57516 14.4821C5.33925 14.2065 4.20738 13.5846 3.312 12.6892C2.41661 11.7939 1.79475 10.662 1.51917 9.42608C1.24359 8.19017 1.32569 6.90133 1.75588 5.71038C2.18606 4.51942 2.94652 3.47561 3.94828 2.70109C4.95005 1.92656 6.15168 1.45335 7.41257 1.33682C7.67423 1.31264 7.92568 1.44442 8.0547 1.67334ZM6.21151 2.96004C5.6931 3.1476 5.20432 3.41535 4.76384 3.75591C3.96242 4.37553 3.35405 5.21058 3.00991 6.16334C2.66576 7.11611 2.60008 8.14718 2.82054 9.13591C3.04101 10.1246 3.5385 11.0301 4.25481 11.7464C4.97111 12.4627 5.87661 12.9602 6.86534 13.1807C7.85407 13.4012 8.88514 13.3355 9.8379 12.9913C10.7907 12.6472 11.6257 12.0388 12.2453 11.2374C12.5859 10.7969 12.8536 10.3081 13.0412 9.78974C12.3391 10.0437 11.586 10.1495 10.8301 10.0931C9.55619 9.99813 8.35872 9.44907 7.45545 8.5458C6.55218 7.64253 6.00312 6.44506 5.90812 5.17118C5.85174 4.4152 5.9575 3.66212 6.21151 2.96004Z"
                      />
                    </svg>
                    {" "}Dark Mode
                  </span>
                </label>
              </div>
              <div className="mb-12">
                <label
                  htmlFor="themeSwitcherTwo"
                  className="themeSwitcherTwo relative inline-flex cursor-pointer select-none items-center"
                >
                  <input
                    type="checkbox"
                    name="themeSwitcherTwo"
                    id="themeSwitcherTwo"
                    className="sr-only"
                  />
                  {" "}
                  <span className="label flex items-center text-sm font-medium text-[#111928] dark:text-white">
                    Light
                  </span>
                  {" "}
                  <span className="slider mx-4 flex h-8 w-[60px] items-center rounded-full bg-[#CCCCCE] p-1 duration-200">
                    <span className="dot h-6 w-6 rounded-full bg-white duration-200" />
                  </span>
                  {" "}
                  <span className="label flex items-center text-sm font-medium text-[#111928] dark:text-white">
                    Dark
                  </span>
                </label>
              </div>
              <div className="mb-12">
                <label
                  htmlFor="themeSwitcherThree"
                  className="themeSwitcherThree relative inline-flex cursor-pointer select-none items-center"
                >
                  <input
                    type="checkbox"
                    name="themeSwitcherThree"
                    id="themeSwitcherThree"
                    className="sr-only"
                  />
                  {" "}
                  <span className="mr-[18px] text-sm font-medium text-[#111928] dark:text-white">
                    {text}
                  </span>
                  <div className="flex h-[46px] w-[82px] items-center justify-center rounded-md bg-white shadow-[0px_1px_4px_rgba(0,0,0,0.12)] dark:bg-[#1F2A37]">
                    <span className="light flex h-9 w-9 items-center justify-center rounded-sm bg-[#3758F9] text-white">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <g clipPath="url(#clip0_3128_692)">
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M8 0C8.36819 0 8.66667 0.298477 8.66667 0.666667V2C8.66667 2.36819 8.36819 2.66667 8 2.66667C7.63181 2.66667 7.33333 2.36819 7.33333 2V0.666667C7.33333 0.298477 7.63181 0 8 0ZM8 5.33333C6.52724 5.33333 5.33333 6.52724 5.33333 8C5.33333 9.47276 6.52724 10.6667 8 10.6667C9.47276 10.6667 10.6667 9.47276 10.6667 8C10.6667 6.52724 9.47276 5.33333 8 5.33333ZM4 8C4 5.79086 5.79086 4 8 4C10.2091 4 12 5.79086 12 8C12 10.2091 10.2091 12 8 12C5.79086 12 4 10.2091 4 8ZM8.66667 14C8.66667 13.6318 8.36819 13.3333 8 13.3333C7.63181 13.3333 7.33333 13.6318 7.33333 14V15.3333C7.33333 15.7015 7.63181 16 8 16C8.36819 16 8.66667 15.7015 8.66667 15.3333V14ZM2.3411 2.3424C2.60145 2.08205 3.02356 2.08205 3.28391 2.3424L4.23057 3.28906C4.49092 3.54941 4.49092 3.97152 4.23057 4.23187C3.97022 4.49222 3.54811 4.49222 3.28776 4.23187L2.3411 3.28521C2.08075 3.02486 2.08075 2.60275 2.3411 2.3424ZM12.711 11.7682C12.4506 11.5078 12.0285 11.5078 11.7682 11.7682C11.5078 12.0285 11.5078 12.4506 11.7682 12.711L12.7148 13.6577C12.9752 13.918 13.3973 13.918 13.6577 13.6577C13.918 13.3973 13.918 12.9752 13.6577 12.7148L12.711 11.7682ZM0 8C0 7.63181 0.298477 7.33333 0.666667 7.33333H2C2.36819 7.33333 2.66667 7.63181 2.66667 8C2.66667 8.36819 2.36819 8.66667 2 8.66667H0.666667C0.298477 8.66667 0 8.36819 0 8ZM14 7.33333C13.6318 7.33333 13.3333 7.63181 13.3333 8C13.3333 8.36819 13.6318 8.66667 14 8.66667H15.3333C15.7015 8.66667 16 8.36819 16 8C16 7.63181 15.7015 7.33333 15.3333 7.33333H14ZM4.23057 11.7682C4.49092 12.0285 4.49092 12.4506 4.23057 12.711L3.28391 13.6577C3.02356 13.918 2.60145 13.918 2.3411 13.6577C2.08075 13.3973 2.08075 12.9752 2.3411 12.7148L3.28776 11.7682C3.54811 11.5078 3.97022 11.5078 4.23057 11.7682ZM13.6577 3.28521C13.918 3.02486 13.918 2.60275 13.6577 2.3424C13.3973 2.08205 12.9752 2.08205 12.7148 2.3424L11.7682 3.28906C11.5078 3.54941 11.5078 3.97152 11.7682 4.23187C12.0285 4.49222 12.4506 4.49222 12.711 4.23187L13.6577 3.28521Z"
                            fill="currentColor"
                          />
                        </g>
                        <defs>
                          <clipPath id="clip0_3128_692">
                            <rect width="16" height="16" fill="white" />
                          </clipPath>
                        </defs>
                      </svg>
                    </span>
                    {" "}
                    <span className="dark flex h-9 w-9 items-center justify-center rounded-sm text-[#637381]">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 16 16"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M8.0547 1.67334C8.18372 1.90227 8.16622 2.18562 8.01003 2.39693C7.44055 3.16737 7.16651 4.11662 7.23776 5.07203C7.30901 6.02744 7.72081 6.92554 8.39826 7.60299C9.07571 8.28044 9.97381 8.69224 10.9292 8.76349C11.8846 8.83473 12.8339 8.5607 13.6043 7.99122C13.8156 7.83502 14.099 7.81753 14.3279 7.94655C14.5568 8.07556 14.6886 8.32702 14.6644 8.58868C14.5479 9.84957 14.0747 11.0512 13.3002 12.053C12.5256 13.0547 11.4818 13.8152 10.2909 14.2454C9.09992 14.6756 7.81108 14.7577 6.57516 14.4821C5.33925 14.2065 4.20738 13.5846 3.312 12.6892C2.41661 11.7939 1.79475 10.662 1.51917 9.42608C1.24359 8.19017 1.32569 6.90133 1.75588 5.71038C2.18606 4.51942 2.94652 3.47561 3.94828 2.70109C4.95005 1.92656 6.15168 1.45335 7.41257 1.33682C7.67423 1.31264 7.92568 1.44442 8.0547 1.67334ZM6.21151 2.96004C5.6931 3.1476 5.20432 3.41535 4.76384 3.75591C3.96242 4.37553 3.35405 5.21058 3.00991 6.16334C2.66576 7.11611 2.60008 8.14718 2.82054 9.13591C3.04101 10.1246 3.5385 11.0301 4.25481 11.7464C4.97111 12.4627 5.87661 12.9602 6.86534 13.1807C7.85407 13.4012 8.88514 13.3355 9.8379 12.9913C10.7907 12.6472 11.6257 12.0388 12.2453 11.2374C12.5859 10.7969 12.8536 10.3081 13.0412 9.78974C12.3391 10.0437 11.586 10.1495 10.8301 10.0931C9.55619 9.99813 8.35872 9.44907 7.45545 8.5458C6.55218 7.64253 6.00312 6.44506 5.90812 5.17118C5.85174 4.4152 5.9575 3.66212 6.21151 2.96004Z"
                          fill="currentColor"
                        />
                      </svg>
                    </span>
                  </div>
                </label>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
