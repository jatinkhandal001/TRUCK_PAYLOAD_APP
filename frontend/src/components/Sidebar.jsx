import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/Sliderbar.css";
import { Activity, Boxes, LayoutDashboard, MapPinned, Menu, PlusCircle, Search, Truck, Users, X } from "lucide-react";

const linkClass = ({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`;
export default function Sidebar() {
  const { user } = useAuth(); const [isOpen,setIsOpen]=useState(false); const close=()=>setIsOpen(false); const role=user?.role;
  return <>
    <button className="drawer-menu-button" type="button" onClick={()=>setIsOpen(true)} aria-label="Open menu"><Menu size={20}/><span>Menu</span></button>
    <div className={`sidebar-overlay ${isOpen?"show":""}`} onClick={close}/>
    <aside className={`sidebar ${isOpen?"sidebar-open":""}`}>
      <div className="sidebar-brand"><div className="sidebar-brand-mark">TM</div><div className="sidebar-brand-name">Fleet Command</div><button className="sidebar-close-btn" onClick={close} aria-label="Close menu"><X size={20}/></button></div>
      <div className="sidebar-caption">{role === "admin" ? "Administration" : role === "driver" ? "Driver operations" : "Company workspace"}</div>
      <nav className="sidebar-nav">
        <NavLink end to="/dashboard" onClick={close} className={linkClass}><LayoutDashboard size={17}/>Dashboard</NavLink>
        {role === "admin" && <NavLink end to="/admin" onClick={close} className={linkClass}><Activity size={17}/>Command Center</NavLink>}
        {role === "admin" && <NavLink end to="/trucks" onClick={close} className={linkClass}><Truck size={17}/>Fleet</NavLink>}
        {role === "admin" && <NavLink end to="/trucks/add" onClick={close} className={linkClass}><PlusCircle size={17}/>Add Truck</NavLink>}
        {role !== "company_member" && <NavLink end to="/tracking" onClick={close} className={linkClass}><MapPinned size={17}/>Live Tracking</NavLink>}
        {role === "company_member" && <NavLink end to="/find-truck" onClick={close} className={linkClass}><Search size={17}/>Find Capacity</NavLink>}
        {role === "company_member" && <NavLink end to="/book-truck" onClick={close} className={linkClass}><Boxes size={17}/>Book a Truck</NavLink>}
        <NavLink end to="/shipments" onClick={close} className={linkClass}><Boxes size={17}/>{role === "driver" ? "My Loads" : "Bookings"}</NavLink>
        {role === "admin" && <NavLink end to="/people" onClick={close} className={linkClass}><Users size={17}/>Users & Access</NavLink>}
      </nav>
      <div className="sidebar-status"><span className="live-dot"/> Secure session · {role?.replace("_"," ")}</div>
    </aside>
  </>;
}
