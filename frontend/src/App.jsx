import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import AdminDashboard from "./pages/AdminDashboard";
import DriverDashboard from "./pages/DriverDashboard";
import Trucks from "./pages/Trucks";
import AddTruck from "./pages/AddTruck";
import TruckDetails from "./pages/TruckDetails";
import EditTruck from "./pages/EditTruck";
import FindTruck from "./pages/FindTruck";
import BookTruck from "./pages/BookTruck";
import Shipments from "./pages/Shipments";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import Tracking from "./pages/Tracking";
import People from "./pages/People";
import { useAuth } from "./context/AuthContext";

function ProtectedLayout() { const { user } = useAuth(); return user ? <DashboardLayout /> : <Navigate to="/login" replace />; }
function RoleRoute({ roles, children }) { const { user } = useAuth(); return roles.includes(user?.role) ? children : <Navigate to="/dashboard" replace />; }

export default function App() {
  return <Routes>
    <Route path="/login" element={<Login />} /><Route path="/register" element={<Signup />} /><Route path="/signup" element={<Signup />} />
    <Route element={<ProtectedLayout />}>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/admin" element={<RoleRoute roles={["admin"]}><AdminDashboard /></RoleRoute>} />
      <Route path="/driver" element={<RoleRoute roles={["driver"]}><DriverDashboard /></RoleRoute>} />
      <Route path="/trucks" element={<RoleRoute roles={["admin","company_member","driver"]}><Trucks /></RoleRoute>} />
      <Route path="/trucks/add" element={<RoleRoute roles={["admin"]}><AddTruck /></RoleRoute>} />
      <Route path="/trucks/:id" element={<RoleRoute roles={["admin","company_member","driver"]}><TruckDetails /></RoleRoute>} />
      <Route path="/trucks/:id/edit" element={<RoleRoute roles={["admin"]}><EditTruck /></RoleRoute>} />
      <Route path="/find-truck" element={<RoleRoute roles={["admin","company_member"]}><FindTruck /></RoleRoute>} />
      <Route path="/book-truck" element={<RoleRoute roles={["admin","company_member"]}><BookTruck /></RoleRoute>} />
      <Route path="/shipments" element={<RoleRoute roles={["admin","company_member","driver"]}><Shipments /></RoleRoute>} />
      <Route path="/tracking" element={<RoleRoute roles={["admin","company_member","driver"]}><Tracking /></RoleRoute>} />
      <Route path="/people" element={<RoleRoute roles={["admin"]}><People /></RoleRoute>} />
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes>;
}
