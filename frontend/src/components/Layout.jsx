import { useNavigate } from "react-router-dom";
import Sidebar from "./Sidebar";
import "../pages/Dashboard.css";

function Layout({ children }) {
    const navigate = useNavigate();
    const username = localStorage.getItem("username");

    const handleLogout = () => {
        localStorage.clear();
        navigate("/");
    };

    return (
        <>
            {/* Shared Header */}
            <div className="header">
                <span className="app-title">Library Management System</span>
                <div className="header-right">
                    <span className="user-info">Welcome, {username || "Admin"}</span>
                    <button className="logout-btn" onClick={handleLogout}>
                        Logout
                    </button>
                </div>
            </div>

            {/* Sidebar + Page Content */}
            <div className="layout">
                <Sidebar />
                <div className="main-content">
                    {children}
                </div>
            </div>
        </>
    );
}

export default Layout;
