import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  addContact,
  fetchContacts,
  updateContactStatus,
  deleteContact,
  clearContactMessage,
} from "../../features/contact/contactSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { CAR_CATEGORIES } from "../../utils/carOptions.js";
import { formatDate } from "../../utils/format.js";

const STATUSES = ["new", "read", "resolved"];

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  category: "",
  company: "",
  budget: "",
  subject: "",
  message: "",
  status: "new",
};

export default function AdminContacts() {
  const dispatch = useDispatch();
  const { contacts, loading, adding, error, success } = useSelector((state) => state.contact);
  const [filter, setFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    dispatch(fetchContacts(filter));
    dispatch(clearContactMessage());
  }, [dispatch, filter]);

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const toggleForm = () => {
    dispatch(clearContactMessage());
    setShowForm((open) => !open);
  };

  const handleAdd = (e) => {
    e.preventDefault();
    dispatch(
      addContact({
        ...form,
        budget: Number(form.budget) || 0,
        source: "manual",
      })
    )
      .unwrap()
      .then(() => {
        setForm(emptyForm);
        setShowForm(false);
        dispatch(fetchContacts(filter));
      })
      .catch(() => {});
  };

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Messages</span>
          <h1>Enquiries</h1>
          <p className="muted">{contacts.length} enquiries</p>
        </div>
        <div className="admin-head-actions">
          <label className="inline-field">
            <span>Filter</span>
            <select value={filter} onChange={(e) => setFilter(e.target.value)}>
              <option value="">All statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={`btn btn-sm enquiry-add-btn${showForm ? " is-open" : ""}`}
            onClick={toggleForm}
            aria-expanded={showForm}
          >
            <span className="enquiry-add-icon" aria-hidden="true">{showForm ? "×" : "+"}</span>
            {showForm ? "Close form" : "Add enquiry"}
          </button>
        </div>
      </div>

      <Message type="success" onClose={() => dispatch(clearContactMessage())}>{success}</Message>
      <Message type="error" onClose={() => dispatch(clearContactMessage())}>{error}</Message>

      {showForm && (
        <div className="panel enquiry-form-panel">
          <h3>Add enquiry manually</h3>
          <p className="muted">Use this for walk-in, phone or WhatsApp enquiries.</p>

          <form onSubmit={handleAdd} className="form">
            <div className="form-two">
              <div className="form-row">
                <label>Customer name *</label>
                <input value={form.name} onChange={setField("name")} required placeholder="Full name" />
              </div>
              <div className="form-row">
                <label>Email *</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={setField("email")}
                  required
                  placeholder="customer@example.com"
                />
              </div>
            </div>

            <div className="form-two">
              <div className="form-row">
                <label>Phone</label>
                <input
                  value={form.phone}
                  onChange={setField("phone")}
                  placeholder="+91 98765 43210"
                  inputMode="tel"
                />
              </div>
              <div className="form-row">
                <label>Status</label>
                <select value={form.status} onChange={setField("status")}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>
              </div>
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
                <input
                  value={form.company}
                  onChange={setField("company")}
                  placeholder="e.g. Maruti Suzuki"
                />
              </div>
            </div>

            <div className="form-two">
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
                <label>Subject *</label>
                <input
                  value={form.subject}
                  onChange={setField("subject")}
                  required
                  placeholder="e.g. Looking for an SUV"
                />
              </div>
            </div>

            <div className="form-row">
              <label>Enquiry details *</label>
              <textarea
                rows="3"
                value={form.message}
                onChange={setField("message")}
                required
                placeholder="What did the customer ask for?"
              />
            </div>

            <div className="enquiry-form-actions">
              <button type="submit" className="btn btn-primary" disabled={adding}>
                {adding ? "Saving…" : "Save enquiry"}
              </button>
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setForm(emptyForm);
                  setShowForm(false);
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {loading ? (
        <Loader label="Loading enquiries…" />
      ) : contacts.length === 0 ? (
        <div className="panel empty-state">
          <h3>No enquiries found</h3>
          <p>Messages sent through the contact form will appear here.</p>
        </div>
      ) : (
        <div className="enquiry-list">
          {contacts.map((contact) => (
            <article key={contact._id} className="enquiry-card">
              <div className="enquiry-head">
                <div>
                  <strong>{contact.name}</strong>
                  <small>{contact.email}{contact.phone ? ` · ${contact.phone}` : ""}</small>
                </div>
                <div className="enquiry-meta">
                  <span className="muted">{formatDate(contact.createdAt)}</span>
                  <StatusBadge status={contact.status} />
                </div>
              </div>

              <h3>{contact.subject}</h3>
              {(contact.source === "home-lead" ||
                contact.source === "manual" ||
                contact.category ||
                contact.company ||
                contact.budget > 0) && (
                <div className="enquiry-tags">
                  {contact.source === "home-lead" && <span className="badge badge-gold">Lead form</span>}
                  {contact.source === "manual" && <span className="badge badge-blue">Manual entry</span>}
                  {contact.category && <span className="badge badge-blue">{contact.category}</span>}
                  {contact.company && <span className="badge">{contact.company}</span>}
                  {contact.budget > 0 && (
                    <span className="badge badge-green">
                      Budget ₹{contact.budget.toLocaleString("en-IN")}
                    </span>
                  )}
                </div>
              )}
              <p>{contact.message}</p>

              <div className="enquiry-actions">
                <select
                  value={contact.status}
                  onChange={(e) =>
                    dispatch(updateContactStatus({ id: contact._id, status: e.target.value }))
                  }
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>
                <a
                  href={`mailto:${contact.email}?subject=${encodeURIComponent(`Re: ${contact.subject}`)}`}
                  className="btn btn-outline btn-sm"
                >
                  Reply by email
                </a>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() => {
                    if (window.confirm("Delete this enquiry?")) dispatch(deleteContact(contact._id));
                  }}
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </>
  );
}
