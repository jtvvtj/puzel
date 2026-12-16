export interface Article2Props {
  /** Título */
  title?: string
  /** Texto del botón */
  buttonText?: string
  /** Avatar (URL) */
  avatar?: string
  /** Tiempo de lectura */
  readTime?: string
  /** Clase CSS */
  className?: string
}

export function Article2({ title = "Suspendisse ut magna et ipsum sodales accumsan.", buttonText = "#MambaUI", avatar = "https://picsum.photos/seed/mamba2/75/75", readTime = "4 min read • 1,570 views", className }: Article2Props) {
  return (
    <div className={className ? "max-w-2xl px-6 py-16 mx-auto space-y-12 " + className : "max-w-2xl px-6 py-16 mx-auto space-y-12"}>
      <article className="space-y-8 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50">
        <div className="space-y-6">
          <h1 className="text-4xl font-bold md:tracking-tight md:text-5xl">{title}</h1>
          <div className="flex flex-col items-start justify-between w-full md:flex-row md:items-center text-gray-600 dark:text-gray-400">
            <div className="flex items-center md:space-x-2">
              <img
                className="w-4 h-4 border rounded-full bg-gray-500 border-gray-300 dark:border-gray-700"
                src={avatar}
                alt=""
              />
              <p className="text-sm">Leroy Jenkins • July 19th, 2021</p>
            </div>
            <p className="shrink-0 mt-3 text-sm md:mt-0">{readTime}</p>
          </div>
        </div>
        <div className="text-gray-800 dark:text-gray-100">
          <p>Insert the actual text content here...</p>
        </div>
      </article>
      <div className="">
        <div className="flex flex-wrap py-6 gap-2 border-t border-dashed border-gray-600 dark:border-gray-400">
          <a
            className="px-3 py-1 rounded-xs hover:underline bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
            rel="noopener noreferrer"
            href="#"
          >
            {buttonText}
          </a>
          {" "}
          <a
            className="px-3 py-1 rounded-xs hover:underline bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
            rel="noopener noreferrer"
            href="#"
          >
            #TailwindCSS
          </a>
          {" "}
          <a
            className="px-3 py-1 rounded-xs hover:underline bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"
            rel="noopener noreferrer"
            href="#"
          >
            #Angular
          </a>
        </div>
        <div className="space-y-2">
          <h4 className="text-lg font-semibold">Related posts</h4>
          <ul className="ml-4 space-y-1 list-disc">
            <li>
              <a className="hover:underline" rel="noopener noreferrer" href="#">Nunc id magna mollis</a>
            </li>
            <li>
              <a className="hover:underline" rel="noopener noreferrer" href="#">
                Duis molestie, neque eget pretium lobortis
              </a>
            </li>
            <li>
              <a className="hover:underline" rel="noopener noreferrer" href="#">
                Mauris nec urna volutpat, aliquam lectus sit amet
              </a>
            </li>
          </ul>
        </div>
      </div>
    </div>
  )
}
