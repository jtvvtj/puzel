export interface LoaderFarenyBadSnail59Props {
  /** Clase CSS */
  className?: string
}

export function LoaderFarenyBadSnail59({ className }: LoaderFarenyBadSnail59Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-fareny-bad-snail-59 " + className : "puzel-uiverse-loader-fareny-bad-snail-59"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <figure className="iconLoaderProgress">
          <svg className="iconLoaderProgressFirst" width="240" height="240">
            <circle cx="120" cy="120" r="100" />
          </svg>
          {" "}
          <svg className="iconLoaderProgressSecond" width="240" height="240">
            <circle cx="120" cy="120" r="100" />
          </svg>
        </figure>
      </div>
    </div>
  )
}
