import { Bell, Check, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import * as operationsApi from "../api/operationsApi";
import { routesForRole, titleForPath } from "../config/navigation";

export default function Navbar() {
  const location = useLocation();
  const title = titleForPath(location.pathname);
  const { user, logout } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);

  const refreshNotifications = () => Promise.all([operationsApi.getNotifications(), operationsApi.getUnreadNotificationCount()]).then(([notificationResponse, countResponse]) => { setNotifications(notificationResponse.data); setUnreadCount(countResponse.data.count); }).catch(() => { setNotifications([]); setUnreadCount(0); });
  useEffect(() => {
    refreshNotifications();
    const interval = window.setInterval(refreshNotifications, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const unread = unreadCount;
  const markRead = async (notification) => {
    if (!notification.read) {
      await operationsApi.markNotificationRead(notification.id);
      setNotifications((items) => items.map((item) => item.id === notification.id ? { ...item, read: true } : item));
      setUnreadCount((count) => Math.max(0, count - 1));
    }
  };
  const markAllRead = async () => {
    await operationsApi.markAllNotificationsRead();
    setNotifications((items) => items.map((item) => ({ ...item, read: true, is_read: true })));
    setUnreadCount(0);
  };

  return (
    <header className="navbar">
      <div className="navbar-heading"><div className="breadcrumb"><span>Operations</span><ChevronRight size={14} /><strong>{title}</strong></div></div>
      <div className="navbar-user">
        {routesForRole(user?.role).find((route) => route.bookingCta) && <Link className="btn btn-primary navbar-booking-cta" to="/search">Book a truck</Link>}
        <div className="notification-wrap"><button className="notification-button" aria-label="Notifications" onClick={() => setShowNotifications(!showNotifications)}><Bell size={18} />{unread > 0 && <span>{unread > 9 ? "9+" : unread}</span>}</button>{showNotifications && <div className="notification-popover"><div className="notification-heading"><strong>Notifications</strong><Link to="/notifications" onClick={() => setShowNotifications(false)}>View all</Link><button onClick={markAllRead} disabled={!unread}>Mark all read</button></div>{notifications.length === 0 ? <p className="notification-empty">You're all caught up.</p> : notifications.slice(0, 6).map((notification) => <button className={`notification-row ${notification.read ? "read" : ""}`} key={notification.id} onClick={() => markRead(notification)}><span><strong>{notification.title}</strong><small>{notification.message}</small></span>{!notification.read && <Check size={15} />}</button>)}</div>}</div><Link to="/profile" className="user-copy" title="My account"><strong>{user?.name}</strong><small>{user?.role}</small></Link>
        <div className="navbar-avatar">{user?.name?.slice(0, 2).toUpperCase() || "FM"}</div>
        <button className="btn btn-secondary" onClick={logout}>Sign out</button>
      </div>
    </header>
  );
}
