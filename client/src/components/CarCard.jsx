import { Link } from "react-router-dom";
import { formatPrice, formatKm, formatMoney, FALLBACK_CAR_IMAGE } from "../utils/format.js";

const EMI_RATE = 9.5 / 1200;
const EMI_MONTHS = 60;

export default function CarCard({ car }) {
  const image = car.images?.[0] || FALLBACK_CAR_IMAGE;
  const price = Number(car.price) || 0;
  const loan = price * 0.8;
  const factor = Math.pow(1 + EMI_RATE, EMI_MONTHS);
  const emi = loan ? Math.round((loan * EMI_RATE * factor) / (factor - 1)) : 0;

  return (
    <Link to={`/cars/${car._id}`} className="car-card">
      <div className="car-card-media">
        <img src={image} alt={car.title} loading="lazy" />
        <span className={`badge ${car.condition === "New" ? "badge-green" : "badge-blue"}`}>
          {car.condition}
        </span>
        {car.featured && <span className="badge badge-gold car-featured">Featured</span>}
        {car.status !== "available" && <span className="car-status-ribbon">{car.status}</span>}
      </div>

      <div className="car-card-body">
        <span className="car-brand">{car.brand}</span>
        <h3>{car.title}</h3>

        <div className="car-specs">
          {car.category && <span className="car-spec-category">{car.category}</span>}
          <span>{car.year}</span>
          <span>{car.fuelType}</span>
          <span>{car.transmission}</span>
          <span>{formatKm(car.kmDriven)}</span>
        </div>

        {emi > 0 && (
          <div className="car-emi">
            EMI from <strong>{formatMoney(emi)}</strong>/mo*
          </div>
        )}

        <div className="car-card-footer">
          <strong className="price">{formatPrice(car.price)}</strong>
          <span className="text-link">View details →</span>
        </div>
      </div>
    </Link>
  );
}
