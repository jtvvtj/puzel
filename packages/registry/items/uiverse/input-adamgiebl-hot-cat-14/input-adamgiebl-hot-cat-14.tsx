export interface InputAdamgieblHotCat14Props {
  /** Clase CSS */
  className?: string
}

export function InputAdamgieblHotCat14({ className }: InputAdamgieblHotCat14Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-adamgiebl-hot-cat-14 " + className : "puzel-uiverse-input-adamgiebl-hot-cat-14"}
      style={{ display: "contents" }}
    >
      <div className="form-control">
        <input
          className="input input-alt"
          placeholder="Type something intelligent"
          required
          type="text"
        />
        {" "}
        <span className="input-border input-border-alt" />
      </div>
    </div>
  )
}
