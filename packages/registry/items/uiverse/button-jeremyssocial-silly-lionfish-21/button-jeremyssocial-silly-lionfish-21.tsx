export interface ButtonJeremyssocialSillyLionfish21Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonJeremyssocialSillyLionfish21({ text = "3D Hover", className }: ButtonJeremyssocialSillyLionfish21Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-jeremyssocial-silly-lionfish-21 " + className : "puzel-uiverse-button-jeremyssocial-silly-lionfish-21"}
      style={{ display: "contents" }}
    >
      <button className="fancy-3d-button">
        <svg
          role="img"
          aria-hidden="true"
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          className="button-icon"
        >
          <path d="M12 .587l3.668 7.431L24 9.587l-6 5.845L19.335 24 12 20.01 4.665 24 6 15.432 0 9.587l8.332-1.569z" />
        </svg>
        {" "}
        <span className="button-text">{text}</span>
      </button>
    </div>
  )
}
