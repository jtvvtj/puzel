export interface DiffTextProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function DiffText({ text = "DAISY", className }: DiffTextProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <figure className="diff aspect-16/9" tabIndex={0}>
        <div className="diff-item-1" role="img" tabIndex={0}>
          <div className="bg-primary text-primary-content grid place-content-center text-9xl font-black">
            {text}
          </div>
        </div>
        <div className="diff-item-2" role="img">
          <div className="bg-base-200 grid place-content-center text-9xl font-black">DAISY</div>
        </div>
        <div className="diff-resizer" />
      </figure>
    </div>
  )
}
