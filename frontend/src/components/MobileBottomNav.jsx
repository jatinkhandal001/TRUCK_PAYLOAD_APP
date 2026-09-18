import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { routesForRole } from "../config/navigation";

const className = ({ isActive }) => `mobile-nav-link ${isActive ? "active" : ""}`;

export default function MobileBottomNav() {
  const { user } = useAuth();
  const routes = routesForRole(user?.role);
  const bookingRoute = routes.find((route) => route.bookingCta);
  const links = routes.filter((route) => route.showInBottomNav && !route.bookingCta).slice(0, 4);

  return (
    <nav className="mobile-bottom-nav" aria-label="Quick navigation">
      {links.map((route) => { const Icon = route.icon; return <NavLink key={route.path} to={route.path} className={className}><Icon size={19}/><span>{user?.role === "driver" && route.path === "/shipments" ? "Loads" : route.label}</span></NavLink>; })}
      {bookingRoute && <NavLink to={bookingRoute.path} className="mobile-booking-cta"><bookingRoute.icon size={21}/><span>Book</span></NavLink>}
    </nav>
  );
}
