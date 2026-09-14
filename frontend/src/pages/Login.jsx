import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "company_member" });
  const [error, setError] = useState(null);

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    try {
      if (isRegistering) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to authenticate");
    }
  };

  return (
    <main className="auth-shell">
      <form className="auth-card card" onSubmit={submit}>
        <div className="sidebar-brand-mark">TM</div>
        <h1>{isRegistering ? "Create your fleet account" : "Welcome back"}</h1>
        <p>{isRegistering ? "Start managing bookings, drivers, and live routes." : "Sign in to your operations console."}</p>
        {error && <div className="error-banner">{error}</div>}
        {isRegistering && <div className="field"><label>Name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>}
        <div className="field"><label>Email</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div className="field"><label>Password</label><input required type="password" minLength="6" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        {isRegistering && <div className="field"><label>Account type</label><select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}><option value="company_member">Company member</option><option value="truck_owner">Truck owner</option></select></div>}
        <button className="btn btn-primary" type="submit">{isRegistering ? "Create account" : "Sign in"}</button>
        <button className="auth-switch" type="button" onClick={() => setIsRegistering(!isRegistering)}>{isRegistering ? "Already have an account? Sign in" : "Need an account? Register"}</button>
      </form>
    </main>
  );
}