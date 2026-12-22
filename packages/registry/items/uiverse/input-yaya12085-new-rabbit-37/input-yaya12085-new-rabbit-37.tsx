export interface InputYaya12085NewRabbit37Props {
  /** Clase CSS */
  className?: string
}

export function InputYaya12085NewRabbit37({ className }: InputYaya12085NewRabbit37Props) {
  return (
    <div
      className={className ? "puzel-uiverse-input-yaya12085-new-rabbit-37 " + className : "puzel-uiverse-input-yaya12085-new-rabbit-37"}
      style={{ display: "contents" }}
    >
      <div className="wrapper">
        <span className="search">
          <svg
            fill="none"
            color="#000000"
            height="24"
            width="24"
            viewBox="0 0 24 24"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              strokeLinejoin="round"
              strokeLinecap="round"
              strokeWidth="1.5"
              stroke="currentColor"
              d="M17.5 17.5L22 22"
            />
            <path
              strokeLinejoin="round"
              strokeWidth="1.5"
              stroke="currentColor"
              d="M20 11C20 6.02944 15.9706 2 11 2C6.02944 2 2 6.02944 2 11C2 15.9706 6.02944 20 11 20C15.9706 20 20 15.9706 20 11Z"
            />
          </svg>
        </span>
        {" "}
        <input type="text" name="text" className="input" placeholder="Search..." />
        <div className="coloredborder" />
        <button className="filter">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="24"
            height="24"
            color="#000000"
            fill="none"
          >
            <path
              d="M8.85746 12.5061C6.36901 10.6456 4.59564 8.59915 3.62734 7.44867C3.3276 7.09253 3.22938 6.8319 3.17033 6.3728C2.96811 4.8008 2.86701 4.0148 3.32795 3.5074C3.7889 3 4.60404 3 6.23433 3H17.7657C19.396 3 20.2111 3 20.672 3.5074C21.133 4.0148 21.0319 4.8008 20.8297 6.37281C20.7706 6.83191 20.6724 7.09254 20.3726 7.44867C19.403 8.60062 17.6261 10.6507 15.1326 12.5135C14.907 12.6821 14.7583 12.9567 14.7307 13.2614C14.4837 15.992 14.2559 17.4876 14.1141 18.2442C13.8853 19.4657 12.1532 20.2006 11.226 20.8563C10.6741 21.2466 10.0043 20.782 9.93278 20.1778C9.79643 19.0261 9.53961 16.6864 9.25927 13.2614C9.23409 12.9539 9.08486 12.6761 8.85746 12.5061Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </div>
  )
}
