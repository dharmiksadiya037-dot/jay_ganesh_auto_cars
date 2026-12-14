import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { sendContact, clearContactMessage } from "../features/contact/contactSlice.js";
import Message from "../components/Message.jsx";
import { SALES_PHONE, SALES_PHONE_TEL, whatsappUrl } from "../utils/contact.js";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  brand: "",
  model: "",
  year: "",
  km: "",
  condition: "Good",
  expectedPrice: "",
  message: "",
};

const STEPS = [
  {
    title: "Share the details",
    text: "Tell us the car, year, kilometres and your expected price.",
  },
  {
    title: "Free evaluation",
    text: "We inspect the car at the showroom or your home and give a fair quote.",
  },
  {
    title: "Get paid or exchange",
    text: "Sell outright or adjust the value against any car in our inventory.",
  },
];

export default function SellYourCar() {
  const dispatch = useDispatch();
  const { sending, error, success } = useSelector((state) => state.contact);
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    dispatch(clearContactMessage());
  }, [dispatch]);

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const carName = [form.brand, form.model].filter(Boolean).join(" ");
    const expected = Number(form.expectedPrice) || 0;
    const details = [
      form.year && `Year: ${form.year}`,
      form.km && `Kilometres driven: ${form.km}`,
      `Condition: ${form.condition}`,
      expected > 0 && `Expected price: ₹${expected.toLocaleString("en-IN")}`,
      form.message && `Notes: ${form.message}`,
    ]
      .filter(Boolean)
      .join("\n");

    dispatch(
      sendContact({
        name: form.name,
        email: form.email,
        phone: form.phone,
        category: "Sell my car",
        company: carName,
        budget: expected,
        source: "sell-car",
        subject: `Sell my car: ${carName}${form.year ? ` (${form.year})` : ""}`,
        message: details,
      })
    )
      .unwrap()
      .then(() => setForm(initialForm))
      .catch(() => {});
  };

  return (
    <>
      <section className="section sell-hero">
        <div className="container">
          <div className="page-head">
            <div>
              <span className="eyebrow">Sell or exchange</span>
              <h1>Get the best value for your car</h1>
              <p className="muted">
                Free evaluation, instant quote and paperwork handled end-to-end. Sell outright or
                exchange against any car in our showroom.
              </p>
            </div>
            <div className="sell-hero-actions">
              <a href={`tel:${SALES_PHONE_TEL}`} className="btn btn-outline">📞 {SALES_PHONE}</a>
              <a
                className="btn btn-whatsapp"
                href={whatsappUrl("Hi! I'd like a quote to sell/exchange my car.")}
                target="_blank"
                rel="noopener noreferrer"
              >
                WhatsApp us
              </a>
            </div>
          </div>

          <div className="sell-steps">
            {STEPS.map((step, index) => (
              <div key={step.title} className="sell-step">
                <span className="sell-step-num">{index + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p className="muted">{step.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-muted sell-form-section">
        <div className="container contact-layout">
          <div className="contact-info">
            <div className="info-card">
              <span className="info-icon">🔍</span>
              <div>
                <h3>150-point inspection</h3>
                <p>Every car is checked for condition, service history and accident records.</p>
              </div>
            </div>
            <div className="info-card">
              <span className="info-icon">💰</span>
              <div>
                <h3>Fair market price</h3>
                <p>Transparent quote based on live market data — no hidden deductions.</p>
              </div>
            </div>
            <div className="info-card">
              <span className="info-icon">🔁</span>
              <div>
                <h3>Exchange bonus</h3>
                <p>Adjust your car&rsquo;s value against any vehicle in our inventory.</p>
              </div>
            </div>
            <div className="info-card">
              <span className="info-icon">📄</span>
              <div>
                <h3>Free paperwork</h3>
                <p>RC transfer, NOC, insurance and loan closure handled by our team.</p>
              </div>
            </div>
          </div>

          <div className="panel contact-form-panel">
            <h2>Tell us about your car</h2>
            <p className="muted">We&rsquo;ll call you within one working day with an indicative quote.</p>

            <Message type="success" onClose={() => dispatch(clearContactMessage())}>{success}</Message>
            <Message type="error" onClose={() => dispatch(clearContactMessage())}>{error}</Message>

            <form onSubmit={handleSubmit} className="form">
              <div className="form-two">
                <div className="form-row">
                  <label>Your name</label>
                  <input value={form.name} onChange={setField("name")} required />
                </div>
                <div className="form-row">
                  <label>Phone</label>
                  <input value={form.phone} onChange={setField("phone")} required />
                </div>
              </div>

              <div className="form-row">
                <label>Email</label>
                <input type="email" value={form.email} onChange={setField("email")} required />
              </div>

              <div className="form-two">
                <div className="form-row">
                  <label>Brand</label>
                  <input
                    value={form.brand}
                    onChange={setField("brand")}
                    placeholder="e.g. Maruti Suzuki"
                    required
                  />
                </div>
                <div className="form-row">
                  <label>Model</label>
                  <input
                    value={form.model}
                    onChange={setField("model")}
                    placeholder="e.g. Swift VXi"
                    required
                  />
                </div>
              </div>

              <div className="form-three">
                <div className="form-row">
                  <label>Year</label>
                  <input
                    type="number"
                    min="1990"
                    max={new Date().getFullYear()}
                    value={form.year}
                    onChange={setField("year")}
                    placeholder="2020"
                    required
                  />
                </div>
                <div className="form-row">
                  <label>KM driven</label>
                  <input
                    type="number"
                    min="0"
                    value={form.km}
                    onChange={setField("km")}
                    placeholder="45000"
                  />
                </div>
                <div className="form-row">
                  <label>Condition</label>
                  <select value={form.condition} onChange={setField("condition")}>
                    <option>Excellent</option>
                    <option>Good</option>
                    <option>Fair</option>
                    <option>Needs work</option>
                  </select>
                </div>
              </div>

              <div className="form-row">
                <label>Expected price (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="1000"
                  value={form.expectedPrice}
                  onChange={setField("expectedPrice")}
                  placeholder="e.g. 450000"
                />
              </div>

              <div className="form-row">
                <label>Anything else?</label>
                <textarea
                  rows="4"
                  value={form.message}
                  onChange={setField("message")}
                  placeholder="Service history, loan status, accessories, best time to call…"
                />
              </div>

              <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
                {sending ? "Sending…" : "Get my free quote"}
              </button>
            </form>
          </div>
        </div>
      </section>
    </>
  );
}
