export interface Avatars03Props {
  /** Clase CSS */
  className?: string
}

export function Avatars03({ className }: Avatars03Props) {
  return (
    <section className={className ? "bg-white py-[75px] dark:bg-[#111928] " + className : "bg-white py-[75px] dark:bg-[#111928]"}>
      <div className="mx-auto px-4 sm:container">
        <div className="flex items-end justify-center space-x-2 sm:space-x-5">
          <div className="h-6 w-6 rounded-sm">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-01.jpg"
              alt="avatar"
              className="h-full w-full rounded-sm object-cover object-center"
            />
          </div>
          <div className="h-[38px] w-[38px] rounded-sm">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-02.jpg"
              alt="avatar"
              className="h-full w-full rounded-sm object-cover object-center"
            />
          </div>
          <div className="h-[42px] w-[42px] rounded-sm">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-03.jpg"
              alt="avatar"
              className="h-full w-full rounded-sm object-cover object-center"
            />
          </div>
          <div className="h-[52px] w-[52px] rounded-sm">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-04.jpg"
              alt="avatar"
              className="h-full w-full rounded-sm object-cover object-center"
            />
          </div>
          <div className="h-20 w-20 rounded-sm">
            <img
              src="https://raw.githubusercontent.com/TailGrids/tailgrids/legacy/core-components/images/avatar/image-05.jpg"
              alt="avatar"
              className="h-full w-full rounded-sm object-cover object-center"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
