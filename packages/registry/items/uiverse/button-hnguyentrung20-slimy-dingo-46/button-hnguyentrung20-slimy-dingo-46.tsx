export interface ButtonHnguyentrung20SlimyDingo46Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonHnguyentrung20SlimyDingo46({ text = "No aliens found", className }: ButtonHnguyentrung20SlimyDingo46Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-hnguyentrung20-slimy-dingo-46 " + className : "puzel-uiverse-button-hnguyentrung20-slimy-dingo-46"}
      style={{ display: "contents" }}
    >
      <button>
        <div className="progress"><div className="progress-bar" /></div>
        <p className="before-scan">Find aliens</p>
        <p className="scaning">Scanning</p>
        <p className="complete">{text}</p>
      </button>
    </div>
  )
}
