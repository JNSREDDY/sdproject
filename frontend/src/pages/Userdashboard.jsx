import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./UserDashboard.css";

const FINE_FREE_DAYS = 7;
const calcFine = (issueDate) => {
  if (!issueDate) return { days: 0, fine: 0 };
  const issued = new Date(issueDate);
  const today = new Date();
  issued.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const days = Math.floor((today - issued) / (1000 * 60 * 60 * 24));
  const fine = days > FINE_FREE_DAYS ? (days - FINE_FREE_DAYS) * 1 : 0;
  return { days, fine };
};

function UserDashboard() {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username");

  // active view: 'books' | 'issued' | 'reserved'
  const [activeView, setActiveView] = useState("books");

  // Available books
  const [books, setBooks] = useState([]);
  const [reservedIds, setReservedIds] = useState(new Set());
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState({ text: "", type: "" });

  // My panels
  const [myIssuedBooks, setMyIssuedBooks] = useState([]);
  const [myReservations, setMyReservations] = useState([]);
  const [panelLoading, setPanelLoading] = useState(false);

  useEffect(() => {
    if (!token || localStorage.getItem("role") !== "user") {
      navigate("/");
      return;
    }
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/books", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBooks(res.data);
    } catch (err) {
      console.log("Error fetching books", err);
    }
  };

  const fetchMyIssuedBooks = async () => {
    setPanelLoading(true);
    try {
      console.log("[dashboard] Fetching my-issued, token:", token ? "present" : "MISSING");
      const res = await axios.get("http://localhost:5000/api/books/my-issued", {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log("[dashboard] my-issued response:", res.data);
      setMyIssuedBooks(res.data);
    } catch (err) {
      console.error("[dashboard] my-issued ERROR:", err.response?.data || err.message);
    } finally {
      setPanelLoading(false);
    }
  };

  const fetchMyReservations = async () => {
    setPanelLoading(true);
    try {
      console.log("[dashboard] Fetching reservations/my, token:", token ? "present" : "MISSING");
      const res = await axios.get("http://localhost:5000/api/reservations/my", {
        headers: { Authorization: `Bearer ${token}` },
      });
      console.log("[dashboard] reservations/my response:", res.data);
      setMyReservations(res.data);
    } catch (err) {
      console.error("[dashboard] reservations/my ERROR:", err.response?.data || err.message);
    } finally {
      setPanelLoading(false);
    }
  };

  const handleNav = (view) => {
    setActiveView(view);
    if (view === "issued") fetchMyIssuedBooks();
    if (view === "reserved") fetchMyReservations();
  };

  const handleReserve = async (bookId) => {
    try {
      await axios.post(
        "http://localhost:5000/api/reservations/reserve",
        { bookId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setReservedIds((prev) => new Set([...prev, bookId]));
      showMessage("Book reserved successfully!", "success");
    } catch (err) {
      showMessage(err.response?.data?.message || "Failed to reserve book", "error");
    }
  };

  const showMessage = (text, type) => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: "", type: "" }), 3000);
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate("/");
  };

  const filteredBooks = books.filter((b) =>
    b.book_name.toLowerCase().includes(search.toLowerCase())
  );

  const statusBadge = (status) => {
    const map = {
      reserved: { label: "Reserved", cls: "badge-reserved" },
      issued: { label: "Issued", cls: "badge-issued" },
      returned: { label: "Returned", cls: "badge-returned" },
    };
    const s = map[status?.toLowerCase()] || { label: status, cls: "" };
    return <span className={`status-badge ${s.cls}`}>{s.label}</span>;
  };

  return (
    <>
      {/* ── Top Header ── */}
      <div className="header">
        <span className="app-title">Library Management System</span>
        <div className="header-right">
          <span className="user-info">Welcome, {username}</span>
          <button className="logout-btn" onClick={handleLogout}>Logout</button>
        </div>
      </div>

      {/* ── Body: Sidebar + Content ── */}
      <div className="user-layout">

        {/* ── Left Sidebar ── */}
        <aside className="user-sidebar">
          <div className="user-sidebar-top">
            <div className="user-avatar">{username?.charAt(0).toUpperCase()}</div>
            <span className="user-sidebar-name">{username}</span>
          </div>

          <nav className="user-nav">
            <button
              className={`user-nav-btn ${activeView === "books" ? "active" : ""}`}
              onClick={() => handleNav("books")}
            >
              <span className="nav-icon">📖</span>
              <span>Available Books</span>
            </button>
            <button
              className={`user-nav-btn ${activeView === "issued" ? "active" : ""}`}
              onClick={() => handleNav("issued")}
            >
              <span className="nav-icon">📚</span>
              <span>My Issued Books</span>
            </button>
            <button
              className={`user-nav-btn ${activeView === "reserved" ? "active" : ""}`}
              onClick={() => handleNav("reserved")}
            >
              <span className="nav-icon">🔖</span>
              <span>My Reservations</span>
            </button>
          </nav>
        </aside>

        {/* ── Main Content ── */}
        <main className="user-main">

          {/* ── Available Books ── */}
          {activeView === "books" && (
            <div className="user-page">
              <h2>Available Books</h2>

              <div className="user-toolbar">
                <input
                  type="text"
                  placeholder="Search book..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="search-input"
                />
                {message.text && (
                  <div className={`alert ${message.type}`}>{message.text}</div>
                )}
              </div>

              <div className="user-table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Book Name</th>
                      <th>Author</th>
                      <th>Quantity</th>
                      <th>Reserve</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBooks.length === 0 ? (
                      <tr><td colSpan="5">No Books Available</td></tr>
                    ) : (
                      filteredBooks.map((book) => {
                        const isReserved = reservedIds.has(book.id);
                        return (
                          <tr key={book.id}>
                            <td>{book.id}</td>
                            <td>{book.book_name}</td>
                            <td>{book.author}</td>
                            <td>{book.quantity}</td>
                            <td>
                              <button
                                className={`reserve-btn ${isReserved ? "done" : ""}`}
                                onClick={() => handleReserve(book.id)}
                                disabled={isReserved || book.quantity <= 0}
                              >
                                {isReserved ? "✓ Reserved" : "Reserve"}
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── My Issued Books ── */}
          {activeView === "issued" && (
            <div className="user-page">
              <h2>My Issued Books</h2>
              {panelLoading ? (
                <p className="panel-empty">Loading…</p>
              ) : myIssuedBooks.length === 0 ? (
                <p className="panel-empty">You have no books currently issued.</p>
              ) : (
                <div className="user-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Book Name</th>
                        <th>Author</th>
                        <th>Issue Date</th>
                        <th>Days Out</th>
                        <th>Fine Due</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myIssuedBooks.map((book) => {
                        const { days, fine } = calcFine(book.issue_date);
                        return (
                          <tr key={book.id}>
                            <td style={{ fontWeight: 600, color: "#333" }}>{book.book_name}</td>
                            <td>{book.author}</td>
                            <td>{book.issue_date ? new Date(book.issue_date).toLocaleDateString("en-IN") : "—"}</td>
                            <td style={{ textAlign: "center" }}>{days}d</td>
                            <td style={{ textAlign: "center", fontWeight: 600, color: fine > 0 ? "#e53935" : "#aaa" }}>
                              {fine > 0 ? `₹${fine}` : "—"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ── My Reservations ── */}
          {activeView === "reserved" && (
            <div className="user-page">
              <h2>My Reservations</h2>
              {panelLoading ? (
                <p className="panel-empty">Loading…</p>
              ) : myReservations.length === 0 ? (
                <p className="panel-empty">You have no reservations yet.</p>
              ) : (
                <div className="user-table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Book Name</th>
                        <th>Author</th>
                        <th>Reserved On</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {myReservations.map((r) => (
                        <tr key={r.reservationId}>
                          <td style={{ fontWeight: 600, color: "#333" }}>{r.book_name}</td>
                          <td>{r.author}</td>
                          <td>{r.reserved_at ? new Date(r.reserved_at).toLocaleDateString("en-IN") : "—"}</td>
                          <td>{statusBadge(r.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </main>
      </div>
    </>
  );
}

export default UserDashboard;
