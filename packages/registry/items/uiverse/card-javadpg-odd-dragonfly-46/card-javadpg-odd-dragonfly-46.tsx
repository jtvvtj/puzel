export interface CardJavadpgOddDragonfly46Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardJavadpgOddDragonfly46({ text = "Lorem ipsum dolor sit amet consectetur adipisicing elit. Neque hic soluta amet, ipsum quia numquam excepturi veritatis deleniti similique ipsam obcaecati nulla dolor, sapiente earum blanditiis pariatur minima iure repudiandae.", className }: CardJavadpgOddDragonfly46Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-javadpg-odd-dragonfly-46 " + className : "puzel-uiverse-card-javadpg-odd-dragonfly-46"}
      style={{ display: "contents" }}
    >
      <div className="card">
        <p className="card-p">Hover Me</p>
        <div className="card-countent"><p>{text}</p></div>
      </div>
    </div>
  )
}
