import { useEffect, useState } from "react";
import { Shield, UserPlus, Users, Power, RefreshCw } from "lucide-react";
import * as adminApi from "../api/adminApi";
import { useAuth } from "../context/AuthContext";
import Loader from "../components/Loader";
import { formatStatusLabel } from "../utils/helpers";

const empty = { name:"", email:"", password:"", role:"company_member" };
export default function People(){
  const { user: me } = useAuth();
  const [users,setUsers]=useState([]); const [form,setForm]=useState(empty); const [show,setShow]=useState(false); const [loading,setLoading]=useState(true); const [error,setError]=useState(""); const [query,setQuery]=useState(""); const [roleFilter,setRoleFilter]=useState("");
  const load=async()=>{setLoading(true);try{setUsers((await adminApi.getUsers()).data)}catch(e){setError(e.response?.data?.detail||"Unable to load users")}finally{setLoading(false)}};
  useEffect(()=>{load()},[]);
  const submit=async(e)=>{e.preventDefault();setError("");try{await adminApi.createUser(form);setForm(empty);setShow(false);await load()}catch(e){setError(e.response?.data?.detail||"Unable to create user")}};
  const toggle=async(u)=>{try{await adminApi.updateUser(u.id,{is_active:!u.is_active});await load()}catch(e){setError(e.response?.data?.detail||"Unable to update user")}};
  const changeRole=async(u,role)=>{setError("");try{await adminApi.updateUserRole(u.id,role);await load()}catch(e){setError(e.response?.data?.detail||"Unable to change role")}};
  const visible=users.filter(u=>(!roleFilter||u.role===roleFilter)&&(!query||`${u.name} ${u.email}`.toLowerCase().includes(query.toLowerCase())));
  return <div className="people-page"><div className="page-heading"><div><span className="section-kicker">Access control</span><h1>Users & permissions</h1><p>Create company members and drivers, then activate or pause access from one place.</p></div><button className="btn btn-primary" onClick={()=>setShow(!show)}><UserPlus size={16}/> Add user</button></div>
    {show&&<form className="card people-form" onSubmit={submit}><h2>Create account</h2><div className="truck-form-grid"><div className="field"><label>Name</label><input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></div><div className="field"><label>Email</label><input required type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></div><div className="field"><label>Temporary password</label><input required minLength="8" type="password" value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></div><div className="field"><label>Role</label><select value={form.role} onChange={e=>setForm({...form,role:e.target.value})}><option value="company_member">Company member</option><option value="driver">Driver</option></select></div></div><div className="form-actions"><button className="btn btn-primary">Create account</button><button type="button" className="btn btn-secondary" onClick={()=>setShow(false)}>Cancel</button></div></form>}
    <div className="trucks-toolbar"><input className="search-bar" placeholder="Search name or email" value={query} onChange={e=>setQuery(e.target.value)}/><select value={roleFilter} onChange={e=>setRoleFilter(e.target.value)}><option value="">All roles</option><option value="admin">Admin</option><option value="company_member">Company member</option><option value="driver">Driver</option></select></div>
    {error&&<div className="error-banner">{error}</div>}
    {loading?<Loader/>:<div className="people-grid">{visible.map(u=><article className="person-card" key={u.id}><div className="person-avatar">{u.name.slice(0,2).toUpperCase()}</div><div className="person-info"><strong>{u.name}</strong><span>{u.email}</span><small><Shield size={13}/> {u.id===me?.id?formatStatusLabel(u.role):<select aria-label={`Role for ${u.name}`} value={u.role} onChange={e=>changeRole(u,e.target.value)}><option value="admin">Admin</option><option value="company_member">Company member</option><option value="driver">Driver</option></select>}</small></div><span className={`person-status ${u.is_active?"":"inactive"}`}>{u.is_active?"Active":"Paused"}</span><button className="icon-link" onClick={()=>toggle(u)} title={u.is_active?"Pause account":"Activate account"}><Power size={15}/></button></article>)}</div>}
    {!loading&&visible.length===0&&<div className="card empty-state"><Users size={22}/><p>No users found.</p></div>}
    <button className="btn btn-secondary people-refresh" onClick={load}><RefreshCw size={15}/> Refresh</button>
  </div>
}
