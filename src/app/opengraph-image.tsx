import { ImageResponse } from "next/og";

export const alt = "InstaWrapped - Private Instagram Wrapped Generator";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "radial-gradient(circle at 85% 15%, #bc1888 0%, #1a0b18 42%, #050507 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
          }}
        >
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: 14,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background:
                "radial-gradient(circle at 28% 105%, #fdf497 0%, #fd5949 42%, #d6249f 68%, #4f5bd5 100%)",
              padding: 5,
            }}
          >
            <div
              style={{
                width: "100%",
                height: "100%",
                borderRadius: 10,
                border: "2.5px solid rgba(255, 255, 255, 0.92)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 22,
                fontStyle: "italic",
                fontWeight: 700,
                fontFamily: "Georgia, serif",
              }}
            >
              iw
            </div>
          </div>
          <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>
            InstaWrapped
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
              maxWidth: 960,
            }}
          >
            Your Instagram Year in Review, 100% Local & Private.
          </div>
          <div
            style={{
              fontSize: 26,
              color: "#d4d4d8",
              maxWidth: 860,
              lineHeight: 1.4,
            }}
          >
            Upload your official Instagram export ZIP or search any public
            username for 3D video themes, top creators, DM stats and posters.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 28,
            fontSize: 20,
            color: "#f4f4f5",
          }}
        >
          <span>5 Video Themes</span>
          <span>•</span>
          <span>No Login Required</span>
          <span>•</span>
          <span>insta-wrapped-eight.vercel.app</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
