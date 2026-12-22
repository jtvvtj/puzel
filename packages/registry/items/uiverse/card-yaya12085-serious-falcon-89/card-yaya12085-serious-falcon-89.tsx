export interface CardYaya12085SeriousFalcon89Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function CardYaya12085SeriousFalcon89({ text = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Proin mauris risus, lobortis a neque aliquet, ornare rutrum purus. Integer hendrerit ac est non cursus. Integer quis risus tincidunt nunc mattis ultricies. Proin sed enim tellus.", className }: CardYaya12085SeriousFalcon89Props) {
  return (
    <div
      className={className ? "puzel-uiverse-card-yaya12085-serious-falcon-89 " + className : "puzel-uiverse-card-yaya12085-serious-falcon-89"}
      style={{ display: "contents" }}
    >
      <div className="page"><div className="margin" /><p>{text}</p></div>
    </div>
  )
}
