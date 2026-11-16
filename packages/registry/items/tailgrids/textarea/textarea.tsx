export interface TextareaProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Textarea({ text = "Message", className }: TextareaProps) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] " + className : "bg-white py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="w-full max-w-[500px] space-y-10">
          <div>
            <label
              htmlFor="default-textarea"
              className="mb-2.5 block text-base font-medium text-[#111928] dark:text-white"
            >
              {text}
            </label>
            {" "}
            <textarea
              rows={5}
              name="default-textarea"
              placeholder="Placeholder"
              className="w-full rounded-lg border border-[#DFE4EA] bg-transparent p-5 text-[#111928] placeholder-[#9CA3AF] outline-hidden focus:border-[#3758F9] dark:border-[#374151] dark:text-white dark:placeholder-[#6B7280]"
            />
          </div>
          <div>
            <label
              htmlFor="default-textarea"
              className="mb-2.5 block text-base font-medium text-[#111928] dark:text-white"
            >
              Message
            </label>
            {" "}
            <textarea
              rows={5}
              name="default-textarea"
              placeholder="Placeholder"
              className="w-full rounded-lg border border-[#DFE4EA] bg-transparent p-5 text-[#111928] placeholder-[#9CA3AF] outline-hidden focus:border-[#3758F9] dark:border-[#374151] dark:text-white dark:placeholder-[#6B7280]"
            />
            <p className="pt-2.5 text-sm text-[#6B7280]">Helper Text</p>
          </div>
          <div>
            <label
              htmlFor="default-textarea"
              className="mb-2.5 block text-base font-medium text-[#111928] dark:text-white"
            >
              Message
            </label>
            {" "}
            <textarea
              rows={5}
              name="default-textarea"
              placeholder="Placeholder"
              className="w-full rounded-lg border border-[#DFE4EA] bg-transparent p-5 text-[#111928] placeholder-[#9CA3AF] outline-hidden focus:border-[#3758F9] dark:border-[#374151] dark:text-white dark:placeholder-[#6B7280]"
            />
            <div className="flex items-center justify-between pt-2.5">
              <p className="text-sm text-[#6B7280]">Helper Text</p>
              <p className="text-sm text-[#6B7280]">0/50</p>
            </div>
          </div>
          <div>
            <label
              htmlFor="default-textarea"
              className="mb-2.5 block text-base font-medium text-[#6B7280]"
            >
              Message
            </label>
            {" "}
            <textarea
              rows={5}
              name="default-textarea"
              placeholder="Placeholder"
              disabled
              className="w-full rounded-lg border border-[#F3F4F6] bg-[#F3F4F6] p-5 text-[#9CA3AF] placeholder-[#9CA3AF] outline-hidden dark:border-[#374151] dark:bg-[#374151] dark:placeholder-[#6B7280]"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
