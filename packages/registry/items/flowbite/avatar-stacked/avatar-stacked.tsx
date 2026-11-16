export interface AvatarStackedProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AvatarStacked({ text = "+99", className }: AvatarStackedProps) {
  return (
    <div className={className ? "flex justify-center gap-4 rtl:gap-8 " + className : "flex justify-center gap-4 rtl:gap-8"}>
      <div className="flex -space-x-4 rtl:space-x-reverse">
        <img
          className="w-10 h-10 border-2 border-white rounded-full dark:border-gray-800"
          src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
          alt=""
        />
        {" "}
        <img
          className="w-10 h-10 border-2 border-white rounded-full dark:border-gray-800"
          src="https://flowbite.com/docs/images/people/profile-picture-2.jpg"
          alt=""
        />
        {" "}
        <img
          className="w-10 h-10 border-2 border-white rounded-full dark:border-gray-800"
          src="https://flowbite.com/docs/images/people/profile-picture-3.jpg"
          alt=""
        />
        {" "}
        <img
          className="w-10 h-10 border-2 border-white rounded-full dark:border-gray-800"
          src="https://flowbite.com/docs/images/people/profile-picture-4.jpg"
          alt=""
        />
      </div>
      <div className="flex -space-x-4 rtl:space-x-reverse">
        <img
          className="w-10 h-10 border-2 border-white rounded-full dark:border-gray-800"
          src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
          alt=""
        />
        {" "}
        <img
          className="w-10 h-10 border-2 border-white rounded-full dark:border-gray-800"
          src="https://flowbite.com/docs/images/people/profile-picture-2.jpg"
          alt=""
        />
        {" "}
        <img
          className="w-10 h-10 border-2 border-white rounded-full dark:border-gray-800"
          src="https://flowbite.com/docs/images/people/profile-picture-3.jpg"
          alt=""
        />
        {" "}
        <a
          className="flex items-center justify-center w-10 h-10 text-xs font-medium text-white bg-gray-700 border-2 border-white rounded-full hover:bg-gray-600 dark:border-gray-800"
          href="#"
        >
          {text}
        </a>
      </div>
    </div>
  )
}
