export interface JoinWithExtraElementsInTheGroupProps {
  /** Texto del botón */
  buttonText?: string
  /** Clase CSS */
  className?: string
}

export function JoinWithExtraElementsInTheGroup({ buttonText = "Search", className }: JoinWithExtraElementsInTheGroupProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <div className="join">
        <div><div><input className="input join-item" placeholder="Search" /></div></div>
        <select className="select join-item" defaultValue="Filter">
          <option disabled>Filter</option>
          <option>Sci-fi</option>
          <option>Drama</option>
          <option>Action</option>
        </select>
        <div className="indicator">
          <span className="indicator-item badge badge-secondary">new</span>
          {" "}
          <button className="btn join-item">{buttonText}</button>
        </div>
      </div>
    </div>
  )
}
