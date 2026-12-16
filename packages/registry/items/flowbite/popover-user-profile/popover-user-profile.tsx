import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"

export interface PopoverUserProfileProps {
  /** Texto */
  text?: string
  /** Avatar (URL) */
  avatar?: string
  /** Autor */
  author?: string
  /** Clase CSS */
  className?: string
}

export function PopoverUserProfile({ text = "User profile", avatar = "https://flowbite.com/docs/images/people/profile-picture-1.jpg", author = "Jese Leos", className }: PopoverUserProfileProps) {
  return (
    <FlowbiteScope
      className={className ? "flex justify-center pt-52 " + className : "flex justify-center pt-52"}
    >
      <button
        data-popover-target="popover-user-profile"
        type="button"
        className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:outline-none focus:ring-blue-300 font-medium rounded-lg text-sm px-5 py-2.5 text-center dark:bg-blue-600 dark:hover:bg-blue-700 dark:focus:ring-blue-800"
      >
        {text}
      </button>
      <div
        data-popover=""
        id="popover-user-profile"
        role="tooltip"
        className="absolute z-10 invisible inline-block w-64 text-sm text-gray-500 transition-opacity duration-300 bg-white border border-gray-200 rounded-lg shadow-xs opacity-0 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-600"
      >
        <div className="p-3">
          <div className="flex items-center justify-between mb-2">
            <a href="#">
              <img
                className="w-10 h-10 rounded-full"
                src={avatar}
                alt="Jese Leos"
              />
            </a>
            <div>
              <button
                type="button"
                className="text-white bg-blue-700 hover:bg-blue-800 focus:ring-4 focus:ring-blue-300 font-medium rounded-lg text-xs px-3 py-1.5 dark:bg-blue-600 dark:hover:bg-blue-700 focus:outline-none dark:focus:ring-blue-800"
              >
                Follow
              </button>
            </div>
          </div>
          <p className="text-base font-semibold leading-none text-gray-900 dark:text-white">
            <a href="#">{author}</a>
          </p>
          <p className="mb-3 text-sm font-normal">
            <a href="#" className="hover:underline">@jeseleos</a>
          </p>
          <p className="mb-4 text-sm">
            Open-source contributor. Building{" "}
            <a href="#" className="text-blue-600 dark:text-blue-500 hover:underline">flowbite.com</a>
            .
          </p>
          <ul className="flex text-sm">
            <li className="me-2">
              <a href="#" className="hover:underline">
                <span className="font-semibold text-gray-900 dark:text-white">799</span>
                {" "}
                <span>Following</span>
              </a>
            </li>
            <li>
              <a href="#" className="hover:underline">
                <span className="font-semibold text-gray-900 dark:text-white">3,758</span>
                {" "}
                <span>Followers</span>
              </a>
            </li>
          </ul>
        </div>
        <div data-popper-arrow="" />
      </div>
    </FlowbiteScope>
  )
}
