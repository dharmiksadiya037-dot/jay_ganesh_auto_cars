import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { fetchCars, fetchFilterMeta, deleteCar, clearCarMessage } from "../../features/cars/carsSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { formatPrice, formatKm, FALLBACK_CAR_IMAGE } from "../../utils/format.js";

const EMPTY_FILTERS = { category: "", brand: "", status: "" };

export default function AdminCars() {
  const dispatch = useDispatch();
  const { items, total, loading, error, success, filterMeta } = useSelector((state) => state.cars);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  useEffect(() => {
    dispatch(fetchCars({ limit: 48, sort: "newest" }));
    dispatch(fetchFilterMeta());
    dispatch(clearCarMessage());
  }, [dispatch]);

  const fetchInventory = (searchText = search, nextFilters = filters) => {
    const params = { limit: 48, sort: "newest" };
    if (searchText.trim()) params.search = searchText.trim();
    if (nextFilters.category) params.category = nextFilters.category;
    if (nextFilters.brand) params.brand = nextFilters.brand;
    if (nextFilters.status) params.status = nextFilters.status;
    dispatch(fetchCars(params));
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchInventory();
  };

  const handleFilterChange = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next);
    fetchInventory(search, next);
  };

  const resetAll = () => {
    setSearch("");
    setFilters(EMPTY_FILTERS);
    dispatch(fetchCars({ limit: 48, sort: "newest" }));
  };

  const hasFilters = Boolean(search.trim() || filters.category || filters.brand || filters.status);

  const handleDelete = (car) => {
    if (window.confirm(`Delete "${car.title}"? This cannot be undone.`)) {
      dispatch(deleteCar(car._id));
    }
  };

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">Inventory</span>
          <h1>Cars</h1>
          <p className="muted">{total} cars in the system</p>
        </div>
        <Link to="/admin/cars/new" className="btn btn-primary">+ Add car</Link>
      </div>

      <Message type="success" onClose={() => dispatch(clearCarMessage())}>{success}</Message>
      <Message type="error" onClose={() => dispatch(clearCarMessage())}>{error}</Message>

      <div className="panel">
        <form className="toolbar" onSubmit={handleSearch}>
          <input
            type="search"
            placeholder="Search by title, company or model…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            value={filters.category}
            onChange={(e) => handleFilterChange("category", e.target.value)}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {(filterMeta.categories || []).map((category) => (
              <option key={category} value={category}>{category}</option>
            ))}
          </select>
          <select
            value={filters.brand}
            onChange={(e) => handleFilterChange("brand", e.target.value)}
            aria-label="Filter by company"
          >
            <option value="">All companies</option>
            {filterMeta.brands.map((brand) => (
              <option key={brand} value={brand}>{brand}</option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange("status", e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">Any status</option>
            <option value="available">Available</option>
            <option value="reserved">Reserved</option>
            <option value="sold">Sold</option>
          </select>
          <button type="submit" className="btn btn-outline btn-sm">Search</button>
          {hasFilters && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetAll}>
              Clear
            </button>
          )}
        </form>

        {loading ? (
          <Loader label="Loading cars…" />
        ) : items.length === 0 ? (
          <div className="empty-state">
            <h3>No cars found</h3>
            <p>Add your first car to get started.</p>
            <Link to="/admin/cars/new" className="btn btn-primary">Add car</Link>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Car</th>
                  <th>Price</th>
                  <th>Specs</th>
                  <th>Status</th>
                  <th className="actions-col">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((car) => (
                  <tr key={car._id}>
                    <td>
                      <div className="table-car">
                        <img src={car.images?.[0] || FALLBACK_CAR_IMAGE} alt="" />
                        <div>
                          <strong>{car.title}</strong>
                          <small>
                            {car.condition} · {car.category || "Uncategorised"} · {car.year} · {car.brand}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td>{formatPrice(car.price)}</td>
                    <td>
                      <small>{car.fuelType} · {car.transmission}</small>
                      <small>{formatKm(car.kmDriven)}</small>
                    </td>
                    <td>
                      <StatusBadge status={car.status} />
                      {car.featured && <span className="badge badge-gold table-badge">Featured</span>}
                    </td>
                    <td>
                      <div className="row-actions">
                        <Link to={`/cars/${car._id}`} className="btn btn-ghost btn-sm">View</Link>
                        <Link to={`/admin/cars/${car._id}/edit`} className="btn btn-outline btn-sm">Edit</Link>
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => handleDelete(car)}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
