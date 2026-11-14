export interface Avatars09Props {
  /** Clase CSS */
  className?: string
}

export function Avatars09({ className }: Avatars09Props) {
  return (
    <section className={className ? "bg-white py-[75px] dark:bg-[#111928] " + className : "bg-white py-[75px] dark:bg-[#111928]"}>
      <div className="mx-auto px-4 sm:container">
        <div className="flex items-end justify-center">
          <div className="h-[60px] w-[60px] rounded-full border-4 border-white dark:border-[#374151]">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-01.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
          </div>
          <div className="-ml-5 h-[60px] w-[60px] rounded-full border-4 border-white dark:border-[#374151]">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-02.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
          </div>
          <div className="-ml-5 h-[60px] w-[60px] rounded-full border-4 border-white dark:border-[#374151]">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-03.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
          </div>
          <div className="-ml-5 h-[60px] w-[60px] rounded-full border-4 border-white dark:border-[#374151]">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-04.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
          </div>
          <div className="-ml-5 h-[60px] w-[60px] rounded-full border-4 border-white dark:border-[#374151]">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-05.jpg"
              alt="avatar"
              className="h-full w-full rounded-full object-cover object-center"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
