import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "../styles/Login.css";

export default function Login() {
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const [isRegistering, setIsRegistering] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "company_member" });
  const [error, setError] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      if (isRegistering) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate("/dashboard", { replace: true });
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to authenticate");
    } finally {
      setLoading(false);
    }
  };

  return (
  <>
    <div className="auth-page login-page">

      <div className="auth-container login-container">

        {/* Heading */}
        <h1>🔐 Log in to your account</h1>

        <p className="subtitle">
          Welcome back! Please enter your details.
        </p>


        {/* Tabs */}
        <div className="auth-tabs">

          <button
            type="button"
            className="tab-button"
            onClick={() => navigate("/register")}
          >
           ✨ Sign up
          </button>


          <button
            type="button"
            className="tab-button active"
          >
            Log in
          </button>

        </div>


        {/* Form */}
        <form onSubmit={submit}>


          {/* Email */}
          <div className="form-group">

            <label htmlFor="email">
              Email
            </label>

            <input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              required
            />

          </div>


          {/* Password */}
          <div className="form-group">

            <label htmlFor="password">
              Password
            </label>


            <div className="password-container">

              <input
                id="password"
                name="password"
                type={
                  showPassword
                    ? "text"
                    : "password"
                }
                placeholder="Enter your password"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                minLength="6"
                maxLength="72"
                required
              />


              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >
                {showPassword ? "◉" : "⊙"}
              </button>

            </div>

          </div>


          {/* Remember + Forgot */}
          <div className="options-row">

            <label className="remember-option">

              <input type="checkbox" />

              <span>
                Remember me for 30 days
              </span>

            </label>


            <button
              type="button"
              className="forgot-password"
              disabled
              title="Password reset is not configured"
            >
              Forgot password (coming soon)
            </button>

          </div>


          {/* Sign In */}
          <button
            type="submit"
            className="sign-in-button"
           
          >
            {loading
              ? "Signing in..."
              : "Sign in"
            }
          </button>

          {error && <p role="alert" className="form-error">{error}</p>}


          {/* Google Button */}
          <button
            type="button"
            className="google-button"
            disabled
            title="Google sign-in is not configured"
          >
            <span className="google-icon">🅖</span>

            Google sign-in is unavailable
          </button>

        </form>


        {/* Footer */}
        <p className="signup-text">

          Don't have an account?

          <button
            type="button"
            className="signup-link"
            onClick={() => navigate("/register")}
          >
           ✨ Sign up
          </button>

        </p>

      </div>

    </div>
    </>
  );
}