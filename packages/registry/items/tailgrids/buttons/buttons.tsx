export interface ButtonsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Buttons({ text = "Button", className }: ButtonsProps) {
  return (
    <section className={className ? "pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928] " + className : "pb-10 pt-20 lg:pb-20 lg:pt-[120px] dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="-mx-4 flex flex-wrap">
          <div className="w-full px-4">
            <div className="mb-5 flex flex-wrap items-center gap-5">
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#3758F9] bg-[#3758F9] px-7 py-3 text-center text-base font-medium text-white hover:border-[#1B44C8] hover:bg-[#1B44C8] active:border-[#1B44C8] active:bg-[#1B44C8] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                {text}
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#3758F9] px-7 py-3 text-center text-base font-medium text-[#3758F9] hover:bg-[#E1E8FF] active:bg-[#ADBCF2] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#3758F9] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#F3F4F6] active:border-[#E1E8FF] active:bg-[#E1E8FF] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#3758F9] bg-[#3758F9] px-7 py-3 text-center text-base font-medium text-white hover:border-[#1B44C8] hover:bg-[#1B44C8] active:border-[#1B44C8] active:bg-[#1B44C8] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#3758F9] px-7 py-3 text-center text-base font-medium text-[#3758F9] hover:bg-[#E1E8FF] active:bg-[#ADBCF2] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#3758F9] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#F3F4F6] active:border-[#E1E8FF] active:bg-[#E1E8FF] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#3758F9] bg-[#3758F9] px-7 py-3 text-center text-base font-medium text-white hover:border-[#1B44C8] hover:bg-[#1B44C8] active:border-[#1B44C8] active:bg-[#1B44C8] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#3758F9] px-7 py-3 text-center text-base font-medium text-[#3758F9] hover:bg-[#E1E8FF] active:bg-[#ADBCF2] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#3758F9] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#F3F4F6] active:border-[#E1E8FF] active:bg-[#E1E8FF] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
            </div>
            <div className="mb-5 flex flex-wrap items-center gap-5">
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#13C296] bg-[#13C296] px-7 py-3 text-center text-base font-medium text-white hover:border-[#0BB489] hover:bg-[#0BB489] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#13C296] px-7 py-3 text-center text-base font-medium text-[#13C296] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#13C296] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#13C296] bg-[#13C296] px-7 py-3 text-center text-base font-medium text-white hover:border-[#0BB489] hover:bg-[#0BB489] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#13C296] px-7 py-3 text-center text-base font-medium text-[#13C296] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#13C296] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#13C296] bg-[#13C296] px-7 py-3 text-center text-base font-medium text-white hover:border-[#0BB489] hover:bg-[#0BB489] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#13C296] px-7 py-3 text-center text-base font-medium text-[#13C296] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#13C296] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                Button
              </a>
            </div>
            <div className="mb-5 flex flex-wrap items-center gap-5">
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#111928] bg-[#111928] px-7 py-3 text-center text-base font-medium text-white hover:border-[#637381] hover:bg-[#637381] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:bg-[#1F2A37]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#111928] px-7 py-3 text-center text-base font-medium text-[#111928] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:text-white dark:hover:bg-[#374151]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#111928] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:bg-[#F3F4F6] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)] dark:hover:bg-[#374151]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#111928] bg-[#111928] px-7 py-3 text-center text-base font-medium text-white hover:border-[#637381] hover:bg-[#637381] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:bg-[#1F2A37]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#111928] px-7 py-3 text-center text-base font-medium text-[#111928] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:text-white dark:hover:bg-[#374151]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#111928] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:bg-[#F3F4F6] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)] dark:hover:bg-[#374151]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#111928] bg-[#111928] px-7 py-3 text-center text-base font-medium text-white hover:border-[#637381] hover:bg-[#637381] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:bg-[#1F2A37]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#111928] px-7 py-3 text-center text-base font-medium text-[#111928] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:text-white dark:hover:bg-[#374151]"
              >
                Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#111928] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:bg-[#F3F4F6] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)] dark:hover:bg-[#374151]"
              >
                Button
              </a>
            </div>
            <div className="mb-5 flex flex-wrap items-center gap-5">
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#3758F9] bg-[#3758F9] px-7 py-3 text-center text-base font-medium text-white hover:border-[#1B44C8] hover:bg-[#1B44C8] active:border-[#1B44C8] active:bg-[#1B44C8] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#3758F9] px-7 py-3 text-center text-base font-medium text-[#3758F9] hover:bg-[#E1E8FF] active:bg-[#ADBCF2] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#3758F9] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#F3F4F6] active:border-[#E1E8FF] active:bg-[#E1E8FF] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#3758F9] bg-[#3758F9] px-7 py-3 text-center text-base font-medium text-white hover:border-[#1B44C8] hover:bg-[#1B44C8] active:border-[#1B44C8] active:bg-[#1B44C8] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#3758F9] px-7 py-3 text-center text-base font-medium text-[#3758F9] hover:bg-[#E1E8FF] active:bg-[#ADBCF2] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#3758F9] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#F3F4F6] active:border-[#E1E8FF] active:bg-[#E1E8FF] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#3758F9] bg-[#3758F9] px-7 py-3 text-center text-base font-medium text-white hover:border-[#1B44C8] hover:bg-[#1B44C8] active:border-[#1B44C8] active:bg-[#1B44C8] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#3758F9] px-7 py-3 text-center text-base font-medium text-[#3758F9] hover:bg-[#E1E8FF] active:bg-[#ADBCF2] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#3758F9] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#F3F4F6] active:border-[#E1E8FF] active:bg-[#E1E8FF] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
            </div>
            <div className="mb-5 flex flex-wrap items-center gap-5">
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#13C296] bg-[#13C296] px-7 py-3 text-center text-base font-medium text-white hover:border-[#0BB489] hover:bg-[#0BB489] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#13C296] px-7 py-3 text-center text-base font-medium text-[#13C296] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#13C296] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#13C296] bg-[#13C296] px-7 py-3 text-center text-base font-medium text-white hover:border-[#0BB489] hover:bg-[#0BB489] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#13C296] px-7 py-3 text-center text-base font-medium text-[#13C296] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#13C296] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#13C296] bg-[#13C296] px-7 py-3 text-center text-base font-medium text-white hover:border-[#0BB489] hover:bg-[#0BB489] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#13C296] px-7 py-3 text-center text-base font-medium text-[#13C296] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#13C296] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#E8FBF6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
            </div>
            <div className="mb-5 flex flex-wrap items-center gap-5">
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#111928] bg-[#111928] px-7 py-3 text-center text-base font-medium text-white hover:border-[#637381] hover:bg-[#637381] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:bg-[#1F2A37]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-[#111928] px-7 py-3 text-center text-base font-medium text-[#111928] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:text-white dark:hover:bg-[#374151]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#111928] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:bg-[#F3F4F6] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)] dark:hover:bg-[#374151]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#111928] bg-[#111928] px-7 py-3 text-center text-base font-medium text-white hover:border-[#637381] hover:bg-[#637381] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:bg-[#1F2A37]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-[#111928] px-7 py-3 text-center text-base font-medium text-[#111928] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:text-white dark:hover:bg-[#374151]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-md border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#111928] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:bg-[#F3F4F6] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)] dark:hover:bg-[#374151]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#111928] bg-[#111928] px-7 py-3 text-center text-base font-medium text-white hover:border-[#637381] hover:bg-[#637381] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:bg-[#1F2A37]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-[#111928] px-7 py-3 text-center text-base font-medium text-[#111928] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:border-[#1F2A37] dark:text-white dark:hover:bg-[#374151]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
              {" "}
              <a
                href="#"
                className="inline-flex items-center justify-center rounded-full border border-transparent bg-white px-7 py-3 text-center text-base font-medium text-[#111928] shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] hover:bg-[#DEE2E6] disabled:border-[#E5E7EB] disabled:bg-[#E5E7EB] disabled:text-[#6B7280] dark:bg-[#F3F4F6] dark:shadow-[0px_10px_15px_0px_rgba(5,13,29,0.18)] dark:hover:bg-[#374151]"
              >
                <span className="pr-[10px]">
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    className="fill-current"
                  >
                    <g clipPath="url(#clip0_906_8052)">
                      <path d="M13.1875 9.28125H10.6875V6.8125C10.6875 6.4375 10.375 6.125 9.96875 6.125C9.59375 6.125 9.28125 6.4375 9.28125 6.84375V9.3125H6.8125C6.4375 9.3125 6.125 9.625 6.125 10.0312C6.125 10.4062 6.4375 10.7187 6.84375 10.7187H9.3125V13.1875C9.3125 13.5625 9.625 13.875 10.0312 13.875C10.4062 13.875 10.7187 13.5625 10.7187 13.1562V10.6875H13.1875C13.5625 10.6875 13.875 10.375 13.875 9.96875C13.875 9.59375 13.5625 9.28125 13.1875 9.28125Z" />
                      <path d="M10 0.5625C4.78125 0.5625 0.5625 4.78125 0.5625 10C0.5625 15.2188 4.8125 19.4688 10.0312 19.4688C15.25 19.4688 19.5 15.2188 19.5 10C19.4688 4.78125 15.2188 0.5625 10 0.5625ZM10 18.0625C5.5625 18.0625 1.96875 14.4375 1.96875 10C1.96875 5.5625 5.5625 1.96875 10 1.96875C14.4375 1.96875 18.0625 5.5625 18.0625 10C18.0625 14.4375 14.4375 18.0625 10 18.0625Z" />
                    </g>
                    <defs>
                      <clipPath id="clip0_906_8052">
                        <rect width="20" height="20" fill="white" />
                      </clipPath>
                    </defs>
                  </svg>
                </span>
                {" "}Button
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
