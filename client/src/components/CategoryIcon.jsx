const ICONS = {
  Hatchback: (
    <>
      <path d="M7 28.5v-4.2c0-1.2.9-2.2 2.1-2.5l7.7-1.7 5.4-7.6c.5-.7 1.3-1.1 2.2-1.1h13.8c.9 0 1.8.4 2.3 1.2l5.3 7.3 9.1 2c1.3.3 2.2 1.4 2.2 2.7v3.9" />
      <path d="M25 12.9h11.5l4.8 7H19.6l5.4-7z" fill="currentColor" fillOpacity=".12" />
      <circle cx="18.5" cy="28.5" r="4.2" />
      <circle cx="46" cy="28.5" r="4.2" />
    </>
  ),
  Sedan: (
    <>
      <path d="M4.5 28.5v-4.3c0-1.2.9-2.2 2.1-2.5l9.7-1.8 5.1-7.4c.5-.7 1.3-1.1 2.2-1.1h11.9c.9 0 1.8.4 2.3 1.2l5.1 7.2 10.6 2.1c1.3.3 2.2 1.4 2.2 2.7v3.9" />
      <path d="M23.5 12.9h10.1l4.6 7H18.4l5.1-7z" fill="currentColor" fillOpacity=".12" />
      <circle cx="17.5" cy="28.5" r="4.2" />
      <circle cx="47" cy="28.5" r="4.2" />
    </>
  ),
  SUV: (
    <>
      <path d="M24 8.5h13" opacity=".6" />
      <path d="M5.5 27.5v-6.8c0-1.2.9-2.2 2.1-2.5l8.6-1.5 5.8-6.7c.5-.6 1.2-.9 2-.9h16.1c.8 0 1.6.4 2.1 1l6 7 8 1.6c1.3.3 2.3 1.4 2.3 2.7v5.1" />
      <path d="M24.2 10.5h12.2l5.5 7H18.9l5.3-7z" fill="currentColor" fillOpacity=".12" />
      <circle cx="18.5" cy="27.5" r="4.7" />
      <circle cx="46" cy="27.5" r="4.7" />
    </>
  ),
  MUV: (
    <>
      <path d="M5 27.5v-8.3c0-1.2.9-2.2 2.1-2.5l11.8-2.1 4.8-6.1c.5-.6 1.2-.9 2-.9h18.2c1.2 0 2.3.9 2.4 2.1l1.3 8.7 6.4 1.5c1.3.3 2.2 1.4 2.2 2.7v4.9" />
      <path d="M20.5 9.4h15.9l1 6.2H15.7l4.8-6.2z" fill="currentColor" fillOpacity=".12" />
      <path d="M30 9.5v6.1" opacity=".5" />
      <circle cx="18" cy="27.5" r="4.2" />
      <circle cx="47" cy="27.5" r="4.2" />
    </>
  ),
  Coupe: (
    <>
      <path d="M5 28.5v-4.1c0-1.2.9-2.2 2.1-2.5l9.9-1.8 7.2-8.5c.5-.6 1.2-.9 2-.9h10.3c1.1 0 2.1.6 2.6 1.6l4.2 7.8 10.2 2.1c1.2.3 2.1 1.4 2.1 2.7v3.6" />
      <path d="M25.5 13h9.9l4.2 7.2H18.2L25.5 13z" fill="currentColor" fillOpacity=".12" />
      <circle cx="18" cy="28.5" r="4.2" />
      <circle cx="47" cy="28.5" r="4.2" />
    </>
  ),
  Convertible: (
    <>
      <path d="M7 28.5v-4.1c0-1.2.9-2.2 2.1-2.5l10.2-1.9 4.9-6.1c.5-.6 1.2-.9 2-.9h12.9c1 0 1.9.5 2.4 1.3l5.4 8.4 9.2 2c1.2.3 2.1 1.4 2.1 2.7v3.1" />
      <path d="M23.8 13.6l4.4-4.2c.5-.5 1.2-.8 1.9-.8h11.2c1 0 1.9.5 2.4 1.3l4.4 6.7" />
      <path d="M30 14.5h3.4v-3.2H30z" fill="currentColor" fillOpacity=".14" />
      <path d="M36.4 14.5h3.4v-3.2h-3.4z" fill="currentColor" fillOpacity=".14" />
      <circle cx="18" cy="28.5" r="4.2" />
      <circle cx="47" cy="28.5" r="4.2" />
    </>
  ),
};

export default function CategoryIcon({ category, className = "" }) {
  return (
    <svg
      viewBox="0 0 64 38"
      className={`category-svg ${className}`.trim()}
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICONS[category] || ICONS.SUV}
    </svg>
  );
}
