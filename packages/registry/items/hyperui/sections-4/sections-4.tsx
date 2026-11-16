export interface Sections4Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Clase CSS */
  className?: string
}

export function Sections4({ title = "Lorem ipsum dolor sit amet consectetur adipisicing elit.", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Tenetur doloremque saepe architecto maiores repudiandae amet perferendis repellendus, reprehenderit voluptas sequi.", className }: Sections4Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <section>
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="space-y-4 md:space-y-8">
            <div className="max-w-prose">
              <h2 className="text-2xl font-semibold text-gray-900 sm:text-3xl">{title}</h2>
              <p className="mt-4 text-pretty text-gray-700">{description}</p>
            </div>
            <img
              src="https://images.unsplash.com/photo-1731690415686-e68f78e2b5bd?auto=format&fit=crop&q=80&w=1160"
              className="rounded"
              alt=""
            />
          </div>
        </div>
      </section>
    </div>
  )
}
