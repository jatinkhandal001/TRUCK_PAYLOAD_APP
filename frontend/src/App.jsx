import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout";
import Dashboard from "./pages/Dashboard";
import Trucks from "./pages/Trucks";
import AddTruck from "./pages/AddTruck";
import TruckDetails from "./pages/TruckDetails";
import EditTruck from "./pages/EditTruck";
import FindTruck from "./pages/FindTruck";
import BookTruck from "./pages/BookTruck";
import Shipments from "./pages/Shipments";
import NotFound from "./pages/NotFound";
import Login from "./pages/Login";
import Tracking from "./pages/Tracking";
import People from "./pages/People";
import { useAuth } from "./context/AuthContext";

function ProtectedLayout() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return <DashboardLayout />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/trucks" element={<Trucks />} />
        <Route path="/trucks/add" element={<AddTruck />} />
        <Route path="/trucks/:id" element={<TruckDetails />} />
        <Route path="/trucks/:id/edit" element={<EditTruck />} />
        <Route path="/find-truck" element={<FindTruck />} />
        <Route path="/book-truck" element={<BookTruck />} />
        <Route path="/shipments" element={<Shipments />} />
        <Route path="/tracking" element={<Tracking />} />
        <Route path="/people" element={<People />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
