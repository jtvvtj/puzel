export interface StatusIndicatorProps {
  /** Clase CSS */
  className?: string
}

export function StatusIndicator({ className }: StatusIndicatorProps) {
  return (
    <div className={className ? "flex items-center justify-center " + className : "flex items-center justify-center"}>
      <div className="relative me-4">
        <img
          className="w-10 h-10 rounded-full"
          src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
          alt="profile image"
        />
        {" "}
        <span className="top-0 start-7 absolute w-3.5 h-3.5 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full" />
      </div>
      <div className="relative">
        <img
          className="w-10 h-10 rounded-full"
          src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
          alt="profile image"
        />
        {" "}
        <span className="top-0 start-7 absolute w-3.5 h-3.5 bg-red-500 border-2 border-white dark:border-gray-800 rounded-full" />
      </div>
    </div>
  )
}
