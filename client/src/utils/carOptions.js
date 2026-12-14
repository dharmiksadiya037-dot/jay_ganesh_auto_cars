// Category taxonomy shown on the storefront and in the admin panel.
// Keep these values in sync with server/src/config/carOptions.js
export const CAR_CATEGORIES = [
  { value: "Hatchback", blurb: "Compact and city friendly" },
  { value: "Sedan", blurb: "Comfort with a boot" },
  { value: "SUV", blurb: "High stance and space" },
  { value: "MUV", blurb: "Family movers" },
  { value: "Coupe", blurb: "Style-first drives" },
  { value: "Convertible", blurb: "Open-top motoring" },
];

export const CATEGORY_VALUES = CAR_CATEGORIES.map((item) => item.value);

export const categoryBlurb = (category) =>
  CAR_CATEGORIES.find((item) => item.value === category)?.blurb || "";
