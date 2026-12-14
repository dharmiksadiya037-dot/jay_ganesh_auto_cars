import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { sendContact, clearContactMessage } from "../features/contact/contactSlice.js";
import Message from "../components/Message.jsx";

const initialForm = { name: "", email: "", phone: "", subject: "", message: "" };

export default function Contact() {
  const dispatch = useDispatch();
  const { sending, error, success } = useSelector((state) => state.contact);
  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    dispatch(clearContactMessage());
  }, [dispatch]);

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(sendContact(form))
      .unwrap()
      .then(() => setForm(initialForm))
      .catch(() => {});
  };

  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Get in touch</span>
            <h1>We’d love to help you find your car</h1>
            <p className="muted">Call, visit the showroom or drop us a message — we reply within one working day.</p>
          </div>
        </div>

        <div className="contact-layout">
          <div className="contact-info">
            <div className="info-card">
              <span className="info-icon">📍</span>
              <div>
                <h3>Showroom</h3>
                <p>Opp. Hotel Krishna Park,<br />Rajkot, Gujarat 360003</p>
              </div>
            </div>
            <div className="info-card">
              <span className="info-icon">📞</span>
              <div>
                <h3>Sales Helpline</h3>
                <p><a href="tel:+917874433410">+91 78744 33410</a></p>
              </div>
            </div>
            <div className="info-card">
              <span className="info-icon">✉️</span>
              <div>
                <h3>Email</h3>
                <p><a href="mailto:sales@jayganeshautocars.com">sales@jayganeshautocars.com</a></p>
              </div>
            </div>
            <div className="info-card">
              <span className="info-icon">🕘</span>
              <div>
                <h3>Hours</h3>
                <p>Monday – Saturday: 9:30 AM – 8:00 PM<br />Sunday: By appointment</p>
              </div>
            </div>
          </div>

          <div className="panel contact-form-panel">
            <h2>Send an enquiry</h2>
            <p className="muted">Tell us what you are looking for and we will get back to you.</p>

            <Message type="success" onClose={() => dispatch(clearContactMessage())}>{success}</Message>
            <Message type="error" onClose={() => dispatch(clearContactMessage())}>{error}</Message>

            <form onSubmit={handleSubmit} className="form">
              <div className="form-two">
                <div className="form-row">
                  <label>Name</label>
                  <input value={form.name} onChange={setField("name")} required />
                </div>
                <div className="form-row">
                  <label>Phone</label>
                  <input value={form.phone} onChange={setField("phone")} />
                </div>
              </div>
              <div className="form-row">
                <label>Email</label>
                <input type="email" value={form.email} onChange={setField("email")} required />
              </div>
              <div className="form-row">
                <label>Subject</label>
                <input value={form.subject} onChange={setField("subject")} required placeholder="e.g. Looking for an automatic SUV" />
              </div>
              <div className="form-row">
                <label>Message</label>
                <textarea rows="5" value={form.message} onChange={setField("message")} required />
              </div>
              <button type="submit" className="btn btn-primary btn-block" disabled={sending}>
                {sending ? "Sending…" : "Send message"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
