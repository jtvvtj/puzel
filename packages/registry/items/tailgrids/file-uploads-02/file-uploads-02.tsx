export interface FileUploads02Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FileUploads02({ text = "Default file input", className }: FileUploads02Props) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] " + className : "bg-white py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="w-full max-w-[400px]">
          <label
            htmlFor=""
            className="mb-2.5 block text-base font-medium text-[#111928] dark:text-white"
          >
            {text}
          </label>
          {" "}
          <input
            type="file"
            className="w-full cursor-pointer rounded-lg border border-[#DFE4EA] text-[#9CA3AF] outline-hidden duration-200 file:mr-5 file:border-collapse file:cursor-pointer file:border-0 file:bg-[#1F2A37] file:px-4 file:py-3 file:text-white file:hover:bg-[#111928]/90 dark:border-[#374151] dark:file:bg-white/5 dark:file:hover:bg-white/10"
          />
        </div>
      </div>
    </section>
  )
}
