import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
  fetchCarById,
  createCar,
  updateCar,
  uploadImages,
  clearCarMessage,
} from "../../features/cars/carsSlice.js";
import Loader from "../../components/Loader.jsx";
import Message from "../../components/Message.jsx";
import { CAR_CATEGORIES } from "../../utils/carOptions.js";
import { clearInventoryCar, fetchInventoryCar } from "../../features/inventory/inventorySlice.js";

const currentYear = new Date().getFullYear();

const emptyForm = {
  title: "",
  brand: "",
  category: "SUV",
  model: "",
  year: currentYear,
  price: "",
  condition: "Used",
  fuelType: "Petrol",
  transmission: "Manual",
  kmDriven: "",
  color: "",
  seats: 5,
  owners: 1,
  registrationNumber: "",
  status: "available",
  featured: false,
  stockNumber: "",
  purchasePrice: "",
  purchaseDate: "",
  vendor: "",
  soldPrice: "",
  soldDate: "",
  description: "",
  features: "",
  images: "",
};

export default function CarForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { current, loading, saving, error } = useSelector((state) => state.cars);
  const stockCar = useSelector((state) => state.inventory.current);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    dispatch(clearCarMessage());
    if (isEdit) {
      dispatch(fetchCarById(id));
      dispatch(fetchInventoryCar(id));
    }
    return () => dispatch(clearInventoryCar());
  }, [dispatch, id, isEdit]);

  useEffect(() => {
    if (isEdit && current?._id === id) {
      setForm({
        title: current.title || "",
        brand: current.brand || "",
        category: current.category || "SUV",
        model: current.model || "",
        year: current.year || currentYear,
        price: current.price ?? "",
        condition: current.condition || "Used",
        fuelType: current.fuelType || "Petrol",
        transmission: current.transmission || "Manual",
        kmDriven: current.kmDriven ?? "",
        color: current.color || "",
        seats: current.seats ?? 5,
        owners: current.owners ?? 1,
        registrationNumber: current.registrationNumber || "",
        status: current.status || "available",
        featured: Boolean(current.featured),
        description: current.description || "",
        features: (current.features || []).join(", "),
        images: (current.images || []).join("\n"),
      });
    }
  }, [current, id, isEdit]);

  // Inventory fields are select:false on the public car endpoint, so load them
  // from the admin inventory endpoint when editing.
  useEffect(() => {
    if (isEdit && stockCar?._id === id) {
      setForm((prev) => ({
        ...prev,
        stockNumber: stockCar.stockNumber || "",
        purchasePrice: stockCar.purchasePrice ?? "",
        purchaseDate: stockCar.purchaseDate ? String(stockCar.purchaseDate).slice(0, 10) : "",
        vendor: stockCar.vendor || "",
        soldPrice: stockCar.soldPrice ?? "",
        soldDate: stockCar.soldDate ? String(stockCar.soldDate).slice(0, 10) : "",
      }));
    }
  }, [stockCar, id, isEdit]);

  const stockLoaded = !isEdit || stockCar?._id === id;

  const setField = (key) => (e) => {
    const value = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const data = new FormData();
    files.forEach((file) => data.append("images", file));

    setUploading(true);
    try {
      const urls = await dispatch(uploadImages(data)).unwrap();
      setForm((prev) => ({
        ...prev,
        images: [prev.images, ...urls].filter(Boolean).join("\n"),
      }));
    } catch {
      // The upload error is stored in the cars slice and shown above the form.
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    dispatch(clearCarMessage());

    const payload = {
      title: form.title.trim(),
      brand: form.brand.trim(),
      category: form.category,
      model: form.model.trim(),
      year: Number(form.year),
      price: Number(form.price),
      condition: form.condition,
      fuelType: form.fuelType,
      transmission: form.transmission,
      kmDriven: Number(form.kmDriven) || 0,
      color: form.color.trim(),
      seats: Number(form.seats) || 5,
      owners: Number(form.owners) || 1,
      registrationNumber: form.registrationNumber.trim(),
      status: form.status,
      featured: form.featured,
      description: form.description.trim(),
      features: form.features.split(",").map((f) => f.trim()).filter(Boolean),
      images: form.images.split("\n").map((url) => url.trim()).filter(Boolean),
    };

    if (stockLoaded) {
      payload.stockNumber = form.stockNumber.trim();
      payload.vendor = form.vendor.trim();
      payload.purchasePrice = Number(form.purchasePrice) || 0;
      payload.purchaseDate = form.purchaseDate || null;
      payload.soldPrice = Number(form.soldPrice) || 0;
      payload.soldDate = form.soldDate || null;
    }

    const action = isEdit ? updateCar({ id, ...payload }) : createCar(payload);
    dispatch(action)
      .unwrap()
      .then(() => navigate("/admin/cars"))
      .catch(() => {});
  };

  if (isEdit && loading && !current) return <Loader label="Loading car…" />;

  return (
    <>
      <div className="admin-head">
        <div>
          <span className="eyebrow">{isEdit ? "Edit inventory" : "New inventory"}</span>
          <h1>{isEdit ? "Edit car" : "Add a car"}</h1>
          <p className="muted">Fill in the details customers will see on the listing.</p>
        </div>
        <Link to="/admin/cars" className="btn btn-outline">← Back to cars</Link>
      </div>

      <Message type="error" onClose={() => dispatch(clearCarMessage())}>{error}</Message>

      <div className="panel">
        <form onSubmit={handleSubmit} className="form">
          <div className="form-three">
            <div className="form-row">
              <label>Title *</label>
              <input value={form.title} onChange={setField("title")} required placeholder="Maruti Suzuki Swift VXi" />
            </div>
            <div className="form-row">
              <label>Company / Brand *</label>
              <input value={form.brand} onChange={setField("brand")} required placeholder="Maruti Suzuki" />
            </div>
            <div className="form-row">
              <label>Category</label>
              <select value={form.category} onChange={setField("category")}>
                {CAR_CATEGORIES.map((category) => (
                  <option key={category.value} value={category.value}>{category.value}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-three">
            <div className="form-row">
              <label>Model *</label>
              <input value={form.model} onChange={setField("model")} required placeholder="Swift" />
            </div>
            <div className="form-row">
              <label>Year *</label>
              <input type="number" min="1980" max={currentYear + 1} value={form.year} onChange={setField("year")} required />
            </div>
            <div className="form-row">
              <label>Price (₹) *</label>
              <input type="number" min="0" step="1000" value={form.price} onChange={setField("price")} required />
            </div>
          </div>

          <div className="form-three">
            <div className="form-row">
              <label>Condition</label>
              <select value={form.condition} onChange={setField("condition")}>
                <option value="Used">Used</option>
                <option value="New">New</option>
              </select>
            </div>
            <div className="form-row">
              <label>Fuel type</label>
              <select value={form.fuelType} onChange={setField("fuelType")}>
                {["Petrol", "Diesel", "CNG", "Electric", "Hybrid"].map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div className="form-row">
              <label>Transmission</label>
              <select value={form.transmission} onChange={setField("transmission")}>
                <option value="Manual">Manual</option>
                <option value="Automatic">Automatic</option>
              </select>
            </div>
          </div>

          <div className="form-three">
            <div className="form-row">
              <label>KM driven</label>
              <input type="number" min="0" value={form.kmDriven} onChange={setField("kmDriven")} />
            </div>
            <div className="form-row">
              <label>Color</label>
              <input value={form.color} onChange={setField("color")} placeholder="Solid Fire Red" />
            </div>
            <div className="form-row">
              <label>Registration no.</label>
              <input value={form.registrationNumber} onChange={setField("registrationNumber")} placeholder="GJ 01 AB 1234" />
            </div>
          </div>

          <div className="form-three">
            <div className="form-row">
              <label>Seats</label>
              <input type="number" min="2" max="9" value={form.seats} onChange={setField("seats")} />
            </div>
            <div className="form-row">
              <label>Owners</label>
              <input type="number" min="1" value={form.owners} onChange={setField("owners")} />
            </div>
            <div className="form-row">
              <label>Status</label>
              <select value={form.status} onChange={setField("status")}>
                <option value="available">Available</option>
                <option value="reserved">Reserved</option>
                <option value="sold">Sold</option>
              </select>
            </div>
          </div>

          <div className="form-section-note">
            <strong>Internal stock &amp; purchase details</strong>
            <span>Only admins can see these fields. Customers never see purchase cost or vendor.</span>
          </div>

          <div className="form-three">
            <div className="form-row">
              <label>Stock number</label>
              <input value={form.stockNumber} onChange={setField("stockNumber")} placeholder="JG-1001" />
            </div>
            <div className="form-row">
              <label>Purchase price (₹)</label>
              <input
                type="number"
                min="0"
                step="1000"
                value={form.purchasePrice}
                onChange={setField("purchasePrice")}
                placeholder="e.g. 550000"
              />
            </div>
            <div className="form-row">
              <label>Purchase date</label>
              <input type="date" value={form.purchaseDate} onChange={setField("purchaseDate")} />
            </div>
          </div>

          <div className="form-three">
            <div className="form-row">
              <label>Vendor / seller</label>
              <input value={form.vendor} onChange={setField("vendor")} placeholder="Direct purchase or dealership" />
            </div>
            <div className="form-row">
              <label>Sold price (₹)</label>
              <input
                type="number"
                min="0"
                step="1000"
                value={form.soldPrice}
                onChange={setField("soldPrice")}
                placeholder={form.status === "sold" ? "Defaults to asking price" : "Only for sold cars"}
                disabled={form.status !== "sold"}
              />
            </div>
            <div className="form-row">
              <label>Sold date</label>
              <input type="date" value={form.soldDate} onChange={setField("soldDate")} />
            </div>
          </div>

          <div className="form-row">
            <label>Description</label>
            <textarea rows="4" value={form.description} onChange={setField("description")} placeholder="Service history, condition, highlights…" />
          </div>

          <div className="form-row">
            <label>Features (comma separated)</label>
            <input value={form.features} onChange={setField("features")} placeholder="Sunroof, Apple CarPlay, Rear camera" />
          </div>

          <div className="form-row">
            <label>Image URLs (one per line)</label>
            <textarea
              rows="4"
              value={form.images}
              onChange={setField("images")}
              placeholder={"https://images.unsplash.com/photo-...\nhttps://..."}
            />
            <div className="upload-row">
              <label className={`btn btn-outline btn-sm ${uploading ? "is-disabled" : ""}`}>
                {uploading ? "Uploading…" : "Upload images"}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  hidden
                  disabled={uploading}
                  onChange={handleImageUpload}
                />
              </label>
              <small className="muted">
                JPG / PNG / WEBP / GIF, max 5 MB each (up to 8). Uploaded URLs are added above.
              </small>
            </div>
            <small className="muted">Leave blank to use the default placeholder image.</small>
          </div>

          <label className="checkbox-row">
            <input type="checkbox" checked={form.featured} onChange={setField("featured")} />
            <span>Featured car (shown on the home page)</span>
          </label>

          <div className="form-actions">
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? "Saving…" : isEdit ? "Save changes" : "Add car"}
            </button>
            <Link to="/admin/cars" className="btn btn-ghost">Cancel</Link>
          </div>
        </form>
      </div>
    </>
  );
}
