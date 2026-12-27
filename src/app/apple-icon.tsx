import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

async function loadGrandHotel(): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      "https://fonts.googleapis.com/css2?family=Grand+Hotel",
      { signal: AbortSignal.timeout(2000) }
    ).then((r) => r.text());
    const match = css.match(/src:\s*url\(([^)]+)\)\s*format\(['"]?(?:truetype|opentype|woff)['"]?\)/i)
      ?? css.match(/src:\s*url\(([^)]+)\)/i);
    if (!match?.[1]) return null;
    const res = await fetch(match[1], { signal: AbortSignal.timeout(2000) });
    return res.ok ? res.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function AppleIcon() {
  const fontData = await loadGrandHotel();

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
          padding: 18,
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            position: "relative",
            borderRadius: 28,
            border: "9px solid rgba(255, 255, 255, 0.92)",
            color: "#ffffff",
            fontSize: fontData ? 92 : 70,
            fontStyle: fontData ? "normal" : "italic",
            fontWeight: 700,
            fontFamily: fontData ? "GrandHotel" : "Georgia, serif",
            letterSpacing: "-0.02em",
            lineHeight: 1,
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 14,
              right: 14,
              width: 14,
              height: 14,
              borderRadius: 99,
              backgroundColor: "rgba(255, 255, 255, 0.92)",
            }}
          />
          <span style={{ marginTop: 4 }}>iw</span>
        </div>
      </div>
    ),
    {
      ...size,
      ...(fontData
        ? {
            fonts: [
              {
                name: "GrandHotel",
                data: fontData,
                style: "normal",
                weight: 400,
              },
            ],
          }
        : {}),
    }
  );
}
