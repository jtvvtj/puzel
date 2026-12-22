export interface FormCksunandhPurpleZebra43Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormCksunandhPurpleZebra43({ text = "Drag & Drop your files here or click to upload", className }: FormCksunandhPurpleZebra43Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-cksunandh-purple-zebra-43 " + className : "puzel-uiverse-form-cksunandh-purple-zebra-43"}
      style={{ display: "contents" }}
    >
      <div className="file-upload-container">
        <div className="file-upload">
          <input multiple className="file-input" id="fileInput" type="file" />
          {" "}
          <label className="file-label" htmlFor="fileInput">
            <i className="upload-icon">📁</i>
            <p>{text}</p>
          </label>
        </div>
      </div>
    </div>
  )
}
