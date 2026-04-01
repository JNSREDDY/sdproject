import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./Login.css";
import libraryBanner from "./library_banner.png";

function Login() {
  const navigate = useNavigate();

  const [data, setData] = useState({ username: "", password: "", role: "" });
  const [error, setError] = useState("");

  const handleChange = (e) => {
    setData({ ...data, [e.target.name]: e.target.value });
    setError("");
  };

  const handleRoleSelect = (role) => {
    setData((prev) => ({ ...prev, role }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!data.role) {
      setError("Please select Admin or User before signing in");
      return;
    }

    try {
      const res = await axios.post("http://127.0.0.1:5000/api/auth/login", data);
      const { token, role, username } = res.data;

      localStorage.setItem("token", token);
      localStorage.setItem("role", role);
      localStorage.setItem("username", username);

      if (role === "admin") {
        navigate("/dashboard");
      } else {
        navigate("/user-dashboard");
      }
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || "Login failed");
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">

        {/* ── Library Banner ── */}
        <div className="login-banner">
          <img src={libraryBanner} alt="Library" className="login-banner-img" />
          <div className="login-banner-overlay">
            <span className="login-banner-icon">📚</span>
            <h1 className="login-banner-title">M Library</h1>
            <p className="login-banner-sub">Your Digital Library Portal</p>
          </div>
        </div>

        <form onSubmit={handleSubmit}>

          {/* Role Toggle */}
          <div className="role-toggle">
            <button
              type="button"
              className={`role-btn ${data.role === "admin" ? "active" : ""}`}
              onClick={() => handleRoleSelect("admin")}
            >
              Admin
            </button>
            <button
              type="button"
              className={`role-btn ${data.role === "user" ? "active" : ""}`}
              onClick={() => handleRoleSelect("user")}
            >
              User
            </button>
          </div>

          {error && <p className="login-error">{error}</p>}

          <label>Username</label>
          <input
            type="text"
            name="username"
            value={data.username}
            onChange={handleChange}
            required
          />

          <label>Password</label>
          <input
            type="password"
            name="password"
            value={data.password}
            onChange={handleChange}
            required
          />

          <button type="submit">Sign in</button>

          <button
            type="button"
            className="booklist-btn"
            onClick={() => navigate("/book-list")}
          >
            View Book List
          </button>

          <p className="signup-text">
            Don't have an account?{" "}
            <span onClick={() => navigate("/signup")}>Sign up</span>
          </p>

        </form>
      </div>
    </div>
  );
}

export default Login;