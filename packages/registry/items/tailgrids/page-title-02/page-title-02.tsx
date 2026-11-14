export interface PageTitle02Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function PageTitle02({ text = "States Statistics", className }: PageTitle02Props) {
  return (
    <section className={className ? "bg-white py-[70px] dark:bg-[#111928] " + className : "bg-white py-[70px] dark:bg-[#111928]"}>
      <div className="mx-auto px-4 sm:container">
        <div className="border-l-[5px] border-[#3758F9] pl-5">
          <h2 className="mb-2 text-2xl font-semibold text-[#111928] dark:text-white">{text}</h2>
          <p className="text-sm font-medium text-[#637381] dark:text-[#9CA3AF]">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Cras ultrices lectus sem.
          </p>
        </div>
      </div>
    </section>
  )
}
