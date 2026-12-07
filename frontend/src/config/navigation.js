import { Boxes, LayoutDashboard, MapPinned, PlusCircle, Search, ShieldCheck, Truck, Users } from "lucide-react";

export const navigation = [
  { path: "/dashboard", page: "dashboard", label: "Dashboard", title: "Dashboard", icon: LayoutDashboard, roles: ["admin", "company_member", "driver"], showInSidebar: true, showInBottomNav: true },
  { path: "/search", page: "search", label: "Find capacity", title: "Find a truck", icon: Search, roles: ["admin", "company_member"], showInSidebar: true, showInBottomNav: true, bookingCta: true },
  { path: "/trucks", page: "trucks", label: "Fleet", title: "Fleet", icon: Truck, roles: ["admin", "company_member", "driver"], showInSidebar: true, showInBottomNav: true },
  { path: "/trucks/add", page: "addTruck", label: "Add truck", title: "Add truck", icon: PlusCircle, roles: ["admin"], showInSidebar: true, showInBottomNav: false },
  { path: "/trucks/:id/edit", page: "editTruck", label: "Edit truck", title: "Edit truck", roles: ["admin"], showInSidebar: false, showInBottomNav: false },
  { path: "/trucks/:id", page: "truckDetails", label: "Truck details", title: "Truck details", roles: ["admin", "company_member", "driver"], showInSidebar: false, showInBottomNav: false },
  { path: "/shipments", page: "shipments", label: "Bookings", title: "Bookings", icon: Boxes, roles: ["admin", "company_member", "driver"], showInSidebar: true, showInBottomNav: true },
  { path: "/tracking", page: "tracking", label: "Live tracking", title: "Live tracking", icon: MapPinned, roles: ["admin", "company_member", "driver"], showInSidebar: true, showInBottomNav: true },
  { path: "/profile", page: "profile", label: "My account", title: "My account", roles: ["admin", "company_member", "driver"], showInSidebar: false, showInBottomNav: false },
  { path: "/notifications", page: "notifications", label: "Notifications", title: "Notifications", roles: ["admin", "company_member", "driver"], showInSidebar: false, showInBottomNav: false },
  { path: "/invoice/:id", page: "invoice", label: "Invoice", title: "Invoice", roles: ["admin", "company_member", "driver"], showInSidebar: false, showInBottomNav: false },
  { path: "/audit", page: "audit", label: "Audit log", title: "Audit log", icon: ShieldCheck, roles: ["admin"], showInSidebar: true, showInBottomNav: false },
  { path: "/people", page: "people", label: "Users & access", title: "Users & access", icon: Users, roles: ["admin"], showInSidebar: true, showInBottomNav: false },
];

export const routesForRole = (role) => navigation.filter((route) => route.roles.includes(role));
export const defaultPathForRole = (role) => role === "company_member" ? "/search" : "/dashboard";

export function titleForPath(pathname) {
  const matched = navigation.find((route) => {
    const expression = `^${route.path.replace(/:[^/]+/g, "[^/]+")}$`;
    return new RegExp(expression).test(pathname);
  });
  return matched?.title || "Fleet Command";
}
