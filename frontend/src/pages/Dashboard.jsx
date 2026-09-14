import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTruckContext } from "../context/TruckContext";
import Loader from "../components/Loader";
import TruckStatus from "../components/TruckStatus";
import * as operationsApi from "../api/operationsApi";

import {
  ArrowUpRight,
  Gauge,
  MapPinned,
  Plus,
  Radio,
  Route,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import CompanyDashboard from "./CompanyDashboard";


export default function Dashboard() {
  const { user } = useAuth();

  return ["company_member", "customer"].includes(user?.role) ? (
    <CompanyDashboard />
  ) : (
    <OwnerDashboard />
  );
}


function OwnerDashboard() {
  const { trucks, loading, error, fetchTrucks } = useTruckContext();

  const [analytics, setAnalytics] = useState(null);


  useEffect(() => {
    fetchTrucks();

    operationsApi
      .getAnalytics()
      .then((response) => setAnalytics(response.data))
      .catch(() => setAnalytics(null));
  }, [fetchTrucks]);


  if (loading) return <Loader />;

  if (error) {
    return <div className="error-banner">{error}</div>;
  }


  const total = trucks.length;

  const active = trucks.filter(
    (t) => t.status === "active"
  ).length;

  const inactive = trucks.filter(
    (t) => t.status === "inactive"
  ).length;

  const maintenance = trucks.filter(
    (t) => t.status === "maintenance"
  ).length;

  const onRoute = trucks.filter(
    (t) => t.status === "on_route"
  ).length;


  const recent = [...trucks]
    .slice(-5)
    .reverse();


  const reservedCapacity =
    analytics?.reserved_capacity_kg || 0;


  const totalCapacity =
    reservedCapacity +
    (analytics?.available_capacity_kg || 0);


  const capacityPercent = totalCapacity
    ? Math.round(
        (reservedCapacity / totalCapacity) * 100
      )
    : 0;


  return <div className="dashboard-home">


        {/* HERO SECTION */}

        <section className="command-hero">

          <div className="hero-copy">

            <div className="eyebrow">
              <span className="live-dot" />

              Fleet intelligence · Live
            </div>


            <h1>
              Move more with a clearer view of every route.
            </h1>


            <p>
              One command center for your trucks,
              shipments, capacity, and customers.
              Here is the pulse of your operation today.
            </p>


            <div className="hero-actions">

              <Link
                to="/trucks/add"
                className="btn btn-primary"
              >
                <Plus size={16} />

                Add a truck
              </Link>


              <Link
                to="/book-truck"
                className="btn btn-primary"
              >
                <Route size={16} />

                Book a truck

                <ArrowUpRight size={15} />
              </Link>
              

              <Link
                to="/tracking"
                className="btn btn-primary"
              >
                <MapPinned size={16} />

                Open live tracking

                <ArrowUpRight size={15} />
              </Link>

            </div>

          </div>


          <div className="hero-signal">

            <div className="signal-orbit signal-orbit-one" />

            <div className="signal-orbit signal-orbit-two" />

            <Radio size={24} />

            <strong>{onRoute}</strong>

            <span>
              trucks on route
            </span>

          </div>

        </section>


        {/* QUICK ACTIONS */}

        <div className="quick-actions">

          <span>
            Quick actions
          </span>


          <Link
            to="/trucks/add"
            className="quick-action"
          >
            <Plus size={16} />

            Add truck
          </Link>


          <Link
            to="/trucks"
            className="quick-action"
          >
            <TruckStatus status="active" />

            My trucks
          </Link>


          <Link
            to="/shipments?status=pending"
            className="quick-action"
          >
            <Route size={16} />

            Booking requests

            <b>
              {analytics?.pending_bookings || 0}
            </b>

          </Link>


          <Link
            to="/tracking"
            className="quick-action"
          >
            <MapPinned size={16} />

            Track a truck
          </Link>

        </div>


        {/* SECTION HEADING */}

        <div className="section-heading">
          <div>
            <span className="section-kicker">
              At a glance
            </span>

            <h2>
              Today's operating picture
            </h2>
          </div>

          <span className="last-sync">

            <span className="live-dot" />

            Synced just now

          </span>

        </div>


        {/* METRICS */}

        <div className="metric-grid">


          <div className="metric-card metric-featured">

            <div className="metric-top">

              <span>
                Total fleet
              </span>

              <TruckStatus status="active" />

            </div>


            <strong>
              {total}
            </strong>


            <small>

              <TrendingUp size={13} />

              {active} ready for dispatch

            </small>

          </div>



          <div className="metric-card">

            <div className="metric-icon mint">
              <Gauge size={18} />
            </div>


            <span>
              Capacity in use
            </span>


            <strong>
              {capacityPercent}%
            </strong>


            <div className="meter">

              <span
                style={{
                  width: `${capacityPercent}%`,
                }}
              />

            </div>


            <small>
              {reservedCapacity.toLocaleString()} kg reserved
            </small>

          </div>



          <div className="metric-card">

            <div className="metric-icon blue">
              <Route size={18} />
            </div>


            <span>
              Active shipments
            </span>


            <strong>
              {analytics?.active_shipments || 0}
            </strong>


            <small>
              {analytics?.pending_bookings || 0}
              {" "}
              pending requests
            </small>

          </div>



          <div className="metric-card">

            <div className="metric-icon amber">

              <ShieldCheck size={18} />

            </div>


            <span>
              Gross revenue
            </span>


            <strong>

              ₹{
                (
                  analytics?.revenue || 0
                ).toLocaleString()
              }

            </strong>


            <small>
              Confirmed booking value
            </small>

          </div>

        </div>


        {/* DASHBOARD COLUMNS */}

        <div className="dashboard-columns">


          {/* RECENT VEHICLES */}

          <section className="surface fleet-surface">

            <div className="surface-heading">

              <div>

                <span className="section-kicker">
                  Fleet watch
                </span>

                <h2>
                  Recent vehicles
                </h2>

              </div>


              <Link
                to="/trucks"
                className="text-link"
              >

                View fleet

                <ArrowUpRight size={15} />

              </Link>

            </div>


            {
              recent.length === 0 ? (

                <div className="empty-panel">

                  <TruckStatus status="inactive" />

                  <p>
                    Your fleet is waiting for its first truck.
                  </p>


                  <Link
                    to="/trucks/add"
                    className="btn btn-primary"
                  >

                    <Plus size={15} />

                    Add truck

                  </Link>

                </div>

              ) : (

                <div className="fleet-list">

                  {
                    recent.map((truck, index) => (

                      <Link
                        key={truck.id}
                        to={`/trucks/${truck.id}`}
                        className="fleet-row"
                      >

                        <span className="fleet-index">

                          0{index + 1}

                        </span>


                        <span className="fleet-main">

                          <strong>
                            {truck.truck_number}
                          </strong>


                          <small>

                            {truck.origin}

                            <span>→</span>

                            {truck.destination}

                            ·

                            {truck.company}

                          </small>

                        </span>


                        <span className="fleet-capacity">

                          <strong>

                            {
                              Math.round(
                                (truck.current_payload /
                                  truck.capacity) *
                                100
                              )
                            }%

                          </strong>

                          <small>
                            utilized
                          </small>

                        </span>


                        <TruckStatus
                          status={truck.status}
                        />


                        <ArrowUpRight
                          className="row-arrow"
                          size={16}
                        />

                      </Link>

                    ))
                  }

                </div>

              )
            }

          </section>



          {/* FLEET STATUS */}

          <section className="surface status-surface">

            <div className="surface-heading">

              <div>

                <span className="section-kicker">
                  Health check
                </span>

                <h2>
                  Fleet status
                </h2>

              </div>


              <Link
                to="/trucks"
                className="icon-link"
                aria-label="Open trucks"
              >
                <ArrowUpRight size={16} />
              </Link>

            </div>


            <div
              className="status-ring"
              style={{
                "--ring-progress":
                  `${total
                    ? (active / total) * 100
                    : 0}%`,
              }}
            >

              <div>

                <strong>

                  {
                    total
                      ? Math.round(
                          (active / total) * 100
                        )
                      : 0
                  }%

                </strong>

                <span>
                  ready
                </span>

              </div>

            </div>


            <div className="status-legend">


              <div>

                <i className="legend-active" />

                <span>
                  Active
                </span>

                <strong>
                  {active}
                </strong>

              </div>



              <div>

                <i className="legend-route" />

                <span>
                  On route
                </span>

                <strong>
                  {onRoute}
                </strong>

              </div>



              <div>

                <i className="legend-maintenance" />

                <span>
                  Maintenance
                </span>

                <strong>
                  {maintenance}
                </strong>

              </div>



              <div>

                <i className="legend-idle" />

                <span>
                  Idle
                </span>

                <strong>
                  {inactive}
                </strong>

              </div>

            </div>

          </section>

        </div>
  </div>;
}