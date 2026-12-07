import { lazy, Suspense } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout";
import Loader from "./components/Loader";
import { useAuth } from "./context/AuthContext";
import { defaultPathForRole, navigation } from "./config/navigation";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Trucks = lazy(() => import("./pages/Trucks"));
const AddTruck = lazy(() => import("./pages/AddTruck"));
const TruckDetails = lazy(() => import("./pages/TruckDetails"));
const EditTruck = lazy(() => import("./pages/EditTruck"));
const FindTruck = lazy(() => import("./pages/FindTruck"));
const Shipments = lazy(() => import("./pages/Shipments"));
const NotFound = lazy(() => import("./pages/NotFound"));
const Login = lazy(() => import("./pages/Login"));
const Signup = lazy(() => import("./pages/Signup"));
const Tracking = lazy(() => import("./pages/Tracking"));
const People = lazy(() => import("./pages/People"));
const Profile = lazy(() => import("./pages/Profile"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Invoice = lazy(() => import("./pages/Invoice"));
const AuditLog = lazy(() => import("./pages/AuditLog"));
const PublicTrack = lazy(() => import("./pages/PublicTrack"));

const pages = { dashboard: Dashboard, trucks: Trucks, addTruck: AddTruck, truckDetails: TruckDetails, editTruck: EditTruck, search: FindTruck, shipments: Shipments, tracking: Tracking, people: People, profile: Profile, notifications: Notifications, invoice: Invoice, audit: AuditLog };

function ProtectedLayout() { const { user } = useAuth(); return user ? <DashboardLayout /> : <Navigate to="/login" replace />; }
function RoleRoute({ route }) { const { user } = useAuth(); const Page = pages[route.page]; return route.roles.includes(user?.role) ? <Page /> : <Navigate to={defaultPathForRole(user?.role)} replace />; }

export default function App() {
  return <Suspense fallback={<Loader />}><Routes>
    <Route path="/login" element={<Login />} /><Route path="/register" element={<Signup />} /><Route path="/signup" element={<Signup />} /><Route path="/track/:id" element={<PublicTrack />} />
    <Route element={<ProtectedLayout />}>
      <Route path="/" element={<RoleHome />} />
      <Route path="/admin" element={<Navigate to="/dashboard" replace />} />
      <Route path="/driver" element={<Navigate to="/dashboard" replace />} />
      <Route path="/find-truck" element={<Navigate to="/search" replace />} />
      <Route path="/book-truck" element={<Navigate to="/search" replace />} />
      {navigation.map((route) => <Route key={route.path} path={route.path} element={<RoleRoute route={route} />} />)}
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes></Suspense>;
}

function RoleHome() { const { user } = useAuth(); return <Navigate to={defaultPathForRole(user?.role)} replace />; }
