import nodemailer from "nodemailer";

/**
 * Email adapter. With SMTP_* env vars set it sends real mail; otherwise it logs
 * the notification to the console so the app still works with zero setup.
 */
const from = process.env.SMTP_FROM || '"Jay Ganesh Auto Cars" <no-reply@jayganeshautocars.com>';
const notifyTo = process.env.NOTIFY_EMAIL || "sales@jayganeshautocars.com";

let transporter = null;
if (process.env.SMTP_HOST) {
  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      : undefined,
  });
}

const sendMail = async ({ to, subject, text }) => {
  if (!transporter) {
    console.log(`[mail] ${subject}\nTo: ${to}\n${text}`);
    return;
  }
  try {
    await transporter.sendMail({ from, to, subject, text });
  } catch (err) {
    console.error("[mail] delivery failed:", err.message);
    console.log(`[mail] ${subject}\nTo: ${to}\n${text}`);
  }
};

const notify = (subject, text) => sendMail({ to: notifyTo, subject, text });

export const sendBookingEmail = async ({ booking, car, user }) => {
  const text = [
    `New ${booking.type} request for ${car.title}`,
    `Customer: ${user.name} <${user.email}>`,
    `Phone: ${booking.phone}`,
    `Preferred date: ${booking.preferredDate ? booking.preferredDate.toISOString() : "Not specified"}`,
    `Message: ${booking.message || "—"}`,
  ].join("\n");

  await notify(`New booking: ${car.title}`, text);
};

export const sendContactEmail = async ({ contact }) => {
  const details = [];
  if (contact.category) details.push(`Category: ${contact.category}`);
  if (contact.company) details.push(`Company: ${contact.company}`);
  if (contact.budget > 0) details.push(`Budget: ₹${contact.budget.toLocaleString("en-IN")}`);
  if (contact.source === "home-lead") details.push("Source: Home page lead form");
  if (contact.source === "sell-car") details.push("Source: Sell your car form");

  const text = [
    `From: ${contact.name} <${contact.email}>`,
    `Phone: ${contact.phone || "—"}`,
    ...details,
    `Subject: ${contact.subject}`,
    "",
    contact.message,
  ].join("\n");

  await notify(`Website enquiry: ${contact.subject}`, text);
};

export const sendPasswordResetEmail = async ({ user, resetUrl }) => {
  const text = [
    `Hi ${user.name},`,
    "",
    "We received a request to reset your password for Jay Ganesh Auto Cars.",
    "Open the link below to choose a new password. It expires in 30 minutes.",
    "",
    resetUrl,
    "",
    "If you did not request this, you can safely ignore this email.",
  ].join("\n");

  await sendMail({
    to: user.email,
    subject: "Reset your Jay Ganesh Auto Cars password",
    text,
  });
};
