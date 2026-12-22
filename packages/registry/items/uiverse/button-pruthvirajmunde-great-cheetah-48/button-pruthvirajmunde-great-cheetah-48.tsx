export interface ButtonPruthvirajmundeGreatCheetah48Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ButtonPruthvirajmundeGreatCheetah48({ text = "Hire Me", className }: ButtonPruthvirajmundeGreatCheetah48Props) {
  return (
    <div
      className={className ? "puzel-uiverse-button-pruthvirajmunde-great-cheetah-48 " + className : "puzel-uiverse-button-pruthvirajmunde-great-cheetah-48"}
      style={{ display: "contents" }}
    >
      <button className="button">{text}</button>
    </div>
  )
}
