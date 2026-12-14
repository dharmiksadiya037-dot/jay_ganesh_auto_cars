import { whatsappUrl } from "../utils/contact.js";

export default function WhatsAppButton() {
  return (
    <a
      className="whatsapp-fab"
      href={whatsappUrl(
        "Hi! I found Jay Ganesh Auto Cars online and would like to know more about your cars."
      )}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
    >
      <span className="whatsapp-fab-ring" aria-hidden="true" />
      <svg viewBox="0 0 32 32" width="27" height="27" fill="currentColor" aria-hidden="true">
        <path d="M16.04 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.26.59 4.46 1.72 6.41L3.2 28.8l6.56-1.72a12.74 12.74 0 0 0 6.27 1.63h.01c7.05 0 12.8-5.74 12.8-12.8 0-3.42-1.33-6.63-3.75-9.05a12.7 12.7 0 0 0-9.05-3.66Zm0 23.36h-.01a10.6 10.6 0 0 1-5.65-1.55l-.41-.24-4.2 1.1 1.12-4.1-.27-.42a10.58 10.58 0 0 1-1.62-5.65c0-5.86 4.77-10.63 10.64-10.63 2.84 0 5.51 1.11 7.52 3.12a10.56 10.56 0 0 1 3.11 7.52c0 5.87-4.77 10.65-10.63 10.65Zm5.83-7.97c-.32-.16-1.89-.93-2.18-1.04-.29-.1-.5-.16-.72.16-.21.32-.83 1.04-1.02 1.25-.19.21-.37.24-.69.08-.32-.16-1.34-.49-2.55-1.57-.94-.84-1.58-1.88-1.77-2.2-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.56.16-.19.21-.32.32-.53.11-.21.05-.4-.03-.56-.08-.16-.72-1.74-.99-2.38-.26-.63-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.11 1.09-1.11 2.66s1.14 3.08 1.3 3.29c.16.21 2.24 3.42 5.43 4.8.76.33 1.35.52 1.81.67.76.24 1.46.21 2.01.13.61-.09 1.89-.77 2.16-1.52.27-.75.27-1.39.19-1.52-.08-.13-.29-.21-.61-.37Z" />
      </svg>
      <span className="whatsapp-fab-label">Chat with us</span>
    </a>
  );
}
