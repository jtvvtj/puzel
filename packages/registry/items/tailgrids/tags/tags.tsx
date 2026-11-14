export interface TagsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Tags({ text = "Tag", className }: TagsProps) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] " + className : "bg-white py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="flex flex-wrap gap-8">
          <button className="rounded-md bg-[#3758F9]/10 px-3.5 py-1.5 text-base text-[#111928] dark:bg-white/10 dark:text-white">
            {text}
          </button>
          {" "}
          <button className="rounded-md bg-[#3758F9] px-3.5 py-1.5 text-base text-white">Tag</button>
          {" "}
          <button className="rounded-md border border-[#3758F9]/30 bg-[#3758F9]/10 px-3.5 py-1.5 text-base text-[#111928] dark:border-white/20 dark:bg-white/10 dark:text-white">
            Tag
          </button>
          {" "}
          <button className="rounded-md bg-[#E5E7EB] px-3.5 py-1.5 text-base text-[#111928] opacity-40 dark:bg-[#374151] dark:text-white">
            Tag
          </button>
        </div>
      </div>
    </section>
  )
}
