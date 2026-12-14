export default function Logo({ className = "" }) {
  return (
    <span className={`brand-logo-wrap ${className}`}>
      <img src="/logo.png" alt="Jay Ganesh Auto Cars" className="brand-logo" />
    </span>
  );
}
