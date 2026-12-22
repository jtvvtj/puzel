export interface InputAdmin12121AfraidRattlesnake2Props {
  /** Clase CSS */
  className?: string
}

export function InputAdmin12121AfraidRattlesnake2({ className }: InputAdmin12121AfraidRattlesnake2Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-admin12121-afraid-rattlesnake-2 " + className : "puzel-uiverse-input-admin12121-afraid-rattlesnake-2"}
      style={{ display: "contents" }}
    >
      <div className="div">
        <input type="checkbox" />
        {" "}
        <span>
          <svg
            className="svgi"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#909090"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          {" "}
          <svg
            className="svgii"
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#3fc079"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 9.9-1" />
          </svg>
        </span>
        {" "}
        <input type="text" placeholder="'Unlock' me by clicking the lock icon" />
      </div>
    </div>
  )
}
