import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: 64,
          background: "linear-gradient(160deg, #0E1014 0%, #07080B 55%, #1a0a0c 100%)",
          color: "#ECEDF2",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            width: 12,
            height: 12,
            borderRadius: 999,
            background: "#E61428",
            marginBottom: 28,
            boxShadow: "0 0 40px 8px rgba(230,20,40,0.5)",
          }}
        />
        <div style={{ fontSize: 64, fontWeight: 700, letterSpacing: "-0.03em" }}>
          光で描く東京
        </div>
        <div style={{ fontSize: 28, fontWeight: 300, marginTop: 8, opacity: 0.85 }}>
          Tokyo, Mapped in Light
        </div>
        <div style={{ fontSize: 18, marginTop: 24, opacity: 0.6 }}>
          Unofficial concept for Lumen Atlas · Jithin J Nair
        </div>
      </div>
    ),
    { ...size },
  );
}
