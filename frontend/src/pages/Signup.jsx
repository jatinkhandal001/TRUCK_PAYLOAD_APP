import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Signup.css";
import { useAuth } from "../context/AuthContext";


function Signup() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [showPassword, setShowPassword] = useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "company_member",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");


  // Handle input changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData({
      ...formData,
      [name]: value,
    });
  };


  // Handle signup
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError("");


    // Check passwords
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }


    // Password validation
    if (formData.password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }


    try {
      setLoading(true);
      await register({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.role,
      });
      navigate("/dashboard", { replace: true });

    } catch (error) {
      console.error("Signup error:", error);
      setError(error.response?.data?.detail || error.message || "Unable to create account.");
  

    } finally {

      setLoading(false);

    }
  };


  return (
    <div className="auth-page signup-page">

      <div className="auth-container signup-container">
        
        {/* Heading */}
        <h1>Create an account</h1>

        <p className="subtitle">
          Get started by creating your account.
        </p>


        {/* Tabs */}
        <div className="auth-tabs">

          <button
            type="button"
            className="tab-button active"
          >
           ✨ Sign up
          </button>


          <button
            type="button"
            className="tab-button"
            onClick={() =>
              navigate("/login")
            }
          >
           🔐 Log in
          </button>

        </div>


        {/* Form */}
        <form onSubmit={handleSubmit}>


          {/* Full Name */}
          <div className="form-group">

            <label htmlFor="name">
              Full Name
            </label>

            <input
              id="name"
              name="name"
              type="text"
              placeholder="Enter your full name"
              value={formData.name}
              required
              pattern="^[A-Za-z ]+$"
              maxLength="50"
              onChange={(e) => {

                const value =
                  e.target.value.replace(
                    /[^A-Za-z ]/g,
                    ""
                  );

                setFormData({
                  ...formData,
                  name: value,
                });

              }}
            />

          </div>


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
              value={formData.email}
              onChange={handleChange}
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
                placeholder="Create a password"
                value={formData.password}
                onChange={handleChange}
                minLength="8"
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


          {/* Confirm Password */}
          <div className="form-group">

            <label htmlFor="confirmPassword">
              Confirm Password
            </label>


            <div className="password-container">

              <input
                id="confirmPassword"
                name="confirmPassword"
                type={
                  showConfirmPassword
                    ? "text"
                    : "password"
                }
                placeholder="Confirm your password"
                value={formData.confirmPassword}
                onChange={handleChange}
                minLength="8"
                maxLength="72"
                required
              />


              <button
                type="button"
                className="eye-button"
                onClick={() =>
                  setShowConfirmPassword(
                    !showConfirmPassword
                  )
                }
              >
                {showConfirmPassword ? "◉" : "⊙"}
              </button>

            </div>

          </div>

          <div className="form-group">
            <label htmlFor="role">Account type</label>
            <select className="role-select" id="role" name="role" value={formData.role} onChange={handleChange} required>
            <option value="company_member">
                Company Member
            </option>
            <option value="driver">
                Driver
            </option>
            </select>
          </div>


          {/* Terms */}
          <label className="terms-option">

            <input
              type="checkbox"
              required
            />

            <span>
              I agree to the

              <a href="/">
                {" "}Terms and Conditions
              </a>

            </span>

          </label>


          {/* Sign Up Button */}
          <button
            type="submit"
            className="sign-up-button"
            disabled={loading}
          >
            {loading
              ? "Creating account..."
              : "Create account"
            }
          </button>


          {/* Google Button */}
          {/* Google Button */}
          <button
            type="button"
            className="google-button"
            disabled
            title="Google sign-in is not configured"
          >
            <span className="google-icon">🅖</span>

           Google sign-up is unavailable
          </button>

        </form>


        {/* Footer */}
        <p className="login-text">

          Already have an account?

          <button
            type="button"
            className="login-link"
            onClick={() => navigate("/login")}
          >
            🔐 Login
          </button>


        </p>

        {error && <p role="alert" className="form-error">{error}</p>}
      </div>

    </div>
  );
}

export default Signup;