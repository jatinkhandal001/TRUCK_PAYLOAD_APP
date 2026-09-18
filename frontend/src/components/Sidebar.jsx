import { useState } from "react";
import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/Sliderbar.css";
import { Menu, X } from "lucide-react";
import { routesForRole } from "../config/navigation";

const linkClass = ({ isActive }) => `sidebar-link ${isActive ? "active" : ""}`;
export default function Sidebar() {
  const { user } = useAuth(); const [isOpen,setIsOpen]=useState(false); const close=()=>setIsOpen(false); const role=user?.role;
  return <>
    <button className="drawer-menu-button" type="button" onClick={()=>setIsOpen(true)} aria-label="Open menu"><Menu size={20}/><span>Menu</span></button>
    <div className={`sidebar-overlay ${isOpen?"show":""}`} onClick={close}/>
    <aside className={`sidebar ${isOpen?"sidebar-open":""}`}>
      <div className="sidebar-brand"><div className="sidebar-brand-mark">TM</div><div className="sidebar-brand-name">Fleet Command</div><button className="sidebar-close-btn" onClick={close} aria-label="Close menu"><X size={20}/></button></div>
      <div className="sidebar-caption">{role === "admin" ? "Administration" : role === "driver" ? "Driver operations" : "Company workspace"}</div>
      <nav className="sidebar-nav">{routesForRole(role).filter((route) => route.showInSidebar).map((route) => { const Icon = route.icon; return <NavLink end to={route.path} onClick={close} className={linkClass} key={route.path}><Icon size={17}/>{role === "driver" && route.path === "/shipments" ? "My loads" : route.label}</NavLink>; })}</nav>
      <div className="sidebar-status"><span className="live-dot"/> Secure session · {role?.replace("_"," ")}</div>
    </aside>
  </>;
}
