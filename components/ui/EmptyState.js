export default function EmptyState({
  icon,
  title,
  description,
}) {
  return (
    <div className="empty-state">
      <div className="empty-state-icon">
        {icon}
      </div>

      <h2>{title}</h2>

      <p>{description}</p>
    </div>
  );
}