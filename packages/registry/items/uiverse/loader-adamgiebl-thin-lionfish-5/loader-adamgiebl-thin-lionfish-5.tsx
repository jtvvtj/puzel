export interface LoaderAdamgieblThinLionfish5Props {
  /** Clase CSS */
  className?: string
}

export function LoaderAdamgieblThinLionfish5({ className }: LoaderAdamgieblThinLionfish5Props) {
  return (
    <div
      className={className ? "puzel-uiverse-loader-adamgiebl-thin-lionfish-5 " + className : "puzel-uiverse-loader-adamgiebl-thin-lionfish-5"}
      style={{ display: "contents" }}
    >
      <section className="dots-container">
        <div className="dot" />
        <div className="dot" />
        <div className="dot" />
        <div className="dot" />
        <div className="dot" />
      </section>
    </div>
  )
}
