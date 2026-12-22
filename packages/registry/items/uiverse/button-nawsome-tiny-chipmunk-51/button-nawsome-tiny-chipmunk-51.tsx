export interface ButtonNawsomeTinyChipmunk51Props {
  /** Clase CSS */
  className?: string
}

export function ButtonNawsomeTinyChipmunk51({ className }: ButtonNawsomeTinyChipmunk51Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-nawsome-tiny-chipmunk-51 " + className : "puzel-uiverse-button-nawsome-tiny-chipmunk-51"}
      style={{ display: "contents" }}
    >
      <div className="buttons">
        <button className="btn">
          <span />
          <p data-start="good luck!" data-text="start!" data-title="new game" />
        </button>
      </div>
    </div>
  )
}
