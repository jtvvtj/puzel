export interface LoaderUncannypotato69DullWolverine48Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function LoaderUncannypotato69DullWolverine48({ text = "Loading...", className }: LoaderUncannypotato69DullWolverine48Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-uncannypotato69-dull-wolverine-48 " + className : "puzel-uiverse-loader-uncannypotato69-dull-wolverine-48"}
      style={{ display: "contents" }}
    >
      <div className="textWrapper"><p className="text">{text}</p><div className="invertbox" /></div>
    </div>
  )
}
