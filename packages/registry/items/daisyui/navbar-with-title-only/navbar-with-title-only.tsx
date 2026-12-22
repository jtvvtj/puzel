export interface NavbarWithTitleOnlyProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NavbarWithTitleOnly({ text = "daisyUI", className }: NavbarWithTitleOnlyProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="navbar bg-base-100 shadow-sm">
        <a className="btn btn-ghost text-xl">{text}</a>
      </div>
    </div>
  )
}
