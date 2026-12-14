import Contact from "../models/Contact.js";
import asyncHandler from "../utils/asyncHandler.js";
import { sendContactEmail } from "../utils/mailer.js";

/** @route POST /api/contact @access Public */
export const createContact = asyncHandler(async (req, res) => {
  const { name, email, phone, category, company, budget, source, status, subject, message } = req.body;
  const isManual = source === "manual" && req.user?.role === "admin";

  const contact = await Contact.create({
    name,
    email,
    phone,
    category,
    company,
    budget,
    source,
    // Only the admin-side form may set an initial status.
    status: isManual ? status : undefined,
    subject,
    message,
  });

  // Admin-entered enquiries do not need to be emailed back to the team.
  if (!isManual) sendContactEmail({ contact });

  res.status(201).json({
    message: isManual ? "Enquiry added successfully" : "Thanks! Our team will contact you shortly.",
    contact,
  });
});

/** @route GET /api/contact @access Admin */
export const getContacts = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const contacts = await Contact.find(filter).sort({ createdAt: -1 });
  res.json(contacts);
});

/** @route PATCH /api/contact/:id/status @access Admin */
export const updateContactStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const allowed = ["new", "read", "resolved"];
  if (!allowed.includes(status)) {
    res.status(400);
    throw new Error(`Status must be one of: ${allowed.join(", ")}`);
  }

  const contact = await Contact.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true, runValidators: true }
  );
  if (!contact) {
    res.status(404);
    throw new Error("Enquiry not found");
  }
  res.json(contact);
});

/** @route DELETE /api/contact/:id @access Admin */
export const deleteContact = asyncHandler(async (req, res) => {
  const contact = await Contact.findById(req.params.id);
  if (!contact) {
    res.status(404);
    throw new Error("Enquiry not found");
  }
  await contact.deleteOne();
  res.json({ message: "Enquiry removed", id: req.params.id });
});
