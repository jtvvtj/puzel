import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"

export interface AvatarTooltipProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function AvatarTooltip({ text = "Roberta Casas", className }: AvatarTooltipProps) {
  return (
    <FlowbiteScope
      className={className ? "flex items-center justify-center pt-8 gap-4 " + className : "flex items-center justify-center pt-8 gap-4"}
    >
      <div>
        <div
          id="tooltip-jese"
          role="tooltip"
          className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white transition-opacity duration-300 bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
        >
          Jese Leos
          <div className="tooltip-arrow" data-popper-arrow="" />
        </div>
        <img
          data-tooltip-target="tooltip-jese"
          className="w-10 h-10 rounded-sm"
          src="https://flowbite.com/docs/images/people/profile-picture-5.jpg"
          alt="Medium avatar"
        />
      </div>
      <div>
        <div
          id="tooltip-roberta"
          role="tooltip"
          className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white transition-opacity duration-300 bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
        >
          {text}
          <div className="tooltip-arrow" data-popper-arrow="" />
        </div>
        <img
          data-tooltip-target="tooltip-roberta"
          className="w-10 h-10 rounded-sm"
          src="https://flowbite.com/docs/images/people/profile-picture-4.jpg"
          alt="Medium avatar"
        />
      </div>
      <div>
        <div
          id="tooltip-bonnie"
          role="tooltip"
          className="absolute z-10 invisible inline-block px-3 py-2 text-sm font-medium text-white transition-opacity duration-300 bg-gray-900 rounded-lg shadow-xs opacity-0 tooltip dark:bg-gray-700"
        >
          Bonnie Green
          <div className="tooltip-arrow" data-popper-arrow="" />
        </div>
        <img
          data-tooltip-target="tooltip-bonnie"
          className="w-10 h-10 rounded-sm"
          src="https://flowbite.com/docs/images/people/profile-picture-3.jpg"
          alt="Medium avatar"
        />
      </div>
    </FlowbiteScope>
  )
}
