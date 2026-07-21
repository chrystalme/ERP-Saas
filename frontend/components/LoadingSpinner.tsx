"use client";

type Props = {
  label?: string;
  /** Tailwind-style size in px for the spinner. Default 40. */
  size?: number;
};

/**
 * Centered, animated loading indicator.
 * Renders a full-viewport-height flex-centered spinner with an optional label.
 */
export default function LoadingSpinner({ label = "Loading…", size = 40 }: Props) {
  return (
    <div
      style={{
        minHeight: "calc(100vh - 56px)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 16,
        color: "#64748b",
      }}
    >
      <span
        className="spinner"
        style={{
          width: size,
          height: size,
          borderWidth: Math.max(3, Math.round(size / 10)),
        }}
        role="status"
        aria-label={label}
      />
      {label ? <span style={{ fontSize: 15, fontWeight: 500 }}>{label}</span> : null}
    </div>
  );
}
