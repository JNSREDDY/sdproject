import { NavLink } from "react-router-dom";
import { useDashboardSidebar } from "../context/DashboardSidebarContext";
import "./Sidebar.css";

function Sidebar() {
  const ctx = useDashboardSidebar();
  const extras = ctx?.sidebarExtras;

  return (
    <div className="sidebar">
      <nav>
        {/* ── Main nav links ── */}
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}>
          <button className="sidebar-nav-btn">📊 Dashboard</button>
        </NavLink>

        <NavLink to="/book-list" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}>
          <button className="sidebar-nav-btn">📚 Books</button>
        </NavLink>

        <NavLink to="/add-book" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}>
          <button className="sidebar-nav-btn">➕ Add Book</button>
        </NavLink>

        <NavLink to="/issue-book" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}>
          <button className="sidebar-nav-btn">📤 Issue Book</button>
        </NavLink>

        <NavLink to="/return-book" className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}>
          <button className="sidebar-nav-btn">📥 Return Book</button>
        </NavLink>

        {/* ── Dashboard-specific extras (only set when on Dashboard route) ── */}
        {extras && (
          <>
            <div className="sidebar-divider" />

            <button
              className="sidebar-nav-btn reserved-sidebar-btn"
              onClick={extras.onOpenReserved}
            >
              🔖 Reserved Books
              {extras.reservedCount > 0 && (
                <span className="reserved-badge">{extras.reservedCount}</span>
              )}
            </button>

            <button className="sidebar-nav-btn" onClick={extras.onOpenUsers}>
              👥 Users
            </button>

            <button
              className="sidebar-nav-btn create-user-sidebar-btn"
              onClick={extras.onCreateUser}
            >
              + Create User
            </button>
          </>
        )}
      </nav>
    </div>
  );
}

export default Sidebar;
