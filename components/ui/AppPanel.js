export default function AppPanel({
  children,
  className = "",
}) {
  return (
    <div
      className={className}
      style={{
        background: "#ffffff",
        border: "1px solid #e5e7eb",
        borderRadius: 18,
        overflow: "hidden",
        height: "100%",
      }}
    >
      {children}
    </div>
  );
}