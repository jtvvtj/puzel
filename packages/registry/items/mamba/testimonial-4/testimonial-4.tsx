export interface Testimonial4Props {
  /** Texto */
  text?: string
  /** Imagen (URL) */
  image?: string
  /** Clase CSS */
  className?: string
}

export function Testimonial4({ text = "CEO of Company Co.", image = "https://picsum.photos/seed/mamba104/100/100", className }: Testimonial4Props) {
  return (
    <section className={className ? "p-6 " + className : "p-6"}>
      <div className="container max-w-xl mx-auto">
        <div className="flex flex-col items-center w-full p-6 space-y-8 rounded-md lg:h-full lg:p-8 bg-gray-50 dark:bg-gray-900 text-gray-800 dark:text-gray-100">
          <img
            src={image}
            alt=""
            className="w-20 h-20 rounded-full bg-gray-500"
          />
          <blockquote className="max-w-lg text-lg italic font-medium text-center">
            "Et, dignissimos obcaecati. Recusandae praesentium doloribus vitae? Rem unde atque mollitia!"
          </blockquote>
          <div className="text-center text-gray-600 dark:text-gray-400">
            <p>Leroy Jenkins</p>
            <p>{text}</p>
          </div>
          <div className="flex space-x-2">
            <button
              type="button"
              className="w-2 h-2 rounded-full bg-gray-900 dark:bg-gray-50"
              aria-label="Page 1"
            />
            {" "}
            <button
              type="button"
              className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-600"
              aria-label="Page 2"
            />
            {" "}
            <button
              type="button"
              className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-600"
              aria-label="Page 3"
            />
            {" "}
            <button
              type="button"
              className="w-2 h-2 rounded-full bg-gray-400 dark:bg-gray-600"
              aria-label="Page 4"
            />
          </div>
        </div>
      </div>
    </section>
  )
}
