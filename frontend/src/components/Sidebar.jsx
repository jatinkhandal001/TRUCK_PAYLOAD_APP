import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/Sliderbar.css";
import {
	LayoutDashboard,
	Truck,
	PlusCircle,
	MapPinned,
	Users,
	Search,
	Package,
	ClipboardPenLine,
	Menu,
	X,
} from "lucide-react";

const linkClass = ({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`;

export default function Sidebar() {
	const { user } = useAuth();
	const [isOpen, setIsOpen] = useState(false);
	const isManager = ["truck_owner", "admin", "dispatcher"].includes(user?.role);
	const isPeopleManager = ["admin", "dispatcher"].includes(user?.role);

	const close = () => setIsOpen(false);

	return (
		<>
			<button className="drawer-menu-button" type="button" onClick={() => setIsOpen(true)} aria-label="Open menu">
				<Menu size={20} />
				<span>Menu</span>
			</button>
			<div className={`sidebar-overlay ${isOpen ? "show" : ""}`} onClick={close} />
			<aside className={`sidebar ${isOpen ? "sidebar-open" : ""}`}>
				<div className="sidebar-brand">
					<div className="sidebar-brand-mark">TM</div>
					<div className="sidebar-brand-name">Fleet Console</div>
					<button className="sidebar-close-btn" type="button" onClick={close} aria-label="Close menu">
						<X size={20} />
					</button>
				</div>
				<div className="sidebar-caption">Workspace</div>
				<nav className="sidebar-nav" aria-label="Workspace navigation">
					<NavLink end to="/dashboard" onClick={close} className={linkClass}><LayoutDashboard size={17} />Dashboard</NavLink>
					{isManager && <NavLink end to="/trucks" onClick={close} className={linkClass}><Truck size={17} />Trucks</NavLink>}
					{isManager && <NavLink end to="/trucks/add" onClick={close} className={linkClass}><PlusCircle size={17} />Add Truck</NavLink>}
					{isManager && <NavLink end to="/tracking" onClick={close} className={linkClass}><MapPinned size={17} />Live Tracking</NavLink>}
					{isPeopleManager && <NavLink end to="/people" onClick={close} className={linkClass}><Users size={17} />People</NavLink>}
					<NavLink end to="/find-truck" onClick={close} className={linkClass}><Search size={17} />Find a Truck</NavLink>
					<NavLink end to="/book-truck" onClick={close} className={linkClass}><ClipboardPenLine size={17} />Book a Truck</NavLink>
					<NavLink end to="/shipments" onClick={close} className={linkClass}><Package size={17} />Bookings</NavLink>
				</nav>
			</aside>
		</>
	);
}
