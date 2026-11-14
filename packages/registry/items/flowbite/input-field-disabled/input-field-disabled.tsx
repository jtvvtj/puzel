export interface InputFieldDisabledProps {
  /** Clase CSS */
  className?: string
}

export function InputFieldDisabled({ className }: InputFieldDisabledProps) {
  return (
    <div className={className ? "contents " + className : "contents"}>
      <input
        type="text"
        id="disabled-input"
        aria-label="disabled input"
        className="mb-6 bg-gray-100 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 cursor-not-allowed dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-gray-400 dark:focus:ring-blue-500 dark:focus:border-blue-500"
        defaultValue="Disabled input"
        disabled
      />
      {" "}
      <input
        type="text"
        id="disabled-input-2"
        aria-label="disabled input 2"
        className="bg-gray-100 border border-gray-300 text-gray-900 text-sm rounded-lg focus:ring-blue-500 focus:border-blue-500 block w-full p-2.5 cursor-not-allowed dark:bg-gray-700 dark:border-gray-600 dark:placeholder-gray-400 dark:text-gray-400 dark:focus:ring-blue-500 dark:focus:border-blue-500"
        defaultValue="Disabled readonly input"
        disabled
        readOnly
      />
    </div>
  )
}
