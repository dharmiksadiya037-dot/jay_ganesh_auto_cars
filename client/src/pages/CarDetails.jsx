import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchCarById, clearCurrentCar } from "../features/cars/carsSlice.js";
import { createBooking, clearBookingMessage } from "../features/bookings/bookingsSlice.js";
import Loader from "../components/Loader.jsx";
import Message from "../components/Message.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { formatPrice, formatKm, formatDate, formatMoney, FALLBACK_CAR_IMAGE } from "../utils/format.js";
import { SALES_PHONE, SALES_PHONE_TEL, whatsappUrl } from "../utils/contact.js";

const today = new Date().toISOString().split("T")[0];

export default function CarDetails() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const { current: car, loading, error } = useSelector((state) => state.cars);
  const { user, token } = useSelector((state) => state.auth);
  const { saving, error: bookingError, success: bookingSuccess } = useSelector((state) => state.bookings);

  const [activeImage, setActiveImage] = useState(0);
  const [downPayment, setDownPayment] = useState(20);
  const [tenure, setTenure] = useState(60);
  const [interest, setInterest] = useState(9.5);
  const [shareNote, setShareNote] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    type: "test-drive",
    preferredDate: "",
    message: "",
  });

  useEffect(() => {
    dispatch(clearBookingMessage());
    dispatch(fetchCarById(id));
    return () => {
      dispatch(clearCurrentCar());
      dispatch(clearBookingMessage());
    };
  }, [dispatch, id]);

  useEffect(() => {
    if (car) setActiveImage(0);
  }, [car]);

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || "",
        phone: prev.phone || user.phone || "",
        email: prev.email || user.email || "",
      }));
    }
  }, [user]);

  useEffect(() => {
    if (!shareNote) return undefined;
    const timer = setTimeout(() => setShareNote(""), 2400);
    return () => clearTimeout(timer);
  }, [shareNote]);

  const setField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(clearBookingMessage());
    const payload = { car: car._id, ...form };
    if (!payload.preferredDate) delete payload.preferredDate;
    dispatch(createBooking(payload));
  };

  if (loading) {
    return (
      <section className="section">
        <div className="container"><Loader label="Loading car details…" /></div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="section">
        <div className="container">
          <Message type="error">{error}</Message>
          <Link to="/cars" className="btn btn-outline">← Back to inventory</Link>
        </div>
      </section>
    );
  }

  if (!car) return null;

  const images = car.images?.length ? car.images : [FALLBACK_CAR_IMAGE];
  const price = Number(car.price) || 0;
  const downAmount = Math.round((price * downPayment) / 100);
  const loanAmount = Math.max(0, price - downAmount);
  const monthlyRate = interest / 1200;
  const compounding = Math.pow(1 + monthlyRate, tenure);
  const emi =
    loanAmount && monthlyRate
      ? Math.round((loanAmount * monthlyRate * compounding) / (compounding - 1))
      : 0;
  const totalPayable = emi * tenure;
  const totalInterest = Math.max(0, totalPayable - loanAmount);
  const carUrl = window.location.href;
  const carEnquiry = `Hi, I'm interested in the ${car.title} (${car.year}) listed at ${formatPrice(
    price
  )}. ${carUrl}`;
  const financeEnquiry = `Hi, I'd like a finance offer for the ${car.title} (${formatPrice(
    price
  )}). Down payment ${downPayment}% (${formatMoney(
    downAmount
  )}), tenure ${tenure} months. ${carUrl}`;

  const handleShare = async () => {
    const shareData = {
      title: car.title,
      text: `${car.title} — ${formatPrice(price)} at Jay Ganesh Auto Cars`,
      url: carUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(carUrl);
      setShareNote("Link copied");
    } catch (error) {
      if (error?.name !== "AbortError") setShareNote("Could not share this link");
    }
  };

  return (
    <section className="section">
      <div className="container">
        <nav className="breadcrumb">
          <Link to="/">Home</Link> <span>/</span> <Link to="/cars">Inventory</Link>
          {car.category && (
            <>
              <span>/</span>
              <Link to={`/cars?category=${encodeURIComponent(car.category)}`}>{car.category}</Link>
            </>
          )}
          <span>/</span>
          <span>{car.title}</span>
        </nav>

        <div className="details-layout">
          <div className="details-main">
            <div className="gallery">
              <div className="gallery-main">
                <img src={images[activeImage]} alt={car.title} />
                <span className={`badge ${car.condition === "New" ? "badge-green" : "badge-blue"}`}>
                  {car.condition}
                </span>
              </div>
              {images.length > 1 && (
                <div className="gallery-thumbs">
                  {images.map((src, index) => (
                    <button
                      key={`${src}-${index}`}
                      type="button"
                      className={index === activeImage ? "active" : ""}
                      onClick={() => setActiveImage(index)}
                    >
                      <img src={src} alt={`${car.title} view ${index + 1}`} />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="details-head">
              <div>
                <span className="car-brand">
                  {car.brand}{car.category ? ` · ${car.category}` : ""}
                </span>
                <h1>{car.title}</h1>
                <p className="muted">{car.model} · {car.year} · {car.color || "—"}</p>
              </div>
              <div className="details-price">
                <strong>{formatPrice(car.price)}</strong>
                <StatusBadge status={car.status} />
                <div className="details-actions">
                  <button type="button" className="btn btn-outline btn-sm" onClick={handleShare}>
                    Share
                  </button>
                  <a
                    className="btn btn-whatsapp btn-sm"
                    href={whatsappUrl(carEnquiry)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    WhatsApp
                  </a>
                </div>
                {shareNote && <small className="share-note">{shareNote}</small>}
              </div>
            </div>

            <div className="spec-grid">
              <div><span>Category</span><strong>{car.category || "—"}</strong></div>
              <div><span>Year</span><strong>{car.year}</strong></div>
              <div><span>Fuel</span><strong>{car.fuelType}</strong></div>
              <div><span>Transmission</span><strong>{car.transmission}</strong></div>
              <div><span>KM Driven</span><strong>{formatKm(car.kmDriven)}</strong></div>
              <div><span>Owners</span><strong>{car.owners}</strong></div>
              <div><span>Seats</span><strong>{car.seats}</strong></div>
              <div><span>Registration</span><strong>{car.registrationNumber || "—"}</strong></div>
              <div><span>Listed</span><strong>{formatDate(car.createdAt)}</strong></div>
            </div>

            <div className="details-block">
              <h2>Description</h2>
              <p>{car.description || "No description provided for this car yet."}</p>
            </div>

            {car.features?.length > 0 && (
              <div className="details-block">
                <h2>Features</h2>
                <ul className="feature-list">
                  {car.features.map((feature) => (
                    <li key={feature}>✓ {feature}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="details-block">
              <div className="emi-card">
                <div className="emi-head">
                  <div>
                    <span className="eyebrow">Finance</span>
                    <h2>EMI calculator</h2>
                    <p className="muted">
                      Estimate your monthly payment. Final rate and tenure depend on the lender.
                    </p>
                  </div>
                  <div className="emi-result">
                    <span>Monthly EMI</span>
                    <strong>{formatMoney(emi)}</strong>
                    <small>for {tenure} months</small>
                  </div>
                </div>

                <div className="emi-grid">
                  <label className="emi-field">
                    <span>
                      Down payment
                      <strong>
                        {downPayment}% · {formatMoney(downAmount)}
                      </strong>
                    </span>
                    <input
                      type="range"
                      min="10"
                      max="60"
                      step="5"
                      value={downPayment}
                      onChange={(e) => setDownPayment(Number(e.target.value))}
                    />
                  </label>
                  <label className="emi-field">
                    <span>
                      Tenure
                      <strong>{tenure} months</strong>
                    </span>
                    <input
                      type="range"
                      min="12"
                      max="84"
                      step="6"
                      value={tenure}
                      onChange={(e) => setTenure(Number(e.target.value))}
                    />
                  </label>
                  <label className="emi-field">
                    <span>
                      Interest rate
                      <strong>{interest}% p.a.</strong>
                    </span>
                    <input
                      type="range"
                      min="8"
                      max="14"
                      step="0.25"
                      value={interest}
                      onChange={(e) => setInterest(Number(e.target.value))}
                    />
                  </label>
                </div>

                <div className="emi-summary">
                  <div>
                    <span>Loan amount</span>
                    <strong>{formatMoney(loanAmount)}</strong>
                  </div>
                  <div>
                    <span>Total interest</span>
                    <strong>{formatMoney(totalInterest)}</strong>
                  </div>
                  <div>
                    <span>Total payable</span>
                    <strong>{formatMoney(totalPayable)}</strong>
                  </div>
                </div>

                <a
                  className="btn btn-primary btn-sm"
                  href={whatsappUrl(financeEnquiry)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Get a finance offer
                </a>
              </div>
            </div>
          </div>

          <aside className="booking-card">
            <h2>Book a test drive</h2>
            <p className="muted">Fill in your details and our team will confirm a slot.</p>

            {!token ? (
              <div className="booking-login">
                <p>Please log in to book a test drive or send an enquiry.</p>
                <Link to="/login" state={{ from: `/cars/${car._id}` }} className="btn btn-primary btn-block">
                  Login to continue
                </Link>
                <Link to="/register" className="btn btn-outline btn-block">Create an account</Link>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="form">
                <Message type="success" onClose={() => dispatch(clearBookingMessage())}>
                  {bookingSuccess}
                </Message>
                <Message type="error" onClose={() => dispatch(clearBookingMessage())}>
                  {bookingError}
                </Message>

                <div className="form-row">
                  <label>Full name</label>
                  <input value={form.fullName} onChange={setField("fullName")} required />
                </div>
                <div className="form-row">
                  <label>Phone</label>
                  <input
                    value={form.phone}
                    onChange={setField("phone")}
                    placeholder="+91 98765 43210"
                    required
                  />
                </div>
                <div className="form-row">
                  <label>Email</label>
                  <input type="email" value={form.email} onChange={setField("email")} required />
                </div>
                <div className="form-row">
                  <label>I want to</label>
                  <select value={form.type} onChange={setField("type")}>
                    <option value="test-drive">Book a test drive</option>
                    <option value="inquiry">Ask about this car</option>
                  </select>
                </div>
                <div className="form-row">
                  <label>Preferred date (optional)</label>
                  <input type="date" min={today} value={form.preferredDate} onChange={setField("preferredDate")} />
                </div>
                <div className="form-row">
                  <label>Message (optional)</label>
                  <textarea rows="3" value={form.message} onChange={setField("message")} placeholder="Any questions?" />
                </div>

                <button type="submit" className="btn btn-primary btn-block" disabled={saving || car.status === "sold"}>
                  {car.status === "sold" ? "This car is sold" : saving ? "Submitting…" : "Submit request"}
                </button>
                <p className="form-note">No payment required. Our team will call to confirm.</p>
              </form>
            )}

            <div className="booking-help">
              <span>Need help right away?</span>
              <a href={`tel:${SALES_PHONE_TEL}`}>📞 {SALES_PHONE}</a>
              <a
                href={whatsappUrl(carEnquiry)}
                target="_blank"
                rel="noopener noreferrer"
                className="booking-help-wa"
              >
                💬 Chat on WhatsApp
              </a>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
