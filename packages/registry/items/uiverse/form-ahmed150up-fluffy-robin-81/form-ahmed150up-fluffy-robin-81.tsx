export interface FormAhmed150upFluffyRobin81Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function FormAhmed150upFluffyRobin81({ text = "Artist", className }: FormAhmed150upFluffyRobin81Props) {
  return (
    <div
      className={className ? "puzel-uiverse-form-ahmed150up-fluffy-robin-81 " + className : "puzel-uiverse-form-ahmed150up-fluffy-robin-81"}
      style={{ display: "contents" }}
    >
      <div className="audio-player">
        <div className="player-controls">
          <div className="song-info">
            <div className="song-title">Song Title</div>
            <p className="artist">{text}</p>
          </div>
          <div className="progress-bar"><div className="progress" /></div>
          <div className="buttons">
            <button className="skip-btn">
              <svg
                viewBox="0 0 16 16"
                className="bi bi-skip-backward-fill"
                fill="currentColor"
                height="16"
                width="16"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="M.5 3.5A.5.5 0 0 0 0 4v8a.5.5 0 0 0 1 0V8.753l6.267 3.636c.54.313 1.233-.066 1.233-.697v-2.94l6.267 3.636c.54.314 1.233-.065 1.233-.696V4.308c0-.63-.693-1.01-1.233-.696L8.5 7.248v-2.94c0-.63-.692-1.01-1.233-.696L1 7.248V4a.5.5 0 0 0-.5-.5z" />
              </svg>
            </button>
            {" "}
            <button className="play-btn">
              <svg
                viewBox="0 0 16 16"
                className="bi bi-play-fill"
                fill="currentColor"
                height="16"
                width="16"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path d="m11.596 8.697-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393z" />
              </svg>
            </button>
            {" "}
            <button className="pause-btn">
              <svg
                viewBox="0 0 16 16"
                className="bi bi-pause-fill"
                fill="currentColor"
                height="16"
                width="16"
                xmlns="http://www.w3.org/2000/svg"
                style={{ color: "rgb(66, 66, 66)" }}
              >
                <path
                  fill="#424242"
                  d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5zm5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5z"
                />
              </svg>
            </button>
            {" "}
            <button className="volume-btn">
              <svg
                viewBox="0 0 16 16"
                className="bi bi-volume-up-fill"
                fill="currentColor"
                height="16"
                width="16"
                xmlns="http://www.w3.org/2000/svg"
                style={{ color: "rgb(66, 66, 66)" }}
              >
                <path
                  fill="#424242"
                  d="M11.536 14.01A8.473 8.473 0 0 0 14.026 8a8.473 8.473 0 0 0-2.49-6.01l-.708.707A7.476 7.476 0 0 1 13.025 8c0 2.071-.84 3.946-2.197 5.303l.708.707z"
                />
                <path
                  fill="#424242"
                  d="M10.121 12.596A6.48 6.48 0 0 0 12.025 8a6.48 6.48 0 0 0-1.904-4.596l-.707.707A5.483 5.483 0 0 1 11.025 8a5.483 5.483 0 0 1-1.61 3.89l.706.706z"
                />
                <path
                  fill="#424242"
                  d="M8.707 11.182A4.486 4.486 0 0 0 10.025 8a4.486 4.486 0 0 0-1.318-3.182L8 5.525A3.489 3.489 0 0 1 9.025 8 3.49 3.49 0 0 1 8 10.475l.707.707zM6.717 3.55A.5.5 0 0 1 7 4v8a.5.5 0 0 1-.812.39L3.825 10.5H1.5A.5.5 0 0 1 1 10V6a.5.5 0 0 1 .5-.5h2.325l2.363-1.89a.5.5 0 0 1 .529-.06z"
                />
              </svg>
            </button>
            <div className="volume-slider">
              <div className="volume-slider-bar" />
              <div className="volume-slider-handle" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
