export interface Testimonials2Props {
  /** Texto */
  text?: string
  /** Autor */
  author?: string
  /** Cargo */
  role?: string
  /** Clase CSS */
  className?: string
}

export function Testimonials2({ text = "Founder, Northwind Studio", author = "Marcus Boyle", role = "Priya Natarajan", className }: Testimonials2Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <ul className="mx-auto grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <li className="flex flex-col rounded-lg border border-gray-200 p-6">
          <blockquote className="flex-1 text-sm text-gray-700">
            “Setup took less time than the coffee I made while doing it. The defaults are genuinely good, which is rare.”
          </blockquote>
          <div className="mt-6 flex items-center gap-3">
            <img
              alt=""
              src="https://images.unsplash.com/photo-1633332755192-727a05c4013d?auto=format&fit=crop&q=80&w=200"
              className="size-9 rounded-full object-cover"
            />
            <div>
              <p className="text-sm font-medium text-gray-900">{author}</p>
              <p className="text-xs text-gray-500">{text}</p>
            </div>
          </div>
        </li>
        <li className="flex flex-col rounded-lg border border-gray-200 p-6">
          <blockquote className="flex-1 text-sm text-gray-700">
            “We tried three other tools before this one. It's the only one the whole team still opens without being reminded to.”
          </blockquote>
          <div className="mt-6 flex items-center gap-3">
            <img
              alt=""
              src="https://images.unsplash.com/photo-1601412436009-d964bd02edbc?auto=format&fit=crop&q=80&w=200"
              className="size-9 rounded-full object-cover"
            />
            <div>
              <p className="text-sm font-medium text-gray-900">{role}</p>
              <p className="text-xs text-gray-500">Ops Lead, Orbitly</p>
            </div>
          </div>
        </li>
        <li className="flex flex-col rounded-lg border border-gray-200 p-6">
          <blockquote className="flex-1 text-sm text-gray-700">
            “Migrating five years of data usually breaks something. Nothing broke. That's the whole review.”
          </blockquote>
          <div className="mt-6 flex items-center gap-3">
            <img
              alt=""
              src="https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&q=80&w=200"
              className="size-9 rounded-full object-cover"
            />
            <div>
              <p className="text-sm font-medium text-gray-900">Kwame Asante</p>
              <p className="text-xs text-gray-500">CTO, Fieldnote</p>
            </div>
          </div>
        </li>
      </ul>
    </div>
  )
}
