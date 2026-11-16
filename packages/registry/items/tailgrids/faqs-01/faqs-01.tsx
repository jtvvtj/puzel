import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface Faqs01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Faqs01({ text = "How long we deliver your first blog post?", className }: Faqs01Props) {
  return (
    <AlpineScope className={className ? "contents " + className : "contents"}>
      <section
        data-x-data={"\n        {\n          openFaq1: false, \n          openFaq2: false, \n          openFaq3: false, \n          openFaq4: false, \n          openFaq5: false, \n          openFaq6: false\n        }\n      "}
        className="relative z-20 overflow-hidden bg-white pb-12 pt-20 lg:pb-[90px] lg:pt-[120px] dark:bg-[#111928]"
      >
        <div className="container mx-auto px-4">
          <div className="-mx-4 flex flex-wrap">
            <div className="w-full px-4">
              <div className="mx-auto mb-[60px] max-w-[520px] text-center lg:mb-20">
                <span className="mb-2 block text-lg font-semibold text-[#3758F9]">FAQ</span>
                <h2 className="mb-4 text-3xl font-bold text-[#111928] sm:text-[40px]/[48px] dark:text-white">
                  Any Questions? Look Here
                </h2>
                <p className="text-base text-[#637381] dark:text-[#9CA3AF]">
                  There are many variations of passages of Lorem Ipsum available but the majority have suffered alteration in some form.
                </p>
              </div>
            </div>
          </div>
          <div className="-mx-4 flex flex-wrap">
            <div className="w-full px-4 lg:w-1/2">
              <div className="mb-8 w-full rounded-lg bg-white p-4 shadow-[0px_20px_95px_0px_rgba(201,203,204,0.30)] sm:p-8 lg:px-6 xl:px-8 dark:bg-[#1F2A37] dark:shadow-[0px_20px_95px_0px_rgba(0,0,0,0.30)]">
                <button className="faq-btn flex w-full text-left" data-x-click="openFaq1 = !openFaq1">
                  <div className="mr-5 flex h-10 w-full max-w-[40px] items-center justify-center rounded-lg bg-[#3758F9]/5 text-[#3758F9] dark:bg-white/5">
                    <svg
                      data-x-class="openFaq1 && 'rotate-180'"
                      width="22"
                      height="22"
                      viewBox="0 0 22 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M11 15.675C10.7937 15.675 10.6219 15.6062 10.45 15.4687L2.54374 7.69998C2.23436 7.3906 2.23436 6.90935 2.54374 6.59998C2.85311 6.2906 3.33436 6.2906 3.64374 6.59998L11 13.7844L18.3562 6.53123C18.6656 6.22185 19.1469 6.22185 19.4562 6.53123C19.7656 6.8406 19.7656 7.32185 19.4562 7.63123L11.55 15.4C11.3781 15.5719 11.2062 15.675 11 15.675Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>
                  <div className="w-full">
                    <h4 className="mt-1 text-lg font-semibold text-[#111928] dark:text-white">
                      {text}
                    </h4>
                  </div>
                </button>
                <div data-x-show="openFaq1" className="faq-content pl-[62px]">
                  <p className="py-3 text-base leading-relaxed text-[#637381] dark:text-[#9CA3AF]">
                    It takes 2-3 weeks to get your first blog post ready. That includes the in-depth research & creation of your monthly content marketing strategy that we do before writing your first blog post, Ipsum available .
                  </p>
                </div>
              </div>
              <div className="mb-8 w-full rounded-lg bg-white p-4 shadow-[0px_20px_95px_0px_rgba(201,203,204,0.30)] sm:p-8 lg:px-6 xl:px-8 dark:bg-[#1F2A37] dark:shadow-[0px_20px_95px_0px_rgba(0,0,0,0.30)]">
                <button className="faq-btn flex w-full text-left" data-x-click="openFaq2 = !openFaq2">
                  <div className="mr-5 flex h-10 w-full max-w-[40px] items-center justify-center rounded-lg bg-[#3758F9]/5 text-[#3758F9] dark:bg-white/5">
                    <svg
                      data-x-class="openFaq2 && 'rotate-180'"
                      width="22"
                      height="22"
                      viewBox="0 0 22 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M11 15.675C10.7937 15.675 10.6219 15.6062 10.45 15.4687L2.54374 7.69998C2.23436 7.3906 2.23436 6.90935 2.54374 6.59998C2.85311 6.2906 3.33436 6.2906 3.64374 6.59998L11 13.7844L18.3562 6.53123C18.6656 6.22185 19.1469 6.22185 19.4562 6.53123C19.7656 6.8406 19.7656 7.32185 19.4562 7.63123L11.55 15.4C11.3781 15.5719 11.2062 15.675 11 15.675Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>
                  <div className="w-full">
                    <h4 className="mt-1 text-lg font-semibold text-[#111928] dark:text-white">
                      How long we deliver your first blog post?
                    </h4>
                  </div>
                </button>
                <div data-x-show="openFaq2" className="faq-content pl-[62px]">
                  <p className="py-3 text-base leading-relaxed text-[#637381] dark:text-[#9CA3AF]">
                    It takes 2-3 weeks to get your first blog post ready. That includes the in-depth research & creation of your monthly content marketing strategy that we do before writing your first blog post, Ipsum available .
                  </p>
                </div>
              </div>
              <div className="mb-8 w-full rounded-lg bg-white p-4 shadow-[0px_20px_95px_0px_rgba(201,203,204,0.30)] sm:p-8 lg:px-6 xl:px-8 dark:bg-[#1F2A37] dark:shadow-[0px_20px_95px_0px_rgba(0,0,0,0.30)]">
                <button className="faq-btn flex w-full text-left" data-x-click="openFaq3 = !openFaq3">
                  <div className="mr-5 flex h-10 w-full max-w-[40px] items-center justify-center rounded-lg bg-[#3758F9]/5 text-[#3758F9] dark:bg-white/5">
                    <svg
                      data-x-class="openFaq3 && 'rotate-180'"
                      width="22"
                      height="22"
                      viewBox="0 0 22 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M11 15.675C10.7937 15.675 10.6219 15.6062 10.45 15.4687L2.54374 7.69998C2.23436 7.3906 2.23436 6.90935 2.54374 6.59998C2.85311 6.2906 3.33436 6.2906 3.64374 6.59998L11 13.7844L18.3562 6.53123C18.6656 6.22185 19.1469 6.22185 19.4562 6.53123C19.7656 6.8406 19.7656 7.32185 19.4562 7.63123L11.55 15.4C11.3781 15.5719 11.2062 15.675 11 15.675Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>
                  <div className="w-full">
                    <h4 className="mt-1 text-lg font-semibold text-[#111928] dark:text-white">
                      How long we deliver your first blog post?
                    </h4>
                  </div>
                </button>
                <div data-x-show="openFaq3" className="faq-content pl-[62px]">
                  <p className="py-3 text-base leading-relaxed text-[#637381] dark:text-[#9CA3AF]">
                    It takes 2-3 weeks to get your first blog post ready. That includes the in-depth research & creation of your monthly content marketing strategy that we do before writing your first blog post, Ipsum available .
                  </p>
                </div>
              </div>
            </div>
            <div className="w-full px-4 lg:w-1/2">
              <div className="mb-8 w-full rounded-lg bg-white p-4 shadow-[0px_20px_95px_0px_rgba(201,203,204,0.30)] sm:p-8 lg:px-6 xl:px-8 dark:bg-[#1F2A37] dark:shadow-[0px_20px_95px_0px_rgba(0,0,0,0.30)]">
                <button className="faq-btn flex w-full text-left" data-x-click="openFaq4 = !openFaq4">
                  <div className="mr-5 flex h-10 w-full max-w-[40px] items-center justify-center rounded-lg bg-[#3758F9]/5 text-[#3758F9] dark:bg-white/5">
                    <svg
                      data-x-class="openFaq4 && 'rotate-180'"
                      width="22"
                      height="22"
                      viewBox="0 0 22 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M11 15.675C10.7937 15.675 10.6219 15.6062 10.45 15.4687L2.54374 7.69998C2.23436 7.3906 2.23436 6.90935 2.54374 6.59998C2.85311 6.2906 3.33436 6.2906 3.64374 6.59998L11 13.7844L18.3562 6.53123C18.6656 6.22185 19.1469 6.22185 19.4562 6.53123C19.7656 6.8406 19.7656 7.32185 19.4562 7.63123L11.55 15.4C11.3781 15.5719 11.2062 15.675 11 15.675Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>
                  <div className="w-full">
                    <h4 className="mt-1 text-lg font-semibold text-[#111928] dark:text-white">
                      How long we deliver your first blog post?
                    </h4>
                  </div>
                </button>
                <div data-x-show="openFaq4" className="faq-content pl-[62px]">
                  <p className="py-3 text-base leading-relaxed text-[#637381] dark:text-[#9CA3AF]">
                    It takes 2-3 weeks to get your first blog post ready. That includes the in-depth research & creation of your monthly content marketing strategy that we do before writing your first blog post, Ipsum available .
                  </p>
                </div>
              </div>
              <div className="mb-8 w-full rounded-lg bg-white p-4 shadow-[0px_20px_95px_0px_rgba(201,203,204,0.30)] sm:p-8 lg:px-6 xl:px-8 dark:bg-[#1F2A37] dark:shadow-[0px_20px_95px_0px_rgba(0,0,0,0.30)]">
                <button className="faq-btn flex w-full text-left" data-x-click="openFaq5 = !openFaq5">
                  <div className="mr-5 flex h-10 w-full max-w-[40px] items-center justify-center rounded-lg bg-[#3758F9]/5 text-[#3758F9] dark:bg-white/5">
                    <svg
                      data-x-class="openFaq5 && 'rotate-180'"
                      width="22"
                      height="22"
                      viewBox="0 0 22 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M11 15.675C10.7937 15.675 10.6219 15.6062 10.45 15.4687L2.54374 7.69998C2.23436 7.3906 2.23436 6.90935 2.54374 6.59998C2.85311 6.2906 3.33436 6.2906 3.64374 6.59998L11 13.7844L18.3562 6.53123C18.6656 6.22185 19.1469 6.22185 19.4562 6.53123C19.7656 6.8406 19.7656 7.32185 19.4562 7.63123L11.55 15.4C11.3781 15.5719 11.2062 15.675 11 15.675Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>
                  <div className="w-full">
                    <h4 className="mt-1 text-lg font-semibold text-[#111928] dark:text-white">
                      How long we deliver your first blog post?
                    </h4>
                  </div>
                </button>
                <div data-x-show="openFaq5" className="faq-content pl-[62px]">
                  <p className="py-3 text-base leading-relaxed text-[#637381] dark:text-[#9CA3AF]">
                    It takes 2-3 weeks to get your first blog post ready. That includes the in-depth research & creation of your monthly content marketing strategy that we do before writing your first blog post, Ipsum available .
                  </p>
                </div>
              </div>
              <div className="mb-8 w-full rounded-lg bg-white p-4 shadow-[0px_20px_95px_0px_rgba(201,203,204,0.30)] sm:p-8 lg:px-6 xl:px-8 dark:bg-[#1F2A37] dark:shadow-[0px_20px_95px_0px_rgba(0,0,0,0.30)]">
                <button className="faq-btn flex w-full text-left" data-x-click="openFaq6 = !openFaq6">
                  <div className="mr-5 flex h-10 w-full max-w-[40px] items-center justify-center rounded-lg bg-[#3758F9]/5 text-[#3758F9] dark:bg-white/5">
                    <svg
                      data-x-class="openFaq6 && 'rotate-180'"
                      width="22"
                      height="22"
                      viewBox="0 0 22 22"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M11 15.675C10.7937 15.675 10.6219 15.6062 10.45 15.4687L2.54374 7.69998C2.23436 7.3906 2.23436 6.90935 2.54374 6.59998C2.85311 6.2906 3.33436 6.2906 3.64374 6.59998L11 13.7844L18.3562 6.53123C18.6656 6.22185 19.1469 6.22185 19.4562 6.53123C19.7656 6.8406 19.7656 7.32185 19.4562 7.63123L11.55 15.4C11.3781 15.5719 11.2062 15.675 11 15.675Z"
                        fill="currentColor"
                      />
                    </svg>
                  </div>
                  <div className="w-full">
                    <h4 className="mt-1 text-lg font-semibold text-[#111928] dark:text-white">
                      How long we deliver your first blog post?
                    </h4>
                  </div>
                </button>
                <div data-x-show="openFaq6" className="faq-content pl-[62px]">
                  <p className="py-3 text-base leading-relaxed text-[#637381] dark:text-[#9CA3AF]">
                    It takes 2-3 weeks to get your first blog post ready. That includes the in-depth research & creation of your monthly content marketing strategy that we do before writing your first blog post, Ipsum available .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <div className="absolute bottom-0 right-0 z-[-1]">
          <svg
            width="1440"
            height="886"
            viewBox="0 0 1440 886"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              opacity="0.5"
              d="M193.307 -273.321L1480.87 1014.24L1121.85 1373.26C1121.85 1373.26 731.745 983.231 478.513 729.927C225.976 477.317 -165.714 85.6993 -165.714 85.6993L193.307 -273.321Z"
              fill="url(#paint0_linear)"
            />
            <defs>
              <linearGradient
                id="paint0_linear"
                x1="1308.65"
                y1="1142.58"
                x2="602.827"
                y2="-418.681"
                gradientUnits="userSpaceOnUse"
              >
                <stop stopColor="#3056D3" stopOpacity="0.36" />
                <stop offset="1" stopColor="#F5F2FD" stopOpacity="0" />
                <stop offset="1" stopColor="#F5F2FD" stopOpacity="0.096144" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </section>
    </AlpineScope>
  )
}
