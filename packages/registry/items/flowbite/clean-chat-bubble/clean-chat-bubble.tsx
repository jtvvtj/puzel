export interface CleanChatBubbleProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CleanChatBubble({ text = "That's awesome. I think our users will really appreciate the improvements.", className }: CleanChatBubbleProps) {
  return (
    <div className={className ? "flex items-start gap-2.5 " + className : "flex items-start gap-2.5"}>
      <img
        className="w-8 h-8 rounded-full"
        src="https://flowbite.com/docs/images/people/profile-picture-3.jpg"
        alt="Jese image"
      />
      <div className="flex flex-col w-full max-w-[320px] leading-1.5">
        <div className="flex items-center space-x-2 rtl:space-x-reverse">
          <span className="text-sm font-semibold text-gray-900 dark:text-white">Bonnie Green</span>
          {" "}
          <span className="text-sm font-normal text-gray-500 dark:text-gray-400">11:46</span>
        </div>
        <p className="text-sm font-normal py-2 text-gray-900 dark:text-white">{text}</p>
        <span className="text-sm font-normal text-gray-500 dark:text-gray-400">Delivered</span>
      </div>
    </div>
  )
}
