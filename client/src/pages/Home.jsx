import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchCars, fetchFilterMeta } from "../features/cars/carsSlice.js";
import CarCard from "../components/CarCard.jsx";
import Loader from "../components/Loader.jsx";
import Message from "../components/Message.jsx";
import CategoryIcon from "../components/CategoryIcon.jsx";
import LeadForm from "../components/LeadForm.jsx";
import { CAR_CATEGORIES } from "../utils/carOptions.js";

export default function Home() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, loading, error, filterMeta } = useSelector((state) => state.cars);
  const [query, setQuery] = useState("");
  const [leadCategory, setLeadCategory] = useState("");

  const categoryStats = filterMeta.categoryStats || [];
  const statsByName = Object.fromEntries(categoryStats.map((item) => [item.name, item]));
  const categoryCards = CAR_CATEGORIES.map((category) => {
    const stats = statsByName[category.value];
    return {
      name: category.value,
      blurb: category.blurb,
      count: stats?.count || 0,
      companies: stats?.companies || [],
    };
  });

  useEffect(() => {
    dispatch(fetchCars({ featured: "true", limit: 6 }));
    dispatch(fetchFilterMeta());
  }, [dispatch]);

  const handleSearch = (e) => {
    e.preventDefault();
    navigate(query.trim() ? `/cars?search=${encodeURIComponent(query.trim())}` : "/cars");
  };

  return (
    <>
      <section className="hero">
        <div className="hero-overlay" />
        <div className="container hero-content">
          <span className="eyebrow">Trusted since 2009 · Rajkot</span>
          <h1>
            Find Your Next Car at
            <br />
            <span className="accent">Jay Ganesh Auto Cars</span>
          </h1>
          <p className="hero-sub">
            Hand-picked new and pre-owned cars, transparent pricing, easy finance and
            paperwork handled for you — from test drive to delivery.
          </p>

          <form className="hero-search" onSubmit={handleSearch}>
            <input
              type="search"
              placeholder="Search by brand, model or keyword…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search cars"
            />
            <button type="submit" className="btn btn-primary">Search Cars</button>
          </form>

          <div className="hero-actions">
            <Link to="/cars" className="btn btn-primary">Browse Inventory</Link>
            <Link to="/contact" className="btn btn-outline">Talk to Us</Link>
          </div>

          <div className="hero-stats">
            <div><strong>1,500+</strong><span>Cars Sold</span></div>
            <div><strong>15+</strong><span>Years Experience</span></div>
            <div><strong>4.8★</strong><span>Customer Rating</span></div>
            <div><strong>100%</strong><span>Verified Cars</span></div>
          </div>
        </div>
      </section>

      <section className="section category-section">
        <div className="container">
          <div className="section-head centered">
            <span className="eyebrow">Browse by category</span>
            <h2>Pick a body style, then choose your company</h2>
          </div>
          <div className="category-grid">
            {categoryCards.map((category) => {
              const cardContent = (
                <>
                  <span className="category-icon">
                    <CategoryIcon category={category.name} />
                  </span>
                  <div className="category-info">
                    <strong>{category.name}</strong>
                    <small>{category.blurb}</small>
                  </div>
                  <span className="category-count">
                    {category.count > 0
                      ? `${category.count} ${category.count === 1 ? "car" : "cars"}`
                      : "Coming soon"}
                  </span>
                  <div className="category-companies">
                    {category.count > 0 ? (
                      <>
                        {category.companies.slice(0, 3).map((company) => (
                          <span key={company.name}>{company.name} ({company.count})</span>
                        ))}
                        {category.companies.length > 3 && (
                          <span>+{category.companies.length - 3} more</span>
                        )}
                      </>
                    ) : (
                      <span>Request this category</span>
                    )}
                  </div>
                  <span className={`category-cta${category.count > 0 ? "" : " is-muted"}`}>
                    {category.count > 0 ? "View cars →" : "Request callback →"}
                  </span>
                </>
              );

              return category.count > 0 ? (
                <Link
                  key={category.name}
                  to={`/cars?category=${encodeURIComponent(category.name)}`}
                  className="category-card"
                >
                  {cardContent}
                </Link>
              ) : (
                <a
                  key={category.name}
                  href="#lead-form"
                  className="category-card is-empty"
                  onClick={() => setLeadCategory(category.name)}
                >
                  {cardContent}
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {filterMeta.brands.length > 0 && (
        <section className="brand-strip">
          <div className="container">
            <span className="brand-strip-label">Popular companies</span>
            <div className="brand-chips">
              {((filterMeta.companyStats || []).length > 0
                ? filterMeta.companyStats
                : filterMeta.brands.map((name) => ({ name, count: 0 }))
              ).map((company) => (
                <Link
                  key={company.name}
                  to={`/cars?brand=${encodeURIComponent(company.name)}`}
                  className="brand-chip"
                >
                  {company.name}
                  {company.count > 0 && <span className="chip-count">{company.count}</span>}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <LeadForm defaultCategory={leadCategory} companies={filterMeta.brands} />

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <span className="eyebrow">Featured Collection</span>
              <h2>Handpicked cars ready to drive home</h2>
            </div>
            <Link to="/cars" className="btn btn-outline btn-sm">View all cars →</Link>
          </div>

          {loading ? (
            <Loader label="Loading featured cars…" />
          ) : error ? (
            <Message type="error">{error}</Message>
          ) : items.length === 0 ? (
            <Message type="info">No featured cars yet. Browse the full inventory instead.</Message>
          ) : (
            <div className="car-grid">
              {items.map((car) => (
                <CarCard key={car._id} car={car} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section section-muted">
        <div className="container">
          <div className="section-head centered">
            <span className="eyebrow">Why Jay Ganesh</span>
            <h2>Buying a car should feel simple</h2>
          </div>
          <div className="feature-grid">
            <article className="feature-card">
              <span className="feature-icon">✓</span>
              <h3>Verified Inventory</h3>
              <p>Every car passes a 150-point inspection with verified service and accident history.</p>
            </article>
            <article className="feature-card">
              <span className="feature-icon">₹</span>
              <h3>Transparent Pricing</h3>
              <p>No hidden charges. The price you see is backed by real market data.</p>
            </article>
            <article className="feature-card">
              <span className="feature-icon">📄</span>
              <h3>Paperwork Handled</h3>
              <p>RC transfer, insurance and loan documentation managed end-to-end by our team.</p>
            </article>
            <article className="feature-card">
              <span className="feature-icon">🔧</span>
              <h3>After-Sales Support</h3>
              <p>Free first service and a dedicated relationship manager for every buyer.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="cta-band">
        <div className="container cta-inner">
          <div>
            <span className="eyebrow">Ready for a test drive?</span>
            <h2>Book a test drive in under a minute.</h2>
            <p>Pick a car, choose a slot and we will bring it to your doorstep.</p>
          </div>
          <div className="cta-actions">
            <Link to="/cars" className="btn btn-primary">Book Test Drive</Link>
            <Link to="/sell-your-car" className="btn btn-outline">Sell Your Car</Link>
            <a href="tel:+917874433410" className="btn btn-outline">Call +91 78744 33410</a>
          </div>
        </div>
      </section>
    </>
  );
}
