export interface Cards6Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Avatar (URL) */
  avatar?: string
  /** Clase CSS */
  className?: string
}

export function Cards6({ title = "Claire Mac", description = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Maxime consequuntur deleniti, unde ab ut in!", avatar = "https://images.unsplash.com/photo-1614644147724-2d4785d69962?auto=format&fit=crop&q=80&w=1160", className }: Cards6Props) {
  return (
    <div className={className ? "mx-auto max-w-md w-full " + className : "mx-auto max-w-md w-full"}>
      <article className="rounded-xl border border-gray-700 bg-gray-800 p-4">
        <div className="flex items-center gap-4">
          <img
            alt=""
            src={avatar}
            className="size-16 rounded-full object-cover"
          />
          <div>
            <h3 className="text-lg font-medium text-white">{title}</h3>
            <div className="flow-root">
              <ul className="-m-1 flex flex-wrap">
                <li className="p-1 leading-none">
                  <a href="#" className="text-xs font-medium text-gray-300">Twitter</a>
                </li>
                <li className="p-1 leading-none">
                  <a href="#" className="text-xs font-medium text-gray-300">GitHub</a>
                </li>
                <li className="p-1 leading-none">
                  <a href="#" className="text-xs font-medium text-gray-300">Website</a>
                </li>
              </ul>
            </div>
          </div>
        </div>
        <ul className="mt-4 space-y-2">
          <li>
            <a
              href="#"
              className="block h-full rounded-lg border border-gray-700 p-4 hover:border-pink-600"
            >
              <strong className="font-medium text-white">Project A</strong>
              <p className="mt-1 text-xs font-medium text-gray-300">{description}</p>
            </a>
          </li>
          <li>
            <a
              href="#"
              className="block h-full rounded-lg border border-gray-700 p-4 hover:border-pink-600"
            >
              <strong className="font-medium text-white">Project B</strong>
              <p className="mt-1 text-xs font-medium text-gray-300">
                Lorem ipsum dolor sit amet consectetur adipisicing elit. Sapiente cumque saepe sit.
              </p>
            </a>
          </li>
        </ul>
      </article>
    </div>
  )
}
