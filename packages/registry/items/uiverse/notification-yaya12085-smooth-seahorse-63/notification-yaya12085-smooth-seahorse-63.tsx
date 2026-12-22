export interface NotificationYaya12085SmoothSeahorse63Props {
  /** Texto */
  text?: string
  /** Clase CSS */
  className?: string
}

export function NotificationYaya12085SmoothSeahorse63({ text = "Next", className }: NotificationYaya12085SmoothSeahorse63Props) {
  return (
    <div
      className={className ? "puzel-uiverse-notification-yaya12085-smooth-seahorse-63 " + className : "puzel-uiverse-notification-yaya12085-smooth-seahorse-63"}
      style={{ display: "contents" }}
    >
      <div className="notification">
        <div className="icon">
          <svg
            fill="#000000"
            xmlns="http://www.w3.org/2000/svg"
            version="1.1"
            className="icon"
            viewBox="0 0 1024 1024"
          >
            <g strokeWidth="0" id="SVGRepo_bgCarrier" />
            <g strokeLinejoin="round" strokeLinecap="round" id="SVGRepo_tracerCarrier" />
            <g id="SVGRepo_iconCarrier">
              <path fill="#E9E8FF" d="M512 512m-480 0a480 480 0 1 0 960 0 480 480 0 1 0-960 0Z" />
              <path
                fill="#8880FE"
                d="M723.2 704c-25.6 0-51.2-12.8-70.4-32L582.4 582.4H435.2l-38.4 64c-19.2 32-51.2 57.6-89.6 57.6-57.6 0-102.4-44.8-102.4-102.4v-12.8V576l25.6-166.4c6.4-70.4 57.6-121.6 128-121.6 32 0 70.4 12.8 89.6 38.4 25.6 0 89.6-6.4 128 0 25.6-25.6 57.6-32 89.6-32 51.2 0 96 32 115.2 83.2v12.8l38.4 179.2c0 6.4 6.4 19.2 6.4 32 0 51.2-44.8 102.4-102.4 102.4z"
              />
              <path
                fill="#FFFFFF"
                d="M716.8 460.8c-12.8 0-19.2-12.8-19.2-19.2s6.4-19.2 19.2-19.2c12.8 0 19.2 12.8 19.2 19.2s-6.4 19.2-19.2 19.2z m-108.8 0c-12.8 0-19.2-12.8-19.2-19.2s6.4-19.2 19.2-19.2c12.8 0 19.2 12.8 19.2 19.2s-6.4 19.2-19.2 19.2z m51.2 57.6c-6.4 0-19.2-6.4-19.2-19.2s6.4-19.2 19.2-19.2 19.2 12.8 19.2 19.2-6.4 19.2-19.2 19.2z m0-115.2c-6.4 0-19.2-6.4-19.2-19.2s6.4-19.2 19.2-19.2 19.2 12.8 19.2 19.2-6.4 19.2-19.2 19.2zM345.6 416h-51.2V448h51.2v51.2h32V448h51.2v-32h-51.2v-51.2h-32z"
              />
            </g>
          </svg>
        </div>
        <div className="messages">
          <span className="title">Well done!</span>
          {" "}
          <span className="description">New level reached.</span>
          {" "}
          <span className="level">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <g strokeWidth="0" id="SVGRepo_bgCarrier" />
              <g strokeLinejoin="round" strokeLinecap="round" id="SVGRepo_tracerCarrier" />
              <g id="SVGRepo_iconCarrier">
                <path
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeWidth="2"
                  stroke="#fff"
                  d="M15 16L12.1937 13.1937V13.1937C12.0867 13.0867 11.9133 13.0867 11.8063 13.1937V13.1937L9 16"
                />
                <path
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  strokeWidth="2"
                  stroke="#fff"
                  d="M15 11L12.1505 8.15049V8.15049C12.0674 8.06738 11.9326 8.06738 11.8495 8.15049V8.15049L9 11"
                />
              </g>
            </svg>
            {" "}lvl. 8
          </span>
        </div>
        <div className="action"><button>{text}</button></div>
      </div>
    </div>
  )
}
