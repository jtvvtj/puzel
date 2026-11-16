export interface FileUploads01Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FileUploads01({ text = "Upload a File:", className }: FileUploads01Props) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] " + className : "bg-white py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="w-full max-w-[400px]">
          <label className="mb-2.5 block text-base font-medium text-[#111928] dark:text-white">
            {text}
          </label>
          <div className="relative">
            <input
              type="file"
              className="w-full rounded-lg border border-[#DFE4EA] p-3 text-[#637381] outline-hidden duration-200 file:mr-4 file:rounded-sm file:border-[.5px] file:border-[#DFE4EA] file:bg-[#E5E7EB] file:px-3 file:py-1 file:text-base file:text-[#111928] focus:border-[#3758F9] active:border-[#3758F9] dark:border-[#374151] dark:text-[#9CA3AF] dark:file:border-[#374151] dark:file:bg-[#374151] dark:file:text-white"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
