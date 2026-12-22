export interface ListThirdColumnGrowsProps {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function ListThirdColumnGrows({ text = "Most played songs this week", className }: ListThirdColumnGrowsProps) {
  return (
    <div
      className={className ? "puzel-daisyui " + className : "puzel-daisyui"}
      style={{ display: "contents" }}
    >
      <ul className="list bg-base-100 rounded-box shadow-md">
        <li className="p-4 pb-2 text-xs opacity-60 tracking-wide">{text}</li>
        <li className="list-row">
          <div className="text-4xl font-thin opacity-30 tabular-nums">01</div>
          <div>
            <img
              className="size-10 rounded-box"
              alt="Tailwind CSS list item"
              src="https://img.daisyui.com/images/profile/demo/1@94.webp"
            />
          </div>
          <div className="list-col-grow">
            <div>Dio Lupa</div>
            <div className="text-xs uppercase font-semibold opacity-60">Remaining Reason</div>
          </div>
          <button className="btn btn-square btn-ghost">
            <svg
              aria-label="Play"
              className="size-[1.2em]"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
            >
              <g
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="2"
                fill="none"
                stroke="currentColor"
              >
                <path d="M6 3L20 12 6 21 6 3z" />
              </g>
            </svg>
          </button>
        </li>
        <li className="list-row">
          <div className="text-4xl font-thin opacity-30 tabular-nums">02</div>
          <div>
            <img
              className="size-10 rounded-box"
              alt="Tailwind CSS list item"
              src="https://img.daisyui.com/images/profile/demo/4@94.webp"
            />
          </div>
          <div className="list-col-grow">
            <div>Ellie Beilish</div>
            <div className="text-xs uppercase font-semibold opacity-60">Bears of a fever</div>
          </div>
          <button className="btn btn-square btn-ghost">
            <svg
              aria-label="Play"
              className="size-[1.2em]"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
            >
              <g
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="2"
                fill="none"
                stroke="currentColor"
              >
                <path d="M6 3L20 12 6 21 6 3z" />
              </g>
            </svg>
          </button>
        </li>
        <li className="list-row">
          <div className="text-4xl font-thin opacity-30 tabular-nums">03</div>
          <div>
            <img
              className="size-10 rounded-box"
              alt="Tailwind CSS list item"
              src="https://img.daisyui.com/images/profile/demo/3@94.webp"
            />
          </div>
          <div className="list-col-grow">
            <div>Sabrino Gardener</div>
            <div className="text-xs uppercase font-semibold opacity-60">Cappuccino</div>
          </div>
          <button className="btn btn-square btn-ghost">
            <svg
              aria-label="Play"
              className="size-[1.2em]"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
            >
              <g
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="2"
                fill="none"
                stroke="currentColor"
              >
                <path d="M6 3L20 12 6 21 6 3z" />
              </g>
            </svg>
          </button>
        </li>
      </ul>
    </div>
  )
}
