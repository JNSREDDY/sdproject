import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Pie } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { useDashboardSidebar } from "../context/DashboardSidebarContext";
import "./Dashboard.css";

ChartJS.register(ArcElement, Tooltip, Legend);

function Dashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const { setSidebarExtras } = useDashboardSidebar();

  const [counts, setCounts] = useState({
    totalBooks: 0, issuedCount: 0, reservedCount: 0, usersCount: 0,
  });

  // Views: "dashboard" | "reserved" | "users"
  const [view, setView] = useState("dashboard");

  // Reserved books
  const [reservedBooks, setReservedBooks] = useState([]);
  const [loadingReserved, setLoadingReserved] = useState(false);

  // Users list
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Create user modal
  const [showModal, setShowModal] = useState(false);
  const [newUser, setNewUser] = useState({ username: "", password: "" });
  const [createMsg, setCreateMsg] = useState({ text: "", type: "" });
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!token || localStorage.getItem("role") !== "admin") {
      navigate("/");
      return;
    }
    fetchCounts();
  }, []);

  // Publish handlers to sidebar whenever counts change
  useEffect(() => {
    setSidebarExtras({
      reservedCount: counts.reservedCount,
      onOpenReserved: openReserved,
      onOpenUsers: openUsers,
      onCreateUser: () => setShowModal(true),
    });
    // Clear on unmount
    return () => setSidebarExtras(null);
  }, [counts.reservedCount]);

  const fetchCounts = async () => {
    try {
      const [booksRes, reservedRes, usersCountRes] = await Promise.all([
        axios.get("http://localhost:5000/api/books/counts", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get("http://localhost:5000/api/reservations/count", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        axios.get("http://localhost:5000/api/auth/users/count", {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      setCounts({
        totalBooks: booksRes.data.total || 0,
        issuedCount: booksRes.data.issued || 0,
        reservedCount: reservedRes.data.count || 0,
        usersCount: usersCountRes.data.count || 0,
      });
    } catch (err) {
      console.log("Error fetching counts", err);
    }
  };

  const openReserved = async () => {
    setView("reserved");
    setLoadingReserved(true);
    try {
      const res = await axios.get("http://localhost:5000/api/reservations/all", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setReservedBooks(res.data);
    } catch (err) {
      console.log("Error fetching reservations", err);
    } finally {
      setLoadingReserved(false);
    }
  };

  const openUsers = async () => {
    setView("users");
    setLoadingUsers(true);
    try {
      const res = await axios.get("http://localhost:5000/api/auth/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data);
    } catch (err) {
      console.log("Error fetching users", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleIssue = async (reservationId) => {
    try {
      await axios.put(
        `http://localhost:5000/api/reservations/issue/${reservationId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert("Book Issued Successfully");
      setReservedBooks((prev) => prev.filter((b) => b.reservationId !== reservationId));
      setCounts((prev) => ({
        ...prev,
        reservedCount: Math.max(0, prev.reservedCount - 1),
        issuedCount: prev.issuedCount + 1,
      }));
    } catch (err) {
      alert(err.response?.data?.message || "Issue Failed");
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCreating(true);
    setCreateMsg({ text: "", type: "" });
    try {
      await axios.post(
        "http://localhost:5000/api/auth/create-user",
        newUser,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCreateMsg({ text: "User created successfully!", type: "success" });
      setNewUser({ username: "", password: "" });
      if (view === "users") {
        const res = await axios.get("http://localhost:5000/api/auth/users", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setUsers(res.data);
      }
      fetchCounts();
      setTimeout(() => {
        setShowModal(false);
        setCreateMsg({ text: "", type: "" });
      }, 1500);
    } catch (err) {
      setCreateMsg({
        text: err.response?.data?.message || "Failed to create user",
        type: "error",
      });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteUser = async (u) => {
    if (
      !window.confirm(
        `Delete user "${u.username}"? This cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await axios.delete(`http://localhost:5000/api/auth/users/${u.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers((prev) => prev.filter((x) => x.id !== u.id));
      fetchCounts();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (typeof err.response?.data === "string"
          ? err.response.data
          : "Failed to delete user");
      alert(msg);
    }
  };

  const pieData = {
    labels: ["Issued", "Total", "Reserved"],
    datasets: [{
      data: [counts.issuedCount, counts.totalBooks, counts.reservedCount],
      backgroundColor: ["#4CAF50", "#2196F3", "#FF9800"],
      borderColor: ["#fff", "#fff", "#fff"],
      borderWidth: 2,
    }],
  };

  const pieOptions = {
    responsive: true,
    plugins: {
      legend: { position: "bottom" },
      tooltip: {
        callbacks: { label: (ctx) => ` ${ctx.label}: ${ctx.parsed} books` },
      },
    },
  };

  return (
    <>
      <div className="dashboard">

        {/* ── DASHBOARD VIEW ── */}
        {view === "dashboard" && (
          <>
            <h2>Dashboard</h2>
            <div className="card-container">
              <div className="card green">
                <p>{counts.issuedCount}</p>
                <h3>Issued Books</h3>
              </div>
              <div className="card blue">
                <p>{counts.totalBooks}</p>
                <h3>Total Books</h3>
              </div>
              <div className="card orange">
                <p>{counts.reservedCount}</p>
                <h3>Reserved Books</h3>
              </div>
              <div className="card purple">
                <p>{counts.usersCount}</p>
                <h3>Library Users</h3>
              </div>
            </div>

            <div className="chart-container">
              <h3>Book Statistics</h3>
              <div className="pie-wrapper">
                <Pie data={pieData} options={pieOptions} />
              </div>
            </div>
          </>
        )}

        {/* ── RESERVED VIEW ── */}
        {view === "reserved" && (
          <>
            <div className="panel-top">
              <h2>Reserved Books</h2>
              <button className="back-btn" onClick={() => setView("dashboard")}>
                ← Back
              </button>
            </div>

            {loadingReserved ? (
              <p className="empty-msg">Loading...</p>
            ) : reservedBooks.length === 0 ? (
              <p className="empty-msg">No reserved books at the moment.</p>
            ) : (
              <div style={{ maxHeight: "480px", overflowY: "auto", border: "1px solid #e0e0e0" }}>
                <table border="1" cellPadding="10" width="100%">
                  <thead style={{ position: "sticky", top: 0, background: "#fff" }}>
                    <tr>
                      <th>#</th>
                      <th>Book Name</th>
                      <th>Author</th>
                      <th>Reserved By</th>
                      <th>Reserved On</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservedBooks.map((book, i) => (
                      <tr key={book.reservationId}>
                        <td>{i + 1}</td>
                        <td>{book.book_name}</td>
                        <td>{book.author}</td>
                        <td>{book.reservedBy}</td>
                        <td>{new Date(book.reserved_at).toLocaleDateString()}</td>
                        <td>
                          <button onClick={() => handleIssue(book.reservationId)}>
                            Issue
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {/* ── USERS VIEW ── */}
        {view === "users" && (
          <>
            <div className="panel-top">
              <h2>Library Users</h2>
              <div style={{ display: "flex", gap: "10px" }}>
                <button className="create-user-btn" onClick={() => setShowModal(true)}>
                  + Create User
                </button>
                <button className="back-btn" onClick={() => setView("dashboard")}>
                  ← Back
                </button>
              </div>
            </div>

            {loadingUsers ? (
              <p className="empty-msg">Loading users...</p>
            ) : users.length === 0 ? (
              <p className="empty-msg">No users yet. Create one using the button above.</p>
            ) : (
              <div style={{ maxHeight: "480px", overflowY: "auto", border: "1px solid #e0e0e0" }}>
                <table border="1" cellPadding="10" width="100%">
                  <thead style={{ position: "sticky", top: 0, background: "#fff" }}>
                    <tr>
                      <th>#</th>
                      <th>Username</th>
                      <th>Created At</th>
                      <th style={{ width: 56 }} aria-label="Delete" />
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => (
                      <tr key={u.id}>
                        <td>{i + 1}</td>
                        <td>{u.username}</td>
                        <td>{new Date(u.created_at).toLocaleDateString()}</td>
                        <td style={{ textAlign: "center" }}>
                          <button
                            type="button"
                            className="icon-delete-btn"
                            onClick={() => handleDeleteUser(u)}
                            aria-label={`Delete user ${u.username}`}
                            title="Delete user"
                          >
                            <svg
                              xmlns="http://www.w3.org/2000/svg"
                              width="18"
                              height="18"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden
                            >
                              <path d="M3 6h18" />
                              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                              <line x1="10" x2="10" y1="11" y2="17" />
                              <line x1="14" x2="14" y1="11" y2="17" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

      </div>

      {/* ── Create User Modal ── */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Create New User</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>

            {createMsg.text && (
              <div className={`modal-msg ${createMsg.type}`}>{createMsg.text}</div>
            )}

            <form onSubmit={handleCreateUser} className="modal-form">
              <label>Username</label>
              <input
                type="text"
                placeholder="Enter username"
                value={newUser.username}
                onChange={(e) => setNewUser({ ...newUser, username: e.target.value })}
                required
              />
              <label>Password</label>
              <input
                type="password"
                placeholder="Enter password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                required
              />
              <button type="submit" className="modal-submit" disabled={creating}>
                {creating ? "Creating..." : "Create User"}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

export default Dashboard;