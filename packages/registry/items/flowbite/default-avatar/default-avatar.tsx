export interface DefaultAvatarProps {
  /** Clase CSS */
  className?: string
}

export function DefaultAvatar({ className }: DefaultAvatarProps) {
  return (
    <div className={className ? "flex justify-center gap-4 " + className : "flex justify-center gap-4"}>
      <img
        className="w-10 h-10 rounded-full"
        src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
        alt="Rounded avatar"
      />
      {" "}
      <img
        className="w-10 h-10 rounded-sm"
        src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
        alt="Default avatar"
      />
    </div>
  )
}
