import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface Modals01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Modals01({ text = "View Details", className }: Modals01Props) {
  return (
    <AlpineScope className={className ? "contents " + className : "contents"}>
      <section data-x-data="{modalOpen: false}">
        <div className="container mx-auto px-4 py-20">
          <button
            data-x-click="modalOpen = true"
            className="rounded-full bg-[#3758F9] px-6 py-3 text-base font-medium text-white"
          >
            Open Modal
          </button>
        </div>
        <div
          data-x-show="modalOpen"
          x-transition=""
          className="fixed left-0 top-0 flex h-full min-h-screen w-full items-center justify-center bg-[#111928]/90 px-4 py-5"
        >
          <div
            data-x-click-outside="modalOpen = false"
            className="w-full max-w-[570px] rounded-[20px] bg-white px-8 py-12 text-center md:px-[70px] md:py-[60px] dark:bg-[#1F2A37]"
          >
            <h3 className="pb-[18px] text-xl font-semibold text-[#111928] sm:text-2xl dark:text-white">
              Your Message Sent Successfully
            </h3>
            <span className="mx-auto mb-6 inline-block h-1 w-[90px] rounded-sm bg-[#3758F9]" />
            <p className="mb-10 text-base leading-relaxed text-[#637381] dark:text-[#9CA3AF]">
              Lorem Ipsum is simply dummy text of the printing and typesetting industry. Lorem Ipsum has been the industry's standard dummy text ever since
            </p>
            <div className="-mx-3 flex flex-wrap">
              <div className="w-1/2 px-3">
                <button
                  data-x-click="modalOpen = false"
                  className="block w-full rounded-md border border-[#DFE4EA] p-3 text-center text-base font-medium text-[#111928] transition hover:border-red-600 hover:bg-red-600 hover:text-white dark:text-white"
                >
                  Cancel
                </button>
              </div>
              <div className="w-1/2 px-3">
                <button className="block w-full rounded-md border border-[#3758F9] bg-[#3758F9] p-3 text-center text-base font-medium text-white transition hover:bg-[#1C3FB7]">
                  {text}
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </AlpineScope>
  )
}
