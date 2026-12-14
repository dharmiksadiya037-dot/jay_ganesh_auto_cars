export const SALES_PHONE = "+91 78744 33410";
export const SALES_PHONE_TEL = "+917874433410";
export const WHATSAPP_NUMBER = "917874433410";

/** Build a wa.me deep link with a pre-filled message. */
export const whatsappUrl = (message) =>
  `https://wa.me/${WHATSAPP_NUMBER}${
    message ? `?text=${encodeURIComponent(message)}` : ""
  }`;
