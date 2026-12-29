import { Link } from "react-router-dom";
import { HeartPulse } from "lucide-react";

function Footer() {
  return (
    <footer className="footer" id="about">
      <Link to="/" className="brand">
        <span className="brand-icon">
          <HeartPulse size={21} />
        </span>
        <span>
          Medi<span className="brand-accent">Queue</span>
        </span>
      </Link>
      <p>Making every hospital visit a little easier.</p>
      <div className="footer-meta">
        <span className="footer-credit">
          Designed &amp; Developed with care by <strong>Leena Mandloi</strong> ❤️
        </span>
        <span className="copyright">© 2026 MediQueue. All rights reserved.</span>
      </div>
    </footer>
  );
}

export default Footer;
