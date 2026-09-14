import { useEffect, useState } from "react";
import { Mail, Phone, UserPlus, Users } from "lucide-react";
import * as partyApi from "../api/partyApi";
import Loader from "../components/Loader";

const emptyDriver = { name: "", phone: "", license_number: "" };
const emptyCustomer = { name: "", email: "", phone: "", address: "" };

export default function People() {
  const [tab, setTab] = useState("drivers");
  const [drivers, setDrivers] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [form, setForm] = useState(emptyDriver);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    setLoading(true);
    try {
      const [driverResponse, customerResponse] = await Promise.all([partyApi.getDrivers(), partyApi.getCustomers()]);
      setDrivers(driverResponse.data);
      setCustomers(customerResponse.data);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load people");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    try {
      if (tab === "drivers") await partyApi.createDriver(form);
      else await partyApi.createCustomer(form);
      setForm(tab === "drivers" ? emptyDriver : emptyCustomer);
      setShowForm(false);
      await load();
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to save record");
    }
  };

  const records = tab === "drivers" ? drivers : customers;
  return <div className="people-page">
    <div className="page-heading"><div><span className="section-kicker">Network directory</span><h1>People behind every load.</h1><p>Keep driver and customer details close to dispatch, booking, and support workflows.</p></div><button className="btn btn-primary" onClick={() => setShowForm(!showForm)}><UserPlus size={16} /> Add {tab === "drivers" ? "driver" : "customer"}</button></div>
    <div className="people-tabs"><button className={tab === "drivers" ? "active" : ""} onClick={() => { setTab("drivers"); setForm(emptyDriver); }}>Drivers <span>{drivers.length}</span></button><button className={tab === "customers" ? "active" : ""} onClick={() => { setTab("customers"); setForm(emptyCustomer); }}>Customers <span>{customers.length}</span></button></div>
    {showForm && <form className="card people-form" onSubmit={submit}><h2>Add {tab === "drivers" ? "driver" : "customer"}</h2><div className="truck-form-grid"><div className="field"><label>Name</label><input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div className="field"><label>Phone</label><input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>{tab === "drivers" ? <div className="field"><label>License number</label><input required value={form.license_number} onChange={(e) => setForm({ ...form, license_number: e.target.value })} /></div> : <><div className="field"><label>Email</label><input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div><div className="field"><label>Address</label><input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div></>}</div><div className="form-actions"><button className="btn btn-primary">Save record</button><button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button></div></form>}
    {error && <div className="error-banner">{error}</div>}
    {loading ? <Loader /> : records.length === 0 ? <div className="card empty-state"><Users size={22} /><p>No {tab} added yet.</p></div> : <div className="people-grid">{records.map((record) => <article className="person-card" key={record.id}><div className="person-avatar">{record.name.slice(0, 2).toUpperCase()}</div><div className="person-info"><strong>{record.name}</strong><span>{tab === "drivers" ? `License ${record.license_number}` : record.email}</span><small><Phone size={13} /> {record.phone}</small>{tab === "customers" && record.address && <small><Mail size={13} /> {record.address}</small>}</div><span className="person-status">{record.status || "active"}</span></article>)}</div>}
  </div>;
}