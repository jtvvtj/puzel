export interface BlogEProps {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Autor */
  author?: string
  /** Cargo */
  role?: string
  /** Clase CSS */
  className?: string
}

export function BlogE({ title = "CATEGORY", description = "Photo booth fam kinfolk cold-pressed sriracha leggings jianbing microdosing tousled waistcoat.", author = "Alper Kamu", role = "Jul", className }: BlogEProps) {
  return (
    <section className={className ? "text-gray-600 body-font " + className : "text-gray-600 body-font"}>
      <div className="container px-5 py-24 mx-auto">
        <div className="flex flex-wrap -mx-4 -my-8">
          <div className="py-8 px-4 lg:w-1/3">
            <div className="h-full flex items-start">
              <div className="w-12 shrink-0 flex flex-col text-center leading-none">
                <span className="text-gray-500 pb-2 mb-2 border-b-2 border-gray-200">Jul</span>
                {" "}
                <span className="font-medium text-lg text-gray-800 title-font leading-none">18</span>
              </div>
              <div className="grow pl-6">
                <h2 className="tracking-widest text-xs title-font font-medium text-indigo-500 mb-1">
                  {title}
                </h2>
                <h1 className="title-font text-xl font-medium text-gray-900 mb-3">The 400 Blows</h1>
                <p className="leading-relaxed mb-5">{description}</p>
                <a href="" className="inline-flex items-center">
                  <img
                    alt="blog"
                    src="https://dummyimage.com/103x103"
                    className="w-8 h-8 rounded-full shrink-0 object-cover object-center"
                  />
                  {" "}
                  <span className="grow flex flex-col pl-3">
                    <span className="title-font font-medium text-gray-900">{author}</span>
                  </span>
                </a>
              </div>
            </div>
          </div>
          <div className="py-8 px-4 lg:w-1/3">
            <div className="h-full flex items-start">
              <div className="w-12 shrink-0 flex flex-col text-center leading-none">
                <span className="text-gray-500 pb-2 mb-2 border-b-2 border-gray-200">{role}</span>
                {" "}
                <span className="font-medium text-lg text-gray-800 title-font leading-none">18</span>
              </div>
              <div className="grow pl-6">
                <h2 className="tracking-widest text-xs title-font font-medium text-indigo-500 mb-1">
                  CATEGORY
                </h2>
                <h1 className="title-font text-xl font-medium text-gray-900 mb-3">Shooting Stars</h1>
                <p className="leading-relaxed mb-5">
                  Photo booth fam kinfolk cold-pressed sriracha leggings jianbing microdosing tousled waistcoat.
                </p>
                <a href="" className="inline-flex items-center">
                  <img
                    alt="blog"
                    src="https://dummyimage.com/102x102"
                    className="w-8 h-8 rounded-full shrink-0 object-cover object-center"
                  />
                  {" "}
                  <span className="grow flex flex-col pl-3">
                    <span className="title-font font-medium text-gray-900">Holden Caulfield</span>
                  </span>
                </a>
              </div>
            </div>
          </div>
          <div className="py-8 px-4 lg:w-1/3">
            <div className="h-full flex items-start">
              <div className="w-12 shrink-0 flex flex-col text-center leading-none">
                <span className="text-gray-500 pb-2 mb-2 border-b-2 border-gray-200">Jul</span>
                {" "}
                <span className="font-medium text-lg text-gray-800 title-font leading-none">18</span>
              </div>
              <div className="grow pl-6">
                <h2 className="tracking-widest text-xs title-font font-medium text-indigo-500 mb-1">
                  CATEGORY
                </h2>
                <h1 className="title-font text-xl font-medium text-gray-900 mb-3">Neptune</h1>
                <p className="leading-relaxed mb-5">
                  Photo booth fam kinfolk cold-pressed sriracha leggings jianbing microdosing tousled waistcoat.
                </p>
                <a href="" className="inline-flex items-center">
                  <img
                    alt="blog"
                    src="https://dummyimage.com/101x101"
                    className="w-8 h-8 rounded-full shrink-0 object-cover object-center"
                  />
                  {" "}
                  <span className="grow flex flex-col pl-3">
                    <span className="title-font font-medium text-gray-900">Henry Letham</span>
                  </span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
