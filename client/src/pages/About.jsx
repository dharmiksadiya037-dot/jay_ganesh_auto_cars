import { Link } from "react-router-dom";

export default function About() {
  return (
    <>
      <section className="about-hero">
        <div className="container">
          <span className="eyebrow">Our Story</span>
          <h1>Driven by trust since 2009</h1>
          <p>
            Jay Ganesh Auto Cars started as a small family-owned dealership in Rajkot. Fifteen years
            and 1,500+ happy customers later, we are one of the city’s most trusted names for new and
            pre-owned cars.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container about-grid">
          <div>
            <span className="eyebrow">What we stand for</span>
            <h2>Honest cars. Honest prices. Honest people.</h2>
            <p className="muted">
              Buying a car is a big decision. We believe you deserve complete transparency — from the
              inspection report to the final invoice. Every car on our floor is verified, every price is
              fair, and every promise is kept.
            </p>
            <p className="muted">
              Whether it is your first car, a family upgrade or an exchange, our team handles the entire
              journey: selection, finance, insurance, RC transfer and delivery.
            </p>
            <Link to="/cars" className="btn btn-primary">Explore our inventory</Link>
          </div>

          <div className="about-stats">
            <div><strong>1,500+</strong><span>Cars delivered</span></div>
            <div><strong>15+</strong><span>Years in business</span></div>
            <div><strong>150</strong><span>Point inspection</span></div>
            <div><strong>4.8★</strong><span>Average rating</span></div>
          </div>
        </div>
      </section>

      <section className="section section-muted">
        <div className="container">
          <div className="section-head centered">
            <span className="eyebrow">Our Process</span>
            <h2>From browsing to driving in four steps</h2>
          </div>
          <div className="steps">
            <article className="step">
              <span className="step-num">01</span>
              <h3>Browse & shortlist</h3>
              <p>Explore verified inventory with real photos, specs and transparent pricing.</p>
            </article>
            <article className="step">
              <span className="step-num">02</span>
              <h3>Book a test drive</h3>
              <p>Pick a car and slot online. We bring it to your doorstep, free of charge.</p>
            </article>
            <article className="step">
              <span className="step-num">03</span>
              <h3>Finance & paperwork</h3>
              <p>We arrange loans, insurance and RC transfer with zero hidden charges.</p>
            </article>
            <article className="step">
              <span className="step-num">04</span>
              <h3>Drive home</h3>
              <p>Get a thorough handover, free first service and a dedicated relationship manager.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-inner">
          <div>
            <span className="eyebrow">Visit us</span>
            <h2>Come see the cars in person.</h2>
            <p>Opp. Hotel Krishna Park, Rajkot - 360003. Open Mon–Sat, 9:30 AM – 8:00 PM.</p>
          </div>
          <div className="cta-actions">
            <Link to="/contact" className="btn btn-primary">Get directions</Link>
            <a href="tel:+917874433410" className="btn btn-outline">Call us</a>
          </div>
        </div>
      </section>
    </>
  );
}
