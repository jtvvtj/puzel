export interface LoaderSelfmadesystemJollyPig52Props {
  /** Clase CSS */
  className?: string
}

export function LoaderSelfmadesystemJollyPig52({ className }: LoaderSelfmadesystemJollyPig52Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-selfmadesystem-jolly-pig-52 " + className : "puzel-uiverse-loader-selfmadesystem-jolly-pig-52"}
      style={{ display: "contents" }}
    >
      <svg className="loader" viewBox="0 0 384 384" xmlns="http://www.w3.org/2000/svg">
        <circle
          className="active"
          pathLength="360"
          fill="transparent"
          strokeWidth="32"
          cx="192"
          cy="192"
          r="176"
        />
        <circle
          className="track"
          pathLength="360"
          fill="transparent"
          strokeWidth="32"
          cx="192"
          cy="192"
          r="176"
        />
      </svg>
    </div>
  )
}
