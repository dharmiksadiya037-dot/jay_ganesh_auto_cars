const LABELS = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
  available: "Available",
  reserved: "Reserved",
  sold: "Sold",
  new: "New",
  read: "Read",
  resolved: "Resolved",
};

export default function StatusBadge({ status }) {
  return <span className={`status status-${status}`}>{LABELS[status] || status}</span>;
}
