export interface LinkBasico2Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LinkBasico2({ text = "normal link", className }: LinkBasico2Props) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <p>
        Tailwind CSS resets the style of links by default.
        <br />
        Add "link" class to make it look like a{" "}
        <a className="link">{text}</a>
        {" "}again.
      </p>
    </div>
  )
}
