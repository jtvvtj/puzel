export interface LoaderStealthwormChattyZebra11Props {
  /** Clase CSS */
  className?: string
}

export function LoaderStealthwormChattyZebra11({ className }: LoaderStealthwormChattyZebra11Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-stealthworm-chatty-zebra-11 " + className : "puzel-uiverse-loader-stealthworm-chatty-zebra-11"}
      style={{ display: "contents" }}
    >
      <div className="loader">
        <div className="container">
          <div className="carousel">
            <div className="love" />
            <div className="love" />
            <div className="love" />
            <div className="love" />
            <div className="love" />
            <div className="love" />
            <div className="love" />
          </div>
        </div>
        <div className="container">
          <div className="carousel">
            <div className="death" />
            <div className="death" />
            <div className="death" />
            <div className="death" />
            <div className="death" />
            <div className="death" />
            <div className="death" />
          </div>
        </div>
        <div className="container">
          <div className="carousel">
            <div className="robots" />
            <div className="robots" />
            <div className="robots" />
            <div className="robots" />
            <div className="robots" />
            <div className="robots" />
            <div className="robots" />
          </div>
        </div>
      </div>
    </div>
  )
}
