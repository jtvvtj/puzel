export interface Skeletons01Props {
  /** Clase CSS */
  className?: string
}

export function Skeletons01({ className }: Skeletons01Props) {
  return (
    <section className={className ? "bg-white py-20 dark:bg-[#111928] " + className : "bg-white py-20 dark:bg-[#111928]"}>
      <div className="container mx-auto px-4">
        <div className="mx-auto w-full max-w-[570px] space-y-4">
          <div className="h-3 w-full rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
          <div className="h-3 w-4/6 rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
          <div className="h-3 w-5/6 rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
          <div className="h-3 w-full rounded-full bg-linear-to-r from-[#F9FAFB] to-[#DEE2E6] dark:from-[#4B5563] dark:to-[#6B7280]" />
        </div>
      </div>
    </section>
  )
}
