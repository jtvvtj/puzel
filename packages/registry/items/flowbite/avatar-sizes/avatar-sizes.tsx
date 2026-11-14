export interface AvatarSizesProps {
  /** Clase CSS */
  className?: string
}

export function AvatarSizes({ className }: AvatarSizesProps) {
  return (
    <div className={className ? "flex flex-wrap items-center justify-center gap-6 " + className : "flex flex-wrap items-center justify-center gap-6"}>
      <img
        className="w-6 h-6 rounded-sm"
        src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
        alt="Extra small avatar"
      />
      {" "}
      <img
        className="w-8 h-8 rounded-sm"
        src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
        alt="Small avatar"
      />
      {" "}
      <img
        className="w-10 h-10 rounded-sm"
        src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
        alt="Medium avatar"
      />
      {" "}
      <img
        className="w-20 h-20 rounded-sm"
        src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
        alt="Large avatar"
      />
      {" "}
      <img
        className="rounded-sm w-36 h-36"
        src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
        alt="Extra large avatar"
      />
    </div>
  )
}
