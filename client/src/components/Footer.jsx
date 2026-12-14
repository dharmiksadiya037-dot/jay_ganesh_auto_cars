import { Link } from "react-router-dom";
import Logo from "./Logo.jsx";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div>
          <Link to="/" className="brand brand-footer">
            <Logo />
          </Link>
          <p className="footer-copy">
            Trusted since 2009. Quality new &amp; pre-owned cars, transparent pricing and hassle-free
            documentation — all under one roof.
          </p>
        </div>

        <div>
          <h4>Quick Links</h4>
          <ul className="footer-list">
            <li><Link to="/cars">Browse Inventory</Link></li>
            <li><Link to="/sell-your-car">Sell Your Car</Link></li>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/contact">Contact</Link></li>
            <li><Link to="/dashboard">My Bookings</Link></li>
          </ul>
        </div>

        <div>
          <h4>Contact</h4>
          <ul className="footer-list">
            <li>Opp. Hotel Krishna Park, Rajkot - 360003</li>
            <li><a href="tel:+917874433410">Sales Helpline: +91 78744 33410</a></li>
            <li><a href="mailto:sales@jayganeshautocars.com">sales@jayganeshautocars.com</a></li>
            <li>Mon–Sat: 9:30 AM – 8:00 PM</li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container footer-bottom-inner">
          <span>© {new Date().getFullYear()} Jay Ganesh Auto Cars. All rights reserved.</span>
          <span>Buy • Sell • Exchange • Finance</span>
        </div>
      </div>
    </footer>
  );
}
