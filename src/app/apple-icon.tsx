import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 40,
          background:
            "radial-gradient(circle at 28% 105%, #fdf497 0%, #fd5949 42%, #d6249f 68%, #4f5bd5 100%)",
        }}
      >
        <svg
          width="144"
          height="144"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <rect
            x="2"
            y="2"
            width="20"
            height="20"
            rx="5.5"
            stroke="#ffffff"
            strokeWidth="1.65"
          />
          <g transform="translate(12 12) skewX(-8) translate(-12 -12)">
            <path
              d="M5.9 8.4H8.3M7.1 8.4V15.6M5.9 15.6H8.3M10.5 8.4L12.2 15.6L14.3 10.6L16.4 15.6L18.1 8.4"
              stroke="#ffffff"
              strokeWidth="1.85"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </svg>
      </div>
    ),
    { ...size }
  );
}
