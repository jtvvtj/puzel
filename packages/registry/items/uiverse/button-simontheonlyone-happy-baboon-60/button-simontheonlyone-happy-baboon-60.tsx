export interface ButtonSimontheonlyoneHappyBaboon60Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonSimontheonlyoneHappyBaboon60({ text = "File Explorer", className }: ButtonSimontheonlyoneHappyBaboon60Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-simontheonlyone-happy-baboon-60 " + className : "puzel-uiverse-button-simontheonlyone-happy-baboon-60"}
      style={{ display: "contents" }}
    >
      <button className="button">
        <div className="container">
          <div className="folder folder_one" />
          <div className="folder folder_two" />
          <div className="folder folder_three" />
          <div className="folder folder_four" />
        </div>
        <div className="active_line" />
        <span className="text">{text}</span>
      </button>
    </div>
  )
}
