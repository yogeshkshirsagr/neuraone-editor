export default function Panel({
  children,
  className = "",
}) {
  return (
    <div className={`ui-panel ${className}`}>
      {children}
    </div>
  );
}