import { AlpineScope } from "@reg/tailgrids/alpine-scope/alpine-scope"

export interface Tabs02Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Tabs02({ text = "Notification", className }: Tabs02Props) {
  return (
    <AlpineScope className={className ? "contents " + className : "contents"}>
      <section className="bg-white py-20 lg:py-[120px] dark:bg-[#111928]">
        <div className="container mx-auto px-4">
          <div data-x-data={"\n            {\n              openTab: 1,\n              activeClasses: 'bg-[#3758F9] text-white border-[#3758F9]',\n              inactiveClasses: 'text-[#111928] bg-[#F9FAFB] border-[#DFE4EA] hover:bg-[#3758F9] hover:text-white dark:bg-[#111928] dark:border-[#374151] dark:text-[#9CA3AF]',\n            }\n          "}>
            <div className="rounded-[10px] border border-[#DFE4EA] bg-white p-3 pb-0 dark:border-[#374151] dark:bg-[#1F2A37]">
              <div className="-mx-[6px] flex flex-col flex-wrap sm:flex-row">
                <div className="px-[6px] pb-3">
                  <button
                    className="w-full rounded-sm border px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 1"
                    data-x-class="openTab === 1 ? activeClasses : inactiveClasses"
                  >
                    Home
                  </button>
                </div>
                <div className="px-[6px] pb-3">
                  <button
                    className="w-full rounded-sm border px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 2"
                    data-x-class="openTab === 2 ? activeClasses : inactiveClasses"
                  >
                    Profile
                  </button>
                </div>
                <div className="px-[6px] pb-3">
                  <button
                    className="w-full rounded-sm border px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 3"
                    data-x-class="openTab === 3 ? activeClasses : inactiveClasses"
                  >
                    Settings
                  </button>
                </div>
                <div className="px-[6px] pb-3">
                  <button
                    className="w-full rounded-sm border px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 4"
                    data-x-class="openTab === 4 ? activeClasses : inactiveClasses"
                  >
                    Contact
                  </button>
                </div>
              </div>
            </div>
            <div data-x-show="openTab === 1">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 2">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab2 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 3">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab3 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 4">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab4 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-[#F9FAFB] py-20 lg:py-[120px] dark:bg-[#111928]">
        <div className="container mx-auto px-4">
          <div
            data-x-data={"\n            {\n              openTab: 1,\n              activeClasses: 'bg-[#3758F9] text-white border-[#3758F9]',\n              inactiveClasses: 'text-[#111928] bg-[#F9FAFB] border-[#DFE4EA] hover:bg-[#3758F9] hover:text-white dark:bg-[#111928] dark:text-[#9CA3AF] dark:border-[#374151]',\n            }\n          "}
            className="rounded-[10px] bg-white p-6 shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] dark:bg-[#1F2A37] dark:shadow-[0px_1px_3px_rgba(0,0,0,0.12)]"
          >
            <div className="border-b border-[#DFE4EA] pb-2 dark:border-[#374151]">
              <div className="-mx-[6px] flex flex-col flex-wrap sm:flex-row">
                <div className="px-[6px] pb-3">
                  <button
                    className="w-full rounded-sm border px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 1"
                    data-x-class="openTab === 1 ? activeClasses : inactiveClasses"
                  >
                    Home
                  </button>
                </div>
                <div className="px-[6px] pb-3">
                  <button
                    className="w-full rounded-sm border px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 2"
                    data-x-class="openTab === 2 ? activeClasses : inactiveClasses"
                  >
                    Profile
                  </button>
                </div>
                <div className="px-[6px] pb-3">
                  <button
                    className="w-full rounded-sm border px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 3"
                    data-x-class="openTab === 3 ? activeClasses : inactiveClasses"
                  >
                    Settings
                  </button>
                </div>
                <div className="px-[6px] pb-3">
                  <button
                    className="w-full rounded-sm border px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 4"
                    data-x-class="openTab === 4 ? activeClasses : inactiveClasses"
                  >
                    Contact
                  </button>
                </div>
              </div>
            </div>
            <div data-x-show="openTab === 1">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 2">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab2 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 3">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab3 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 4">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab4 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-[#F9FAFB] py-20 lg:py-[120px] dark:bg-[#111928]">
        <div className="container mx-auto px-4">
          <div
            data-x-data={"\n            {\n              openTab: 1,\n              activeClasses: 'bg-[#3758F9] text-white border-[#3758F9]',\n              inactiveClasses: 'text-[#111928] bg-[#F9FAFB] border-[#DFE4EA] hover:bg-[#3758F9] hover:text-white dark:bg-[#111928] dark:text-[#9CA3AF] dark:border-[#374151]',\n            }\n          "}
            className="rounded-[10px] bg-white p-6 shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] dark:bg-[#1F2A37] dark:shadow-[0px_1px_3px_rgba(0,0,0,0.12)]"
          >
            <div className="border-[#DFE4EA] md:border-b dark:border-[#374151]">
              <div className="-mx-[6px] flex flex-col md:flex-row">
                <div className="px-[6px]">
                  <button
                    className="mb-1 w-full rounded-sm border px-5 py-2 text-base font-medium md:mb-0 md:rounded-b-none md:border-b-0"
                    data-x-click="openTab = 1"
                    data-x-class="openTab === 1 ? activeClasses : inactiveClasses"
                  >
                    Home
                  </button>
                </div>
                <div className="px-[6px]">
                  <button
                    className="mb-1 w-full rounded-sm border px-5 py-2 text-base font-medium md:mb-0 md:rounded-b-none md:border-b-0"
                    data-x-click="openTab = 2"
                    data-x-class="openTab === 2 ? activeClasses : inactiveClasses"
                  >
                    Profile
                  </button>
                </div>
                <div className="px-[6px]">
                  <button
                    className="mb-1 w-full rounded-sm border px-5 py-2 text-base font-medium md:mb-0 md:rounded-b-none md:border-b-0"
                    data-x-click="openTab = 3"
                    data-x-class="openTab === 3 ? activeClasses : inactiveClasses"
                  >
                    Settings
                  </button>
                </div>
                <div className="px-[6px]">
                  <button
                    className="mb-1 w-full rounded-sm border px-5 py-2 text-base font-medium md:mb-0 md:rounded-b-none md:border-b-0"
                    data-x-click="openTab = 4"
                    data-x-class="openTab === 4 ? activeClasses : inactiveClasses"
                  >
                    Contact
                  </button>
                </div>
              </div>
            </div>
            <div data-x-show="openTab === 1">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 2">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab2 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 3">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab3 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 4">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab4 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-[#F9FAFB] py-20 lg:py-[120px] dark:bg-[#111928]">
        <div className="container mx-auto px-4">
          <div
            data-x-data={"\n            {\n              openTab: 1,\n              activeClasses: 'text-[#3758F9] border-[#3758F9]',\n              inactiveClasses: 'text-[#111928] border-[#DFE4EA] md:border-transparent hover:border-[#3758F9] hover:text-[#3758F9] dark:text-[#9CA3AF]',\n            }\n          "}
            className="rounded-[10px] bg-white p-6 shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] dark:bg-[#1F2A37] dark:shadow-[0px_1px_3px_rgba(0,0,0,0.12)]"
          >
            <div className="border-b border-[#DFE4EA] dark:border-[#374151]">
              <div className="-mx-5 flex flex-col md:flex-row">
                <div className="px-5">
                  <button
                    className="-mb-[1px] w-full border-b-2 py-2 text-base font-medium"
                    data-x-click="openTab = 1"
                    data-x-class="openTab === 1 ? activeClasses : inactiveClasses"
                  >
                    Profile
                  </button>
                </div>
                <div className="px-5">
                  <button
                    className="-mb-[1px] w-full border-b-2 py-2 text-base font-medium"
                    data-x-click="openTab = 2"
                    data-x-class="openTab === 2 ? activeClasses : inactiveClasses"
                  >
                    Password
                  </button>
                </div>
                <div className="px-5">
                  <button
                    className="-mb-[1px] w-full border-b-2 py-2 text-base font-medium"
                    data-x-click="openTab = 3"
                    data-x-class="openTab === 3 ? activeClasses : inactiveClasses"
                  >
                    Team
                  </button>
                </div>
                <div className="px-5">
                  <button
                    className="-mb-[1px] w-full border-b-2 py-2 text-base font-medium"
                    data-x-click="openTab = 4"
                    data-x-class="openTab === 4 ? activeClasses : inactiveClasses"
                  >
                    {text}
                  </button>
                </div>
                <div className="px-5">
                  <button
                    className="-mb-[1px] w-full border-b-2 py-2 text-base font-medium"
                    data-x-click="openTab = 5"
                    data-x-class="openTab === 5 ? activeClasses : inactiveClasses"
                  >
                    Integration
                  </button>
                </div>
                <div className="px-5">
                  <button
                    className="-mb-[1px] w-full border-b-2 py-2 text-base font-medium"
                    data-x-click="openTab = 6"
                    data-x-class="openTab === 6 ? activeClasses : inactiveClasses"
                  >
                    License
                  </button>
                </div>
              </div>
            </div>
            <div data-x-show="openTab === 1">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 2">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab2 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 3">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab3 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 4">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab4 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 5">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab5 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 6">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab6 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
          </div>
        </div>
      </section>
      <section className="bg-[#F9FAFB] py-20 lg:py-[120px] dark:bg-[#111928]">
        <div className="container mx-auto px-4">
          <div
            data-x-data={"\n            {\n              openTab: 1,\n              activeClasses: 'text-[#3758F9] border-[#3758F9] bg-[#F9FAFB] dark:bg-[#3758F9]/10',\n              inactiveClasses: 'text-[#212B36] border-transparent hover:border-[#3758F9] hover:text-[#3758F9] dark:text-[#9CA3AF]',\n            }\n          "}
            className="rounded-[10px] bg-white p-6 shadow-[0px_1px_3px_0px_rgba(166,175,195,0.40)] dark:bg-[#1F2A37] dark:shadow-[0px_1px_3px_rgba(0,0,0,0.12)]"
          >
            <div>
              <div className="-mx-[6px] flex flex-col sm:flex-row">
                <div className="px-[6px]">
                  <button
                    className="-mb-[1px] w-full border-b-2 px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 1"
                    data-x-class="openTab === 1 ? activeClasses : inactiveClasses"
                  >
                    Home
                  </button>
                </div>
                <div className="px-[6px]">
                  <button
                    className="-mb-[1px] w-full border-b-2 px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 2"
                    data-x-class="openTab === 2 ? activeClasses : inactiveClasses"
                  >
                    Profile
                  </button>
                </div>
                <div className="px-[6px]">
                  <button
                    className="-mb-[1px] w-full border-b-2 px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 3"
                    data-x-class="openTab === 3 ? activeClasses : inactiveClasses"
                  >
                    Settings
                  </button>
                </div>
                <div className="px-[6px]">
                  <button
                    className="-mb-[1px] w-full border-b-2 px-5 py-2 text-base font-medium"
                    data-x-click="openTab = 4"
                    data-x-class="openTab === 4 ? activeClasses : inactiveClasses"
                  >
                    Contact
                  </button>
                </div>
              </div>
            </div>
            <div data-x-show="openTab === 1">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 2">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab2 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 3">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab3 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
            <div data-x-show="openTab === 4">
              <p className="mt-8 text-base text-[#637381] dark:text-[#9CA3AF]">
                Tab4 ipsum dolor sit amet, consectetur adipiscing elit. Suspendisse luctus ligula nec dolor placerat, a consequat elit volutpat. Quisque nibh lacus, posuere et turpis in, pretium facilisis nisl. Proin congue sem vel sollicitudin sagittis. Class aptent taciti sociosqu ad litora torquent per conubia nostra, per
              </p>
            </div>
          </div>
        </div>
      </section>
    </AlpineScope>
  )
}
