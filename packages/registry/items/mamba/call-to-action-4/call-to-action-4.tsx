export interface CallToAction4Props {
  /** Título */
  title?: string
  /** Descripción */
  description?: string
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function CallToAction4({ title = "Something totally different", description = "Eum omnis itaque harum at quae sequi unde similique alias asperiores totam. Ex cumque maxime harum doloremque, tempore nam fugiat aspernatur rerum ipsa unde est modi commodi molestias maiores eveniet eius esse asperiores neque dicta ea quisquam? Excepturi sapiente officiis explicabo ab?", buttonText = "Learn more", className }: CallToAction4Props) {
  return (
    <section className={className ? "py-6 bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900 " + className : "py-6 bg-violet-600 dark:bg-violet-400 text-gray-50 dark:text-gray-900"}>
      <div className="container mx-auto flex flex-col items-center justify-center p-4 space-y-8 md:p-10 md:px-24 xl:px-48">
        <h1 className="text-5xl font-bold leading-none text-center">{title}</h1>
        <p className="pt-2 pb-8 text-xl font-medium text-center">{description}</p>
        <button className="px-8 py-3 text-lg font-semibold rounded-sm bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-50">
          {buttonText}
        </button>
      </div>
    </section>
  )
}
