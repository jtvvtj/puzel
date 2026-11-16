export interface Avatars05Props {
  /** Clase CSS */
  className?: string
}

export function Avatars05({ className }: Avatars05Props) {
  return (
    <section className={className ? "bg-white py-[75px] dark:bg-[#111928] " + className : "bg-white py-[75px] dark:bg-[#111928]"}>
      <div className="mx-auto px-4 sm:container">
        <div className="flex items-end justify-center space-x-2 sm:space-x-5">
          <div className="relative h-6 w-6 rounded-full">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-01.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
            {" "}
            <span className="absolute right-0 top-0 block h-[7px] w-[7px] rounded-full border border-white bg-[#219653] dark:border-[#111928]" />
          </div>
          <div className="relative h-[38px] w-[38px] rounded-full">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-02.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
            {" "}
            <span className="absolute right-0 top-0 block h-3 w-3 rounded-full border-2 border-white bg-[#219653] dark:border-[#111928]" />
          </div>
          <div className="relative h-[42px] w-[42px] rounded-full">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-03.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
            {" "}
            <span className="absolute right-0 top-0 block h-[13px] w-[13px] rounded-full border-[2.3px] border-white bg-[#219653] dark:border-[#111928]" />
          </div>
          <div className="relative h-[52px] w-[52px] rounded-full">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-04.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
            {" "}
            <span className="absolute right-0 top-0 block h-[15px] w-[15px] rounded-full border-[2.7px] border-white bg-[#219653] dark:border-[#111928]" />
          </div>
          <div className="relative h-20 w-20 rounded-full">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-05.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
            {" "}
            <span className="absolute right-0 top-0 block h-[18px] w-[18px] rounded-full border-[3px] border-white bg-[#219653] dark:border-[#111928]" />
          </div>
        </div>
      </div>
    </section>
  )
}
