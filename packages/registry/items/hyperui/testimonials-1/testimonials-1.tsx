export interface Testimonials1Props {
  /** Texto */
  text?: string
  /** Avatar (URL) */
  avatar?: string
  /** Autor */
  author?: string
  /** Cargo */
  role?: string
  /** Clase CSS */
  className?: string
}

export function Testimonials1({ text = "We moved our entire onboarding flow over in an afternoon. Support tickets about “how do I find X” dropped by half in the first week.", avatar = "https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?auto=format&fit=crop&q=80&w=200", author = "Dana Whitfield", role = "Head of Support, Loopline", className }: Testimonials1Props) {
  return (
    <div className={className ? "w-full " + className : "w-full"}>
      <figure className="mx-auto max-w-2xl text-center">
        <svg
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="mx-auto size-8 text-indigo-600"
        >
          <path d="M7.17 6.17A5.5 5.5 0 0 0 3 11.5V18a1 1 0 0 0 1 1h6.5a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1H6.06a3.5 3.5 0 0 1 2.35-2.79 1 1 0 1 0-.62-1.9Zm10 0A5.5 5.5 0 0 0 13 11.5V18a1 1 0 0 0 1 1h6.5a1 1 0 0 0 1-1v-6a1 1 0 0 0-1-1h-4.44a3.5 3.5 0 0 1 2.35-2.79 1 1 0 1 0-.62-1.9Z" />
        </svg>
        <blockquote className="mt-4">
          <p className="text-xl font-medium text-pretty text-gray-900 sm:text-2xl">{text}</p>
        </blockquote>
        <figcaption className="mt-6 flex items-center justify-center gap-3">
          <img
            alt=""
            src={avatar}
            className="size-10 rounded-full object-cover"
          />
          <div className="text-left ltr:text-left rtl:text-right">
            <p className="text-sm font-medium text-gray-900">{author}</p>
            <p className="text-sm text-gray-500">{role}</p>
          </div>
        </figcaption>
      </figure>
    </div>
  )
}
