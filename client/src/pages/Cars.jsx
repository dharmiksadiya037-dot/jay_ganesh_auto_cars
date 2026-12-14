import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchCars, fetchFilterMeta } from "../features/cars/carsSlice.js";
import CarCard from "../components/CarCard.jsx";
import Loader from "../components/Loader.jsx";
import Message from "../components/Message.jsx";
import Pagination from "../components/Pagination.jsx";
import CategoryIcon from "../components/CategoryIcon.jsx";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
  { value: "year-desc", label: "Year: newest" },
  { value: "km-asc", label: "Kilometres: low to high" },
];

export default function Cars() {
  const dispatch = useDispatch();
  const [params, setParams] = useSearchParams();
  const { items, loading, error, total, page, pages, filterMeta } = useSelector((state) => state.cars);

  const [searchText, setSearchText] = useState(params.get("search") || "");
  const [price, setPrice] = useState({
    minPrice: params.get("minPrice") || "",
    maxPrice: params.get("maxPrice") || "",
  });

  const categoryStats = filterMeta.categoryStats || [];
  const companyCounts = Object.fromEntries((filterMeta.companyStats || []).map((item) => [item.name, item.count]));
  const activeCategory = params.get("category") || "";
  const activeCategoryStats = categoryStats.find((item) => item.name === activeCategory);
  const totalActiveCars = categoryStats.reduce((sum, item) => sum + item.count, 0);
  const browseCategories =
    categoryStats.length > 0
      ? categoryStats
      : (filterMeta.categories || []).map((name) => ({ name, count: 0, companies: [] }));

  useEffect(() => {
    dispatch(fetchFilterMeta());
  }, [dispatch]);

  useEffect(() => {
    const query = Object.fromEntries(params.entries());
    dispatch(fetchCars(query));
    setSearchText(params.get("search") || "");
  }, [dispatch, params]);

  const updateParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value === "" || value === undefined || value === null) next.delete(key);
    else next.set(key, value);
    next.delete("page");
    setParams(next);
  };

  const applySearch = (e) => {
    e.preventDefault();
    updateParam("search", searchText.trim());
  };

  const applyPrice = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    if (price.minPrice) next.set("minPrice", price.minPrice);
    else next.delete("minPrice");
    if (price.maxPrice) next.set("maxPrice", price.maxPrice);
    else next.delete("maxPrice");
    next.delete("page");
    setParams(next);
  };

  const resetFilters = () => {
    setParams(new URLSearchParams());
    setPrice({ minPrice: "", maxPrice: "" });
    setSearchText("");
  };

  const goToPage = (n) => {
    const next = new URLSearchParams(params);
    next.set("page", String(n));
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const activeFilters = [
    "category",
    "brand",
    "fuelType",
    "condition",
    "transmission",
    "search",
    "minPrice",
    "maxPrice",
  ].filter((key) => params.get(key)).length;

  return (
    <section className="section">
      <div className="container">
        <div className="page-head">
          <div>
            <span className="eyebrow">Inventory</span>
            <h1>{activeCategory ? `${activeCategory} cars` : "Find your perfect car"}</h1>
            <p className="muted">
              {loading ? "Searching…" : `${total} cars available`}
              {activeCategory ? ` in ${activeCategory}` : ""}
              {params.get("brand") ? ` · ${params.get("brand")}` : ""}
            </p>
          </div>
          <div className="page-head-actions">
            <label className="inline-field">
              <span>Sort by</span>
              <select value={params.get("sort") || "newest"} onChange={(e) => updateParam("sort", e.target.value)}>
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="quick-cats" role="group" aria-label="Browse inventory by category">
          <button
            type="button"
            className={`quick-cat${activeCategory ? "" : " is-active"}`}
            onClick={() => updateParam("category", "")}
          >
            All cars
            <span className="chip-count">{totalActiveCars || total}</span>
          </button>
          {browseCategories.map((category) => (
            <button
              key={category.name}
              type="button"
              className={`quick-cat${activeCategory === category.name ? " is-active" : ""}`}
              onClick={() => updateParam("category", category.name)}
            >
              <CategoryIcon category={category.name} className="quick-cat-icon" />
              {category.name}
              {category.count > 0 && <span className="chip-count">{category.count}</span>}
            </button>
          ))}
        </div>

        {activeCategoryStats && activeCategoryStats.companies.length > 0 && (
          <div className="company-filter-row">
            <span className="company-filter-label">Companies in {activeCategoryStats.name}</span>
            <div className="brand-chips">
              {activeCategoryStats.companies.map((company) => (
                <button
                  key={company.name}
                  type="button"
                  className={`brand-chip${params.get("brand") === company.name ? " is-active" : ""}`}
                  onClick={() =>
                    updateParam("brand", params.get("brand") === company.name ? "" : company.name)
                  }
                >
                  {company.name}
                  <span className="chip-count">{company.count}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="inventory-layout">
          <aside className="filters">
            <div className="filters-head">
              <h2>Filters</h2>
              {activeFilters > 0 && (
                <button type="button" className="link-btn" onClick={resetFilters}>Clear all</button>
              )}
            </div>

            <form onSubmit={applySearch} className="filter-group">
              <label htmlFor="car-search">Search</label>
              <div className="input-row">
                <input
                  id="car-search"
                  type="search"
                  placeholder="Swift, Creta, SUV…"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">Go</button>
              </div>
            </form>

            <div className="filter-group">
              <label htmlFor="category">Category</label>
              <select id="category" value={activeCategory} onChange={(e) => updateParam("category", e.target.value)}>
                <option value="">All categories</option>
                {browseCategories.map((category) => (
                  <option key={category.name} value={category.name}>
                    {category.name}{category.count > 0 ? ` (${category.count})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="brand">Company</label>
              <select id="brand" value={params.get("brand") || ""} onChange={(e) => updateParam("brand", e.target.value)}>
                <option value="">All companies</option>
                {filterMeta.brands.map((brand) => (
                  <option key={brand} value={brand}>
                    {brand}{companyCounts[brand] ? ` (${companyCounts[brand]})` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="condition">Condition</label>
              <select id="condition" value={params.get("condition") || ""} onChange={(e) => updateParam("condition", e.target.value)}>
                <option value="">Any condition</option>
                <option value="New">New</option>
                <option value="Used">Used</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="fuelType">Fuel type</label>
              <select id="fuelType" value={params.get("fuelType") || ""} onChange={(e) => updateParam("fuelType", e.target.value)}>
                <option value="">Any fuel</option>
                {filterMeta.fuelTypes.map((fuel) => (
                  <option key={fuel} value={fuel}>{fuel}</option>
                ))}
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="transmission">Transmission</label>
              <select id="transmission" value={params.get("transmission") || ""} onChange={(e) => updateParam("transmission", e.target.value)}>
                <option value="">Any transmission</option>
                {filterMeta.transmissions.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <form onSubmit={applyPrice} className="filter-group">
              <label>Price range (₹)</label>
              <div className="input-row">
                <input
                  type="number"
                  placeholder="Min"
                  min="0"
                  value={price.minPrice}
                  onChange={(e) => setPrice((p) => ({ ...p, minPrice: e.target.value }))}
                />
                <input
                  type="number"
                  placeholder="Max"
                  min="0"
                  value={price.maxPrice}
                  onChange={(e) => setPrice((p) => ({ ...p, maxPrice: e.target.value }))}
                />
              </div>
              {filterMeta.maxPrice > 0 && (
                <small className="muted">
                  Inventory range: ₹{filterMeta.minPrice.toLocaleString("en-IN")} – ₹
                  {filterMeta.maxPrice.toLocaleString("en-IN")}
                </small>
              )}
              <button type="submit" className="btn btn-outline btn-sm">Apply price</button>
            </form>

            <button type="button" className="btn btn-ghost btn-block" onClick={resetFilters}>
              Reset filters
            </button>
          </aside>

          <div className="inventory-results">
            {error && <Message type="error">{error}</Message>}

            {loading ? (
              <Loader label="Loading inventory…" />
            ) : items.length === 0 ? (
              <div className="empty-state">
                <h3>No cars match your filters</h3>
                <p>Try a different category, company, price range or keyword.</p>
                <button type="button" className="btn btn-primary" onClick={resetFilters}>
                  Clear filters
                </button>
              </div>
            ) : (
              <>
                <div className="car-grid car-grid-inventory">
                  {items.map((car) => (
                    <CarCard key={car._id} car={car} />
                  ))}
                </div>
                <Pagination page={page} pages={pages} onPageChange={goToPage} />
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
