import { useAuth } from "../context/AuthContext";
import AdminDashboard from "./AdminDashboard";
import CompanyDashboard from "./CompanyDashboard";
import DriverDashboard from "./DriverDashboard";

export default function Dashboard() {
  const { user } = useAuth();
  if (user?.role === "admin") return <AdminDashboard />;
  if (user?.role === "driver") return <DriverDashboard />;
  return <CompanyDashboard />;
}
