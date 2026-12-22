export interface ButtonSammykincAverageBat26Props {
  /** Clase CSS */
  className?: string
}

export function ButtonSammykincAverageBat26({ className }: ButtonSammykincAverageBat26Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-sammykinc-average-bat-26 " + className : "puzel-uiverse-button-sammykinc-average-bat-26"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">
          <path d="M140,128a12,12,0,1,1-12-12A12,12,0,0,1,140,128ZM128,72a12,12,0,1,0-12-12A12,12,0,0,0,128,72Zm0,112a12,12,0,1,0,12,12A12,12,0,0,0,128,184Z" />
        </svg>
      </button>
    </div>
  )
}
