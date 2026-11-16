import { FlowbiteScope } from "@reg/flowbite/flowbite-scope/flowbite-scope"

export interface ParagraphPopoverProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ParagraphPopover({ text = "Read more", className }: ParagraphPopoverProps) {
  return (
    <FlowbiteScope className={className ? "pt-60 " + className : "pt-60"}>
      <p className="text-gray-500 dark:text-gray-400">
        Due to its central geographic location in Southern Europe,{" "}
        <a
          href="#"
          className="font-medium text-blue-600 underline dark:text-blue-500 hover:no-underline"
          data-popover-target="popover-image"
        >
          Italy
        </a>
        {" "}has historically been home to myriad peoples and cultures. In addition to the various ancient peoples dispersed throughout what is now modern-day Italy, the most predominant being the Indo-European Italic peoples who gave the peninsula its name, beginning from the classical era, Phoenicians and Carthaginians founded colonies mostly in insular Italy
      </p>
      <div
        id="popover-image"
        role="tooltip"
        className="absolute z-10 invisible inline-block text-sm text-gray-500 transition-opacity duration-300 bg-white border border-gray-200 rounded-lg shadow-xs opacity-0 w-96 dark:text-gray-400 dark:bg-gray-800 dark:border-gray-600"
      >
        <div className="grid grid-cols-5">
          <div className="col-span-3 p-3">
            <div className="space-y-2">
              <h3 className="font-semibold text-gray-900 dark:text-white">About Italy</h3>
              <p>
                Italy is located in the middle of the Mediterranean Sea, in Southern Europe it is also considered part of Western Europe. A unitary parliamentary republic with Rome as its capital and largest city.
              </p>
              <a
                href="#"
                className="flex items-center font-medium text-blue-600 dark:text-blue-500 dark:hover:text-blue-600 hover:text-blue-700 hover:underline"
              >
                {text}
                {" "}
                <svg
                  className="w-2 h-2 ms-1.5 rtl:rotate-180"
                  aria-hidden="true"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 6 10"
                >
                  <path
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="m1 9 4-4-4-4"
                  />
                </svg>
              </a>
            </div>
          </div>
          <img
            src="https://flowbite.com/docs/images/popovers/italy.png"
            className="h-full col-span-2"
            alt="Italy map"
          />
        </div>
        <div data-popper-arrow="" />
      </div>
    </FlowbiteScope>
  )
}
