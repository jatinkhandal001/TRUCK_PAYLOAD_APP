import { useState } from "react";
import * as authApi from "../api/authApi";
import { useAuth } from "../context/AuthContext";
import { formatStatusLabel } from "../utils/helpers";

const empty = { current_password: "", new_password: "", confirm: "" };

export default function Profile() {
  const { user, setProfile } = useAuth();
  const [details, setDetails] = useState({ name: user?.name || "", phone: user?.phone || "", address: user?.address || "" });
  const [detailsMessage, setDetailsMessage] = useState(null);
  const saveDetails = async (event) => {
    event.preventDefault();
    setDetailsMessage(null);
    try {
      const { data } = await authApi.updateProfile(details);
      setProfile(data);
      setDetailsMessage("Profile saved");
    } catch (err) {
      const detail = err.response?.data?.detail;
      setDetailsMessage(typeof detail === "string" ? detail : "Unable to save profile");
    }
  };
  const [form, setForm] = useState(empty);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setMessage(null);
    setError(null);
    if (form.new_password !== form.confirm) return setError("New passwords do not match");
    setSaving(true);
    try {
      await authApi.changePassword({ current_password: form.current_password, new_password: form.new_password });
      setMessage("Password updated");
      setForm(empty);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setError(typeof detail === "string" ? detail : "Unable to change password");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="form-page">
      <div className="page-heading"><div><span className="section-kicker">Account</span><h1>{user?.name}</h1><p>{user?.email} · {formatStatusLabel(user?.role)}</p></div></div>
      <form className="card" onSubmit={saveDetails} style={{ maxWidth: 480, marginBottom: "1.5em" }}>
        <h2>Contact details</h2>
        {detailsMessage && <div className="success-banner">{detailsMessage}</div>}
        <div className="field"><label htmlFor="p-name">Name</label><input id="p-name" required minLength="2" maxLength="80" value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} /></div>
        <div className="field"><label htmlFor="p-phone">Phone</label><input id="p-phone" maxLength="30" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} /></div>
        <div className="field"><label htmlFor="p-address">Address</label><input id="p-address" maxLength="200" value={details.address} onChange={(e) => setDetails({ ...details, address: e.target.value })} /></div>
        <div className="form-actions"><button className="btn btn-primary">Save details</button></div>
      </form>
      <form className="card" onSubmit={submit} style={{ maxWidth: 480 }}>
        <h2>Change password</h2>
        {message && <div className="success-banner">{message}</div>}
        {error && <div className="error-banner" role="alert">{error}</div>}
        <div className="field"><label htmlFor="cur-pw">Current password</label><input id="cur-pw" type="password" required value={form.current_password} onChange={set("current_password")} autoComplete="current-password" /></div>
        <div className="field"><label htmlFor="new-pw">New password</label><input id="new-pw" type="password" required minLength="8" maxLength="72" value={form.new_password} onChange={set("new_password")} autoComplete="new-password" /></div>
        <div className="field"><label htmlFor="conf-pw">Confirm new password</label><input id="conf-pw" type="password" required minLength="8" value={form.confirm} onChange={set("confirm")} autoComplete="new-password" /></div>
        <div className="form-actions"><button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Update password"}</button></div>
      </form>
    </div>
  );
}
