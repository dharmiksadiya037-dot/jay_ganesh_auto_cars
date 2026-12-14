import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { sendContact, clearContactMessage } from "../features/contact/contactSlice.js";
import { CAR_CATEGORIES } from "../utils/carOptions.js";
import Message from "./Message.jsx";

const initialForm = {
  name: "",
  phone: "",
  email: "",
  category: "",
  company: "",
  budget: "",
  message: "",
};

export default function LeadForm({ defaultCategory = "", companies = [] }) {
  const dispatch = useDispatch();
  const { sending, error, success } = useSelector((state) => state.contact);
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    dispatch(clearContactMessage());
    return () => dispatch(clearContactMessage());
  }, [dispatch]);

  useEffect(() => {
    if (defaultCategory) {
      setForm((prev) => ({ ...prev, category: defaultCategory }));
    }
  }, [defaultCategory]);

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(clearContactMessage());

    const budget = Number(form.budget) || 0;
    const category = form.category || "Any car";
    const subject = `Home lead: ${category}${form.company ? ` · ${form.company}` : ""}`;
    const details = [
      budget > 0 ? `Budget: ₹${budget.toLocaleString("en-IN")}` : "",
      form.message.trim() || "Customer requested a callback about available cars.",
    ]
      .filter(Boolean)
      .join("\n");

    dispatch(
      sendContact({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject,
        message: details,
        category: form.category,
        company: form.company,
        budget,
        source: "home-lead",
      })
    )
      .unwrap()
      .then(() => setForm({ ...initialForm, category: defaultCategory }))
      .catch(() => {});
  };

  return (
    <section className="section lead-section" id="lead-form">
      <div className="container lead-layout">
        <div className="lead-copy">
          <span className="eyebrow">Let us find your car</span>
          <h2>Tell us what you need — we’ll do the searching</h2>
          <p>
            Share your budget, preferred category and company. Our sales team will
            shortlist the right cars and call you back with the best options.
          </p>

          <ul className="lead-points">
            <li><span>✓</span> Personal callback within 30 minutes</li>
            <li><span>✓</span> Curated cars that match your budget</li>
            <li><span>✓</span> Test drive, finance and paperwork support</li>
          </ul>

          <div className="lead-call">
            <span>Prefer to talk now?</span>
            <a href="tel:+917874433410">Call +91 78744 33410</a>
          </div>
        </div>

        <div className="panel lead-form-panel">
          <h3>Request a callback</h3>
          <p className="muted">No payment required. Our team will call to understand your requirement.</p>

          <Message type="success" onClose={() => dispatch(clearContactMessage())}>{success}</Message>
          <Message type="error" onClose={() => dispatch(clearContactMessage())}>{error}</Message>

          <form onSubmit={handleSubmit} className="form">
            <div className="form-two">
              <div className="form-row">
                <label>Name *</label>
                <input value={form.name} onChange={setField("name")} required placeholder="Your full name" />
              </div>
              <div className="form-row">
                <label>Phone *</label>
                <input
                  value={form.phone}
                  onChange={setField("phone")}
                  required
                  placeholder="+91 98765 43210"
                  inputMode="tel"
                />
              </div>
            </div>

            <div className="form-row">
              <label>Email *</label>
              <input
                type="email"
                value={form.email}
                onChange={setField("email")}
                required
                placeholder="you@example.com"
              />
            </div>

            <div className="form-two">
              <div className="form-row">
                <label>Interested category</label>
                <select value={form.category} onChange={setField("category")}>
                  <option value="">Any category</option>
                  {CAR_CATEGORIES.map((category) => (
                    <option key={category.value} value={category.value}>{category.value}</option>
                  ))}
                </select>
              </div>
              <div className="form-row">
                <label>Preferred company</label>
                <select value={form.company} onChange={setField("company")}>
                  <option value="">Any company</option>
                  {companies.map((company) => (
                    <option key={company} value={company}>{company}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-row">
              <label>Budget (₹)</label>
              <input
                type="number"
                min="0"
                step="10000"
                value={form.budget}
                onChange={setField("budget")}
                placeholder="e.g. 800000"
              />
            </div>

            <div className="form-row">
              <label>Anything specific?</label>
              <textarea
                rows="3"
                value={form.message}
                onChange={setField("message")}
                placeholder="Automatic, petrol, 7 seats, low running…"
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
              {sending ? "Sending…" : "Get my callback"}
            </button>
            <p className="form-note">We respect your privacy and never share your details.</p>
          </form>
        </div>
      </div>
    </section>
  );
}
