export interface BadgesProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function Badges({ text = "Secondary", className }: BadgesProps) {
  return (
    <section className={className ? "bg-white py-20 lg:py-[120px] dark:bg-[#111928] " + className : "bg-white py-20 lg:py-[120px] dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="-mx-2 mb-8 flex flex-wrap items-center">
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#3758F9] px-2.5 py-1 text-xs font-medium text-white">
            Primary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#13C296] px-2.5 py-1 text-xs font-medium text-white">
            {text}
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#111928] px-2.5 py-1 text-xs font-medium text-white dark:bg-[#1F2A37]">
            Dark
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#637381] px-2.5 py-1 text-xs font-medium text-white">
            Gray
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#E5E7EB] px-2.5 py-1 text-xs font-medium text-[#111928]">
            Light
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#F59E0B] px-2.5 py-1 text-xs font-medium text-white">
            Warning
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#E10E0E] px-2.5 py-1 text-xs font-medium text-white">
            Danger
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#1A8245] px-2.5 py-1 text-xs font-medium text-white">
            Success
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#01A9DB] px-2.5 py-1 text-xs font-medium text-white">
            Info
          </span>
        </div>
        <div className="-mx-2 mb-8 flex flex-wrap items-center">
          <span className="m-2 inline-block rounded-sm border border-[#3758F9] px-2.5 py-1 text-xs font-medium text-[#3758F9]">
            Primary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-[#13C296] px-2.5 py-1 text-xs font-medium text-[#13C296]">
            Secondary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-[#111928] px-2.5 py-1 text-xs font-medium text-[#111928] dark:border-[#4B5563] dark:text-[#4B5563]">
            Dark
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-[#637381] px-2.5 py-1 text-xs font-medium text-[#637381]">
            Gray
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-[#efefef] px-2.5 py-1 text-xs font-medium text-[#111928] dark:text-[#efefef]">
            Light
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-[#F59E0B] px-2.5 py-1 text-xs font-medium text-[#F59E0B]">
            Warning
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-[#E10E0E] px-2.5 py-1 text-xs font-medium text-[#E10E0E]">
            Danger
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-[#1A8245] px-2.5 py-1 text-xs font-medium text-[#1A8245]">
            Success
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-[#01A9DB] px-2.5 py-1 text-xs font-medium text-[#01A9DB]">
            Info
          </span>
        </div>
        <div className="-mx-2 mb-8 flex flex-wrap items-center">
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#3758F9] px-2.5 py-1 text-xs font-medium text-white">
            Primary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#13C296] px-2.5 py-1 text-xs font-medium text-white">
            Secondary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#111928] px-2.5 py-1 text-xs font-medium text-white dark:bg-[#1F2A37]">
            Dark
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#637381] px-2.5 py-1 text-xs font-medium text-white">
            Gray
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#E5E7EB] px-2.5 py-1 text-xs font-medium text-[#111928]">
            Light
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#F59E0B] px-2.5 py-1 text-xs font-medium text-white">
            Warning
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#E10E0E] px-2.5 py-1 text-xs font-medium text-white">
            Danger
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border-[#1A8245] bg-[#1A8245] px-2.5 py-1 text-xs font-medium text-white">
            Success
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#01A9DB] px-2.5 py-1 text-xs font-medium text-white">
            Info
          </span>
        </div>
        <div className="-mx-2 mb-8 flex flex-wrap items-center">
          <span className="m-2 inline-block rounded-full border border-[#3758F9] px-2.5 py-1 text-xs font-medium text-[#3758F9]">
            Primary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-[#13C296] px-2.5 py-1 text-xs font-medium text-[#13C296]">
            Secondary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-[#111928] px-2.5 py-1 text-xs font-medium text-[#111928] dark:border-[#4B5563] dark:text-[#4B5563]">
            Dark
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-[#637381] px-2.5 py-1 text-xs font-medium text-[#637381]">
            Gray
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-[#efefef] px-2.5 py-1 text-xs font-medium text-[#111928] dark:text-[#efefef]">
            Light
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-[#F59E0B] px-2.5 py-1 text-xs font-medium text-[#F59E0B]">
            Warning
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-[#E10E0E] px-2.5 py-1 text-xs font-medium text-[#E10E0E]">
            Danger
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-[#1A8245] px-2.5 py-1 text-xs font-medium text-[#1A8245]">
            Success
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-[#01A9DB] px-2.5 py-1 text-xs font-medium text-[#01A9DB]">
            Info
          </span>
        </div>
        <div className="-mx-2 mb-8 flex flex-wrap items-center">
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#3758F9]/10 px-2.5 py-1 text-xs font-medium text-[#3758F9]">
            Primary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#13C296]/10 px-2.5 py-1 text-xs font-medium text-[#13C296]">
            Secondary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#111928]/10 px-2.5 py-1 text-xs font-medium text-[#111928] dark:bg-white/5 dark:text-white">
            Dark
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#637381]/10 px-2.5 py-1 text-xs font-medium text-[#111928] dark:bg-[#F9FAFB]/10 dark:text-[#F3F4F6]">
            Gray
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#E5E7EB]/50 px-2.5 py-1 text-xs font-medium text-[#111928]">
            Light
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#F59E0B]/10 px-2.5 py-1 text-xs font-medium text-[#F59E0B]">
            Warning
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#E10E0E]/10 px-2.5 py-1 text-xs font-medium text-[#E10E0E]">
            Danger
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#1A8245]/10 px-2.5 py-1 text-xs font-medium text-[#1A8245]">
            Success
          </span>
          {" "}
          <span className="m-2 inline-block rounded-sm border border-transparent bg-[#01A9DB]/10 px-2.5 py-1 text-xs font-medium text-[#01A9DB]">
            Info
          </span>
        </div>
        <div className="-mx-2 mb-8 flex flex-wrap items-center">
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#3758F9]/10 px-2.5 py-1 text-xs font-medium text-[#3758F9]">
            Primary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#13C296]/10 px-2.5 py-1 text-xs font-medium text-[#13C296]">
            Secondary
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#111928]/10 px-2.5 py-1 text-xs font-medium text-[#111928] dark:bg-white/5 dark:text-white">
            Dark
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#637381]/10 px-2.5 py-1 text-xs font-medium text-[#111928] dark:bg-[#F9FAFB]/10 dark:text-[#F9FAFB]">
            Gray
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#E5E7EB]/50 px-2.5 py-1 text-xs font-medium text-[#111928]">
            Light
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#F59E0B]/10 px-2.5 py-1 text-xs font-medium text-[#F59E0B]">
            Warning
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#E10E0E]/10 px-2.5 py-1 text-xs font-medium text-[#E10E0E]">
            Danger
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#1A8245]/10 px-2.5 py-1 text-xs font-medium text-[#1A8245]">
            Success
          </span>
          {" "}
          <span className="m-2 inline-block rounded-full border border-transparent bg-[#01A9DB]/10 px-2.5 py-1 text-xs font-medium text-[#01A9DB]">
            Info
          </span>
        </div>
      </div>
    </section>
  )
}
