import { useEffect, useState } from "react";
import axios from "axios";
import "./BookList.css";
import "./IssueBook.css";

function IssueBook() {
  const token = localStorage.getItem("token");
  const [books, setBooks] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState("");

  // Modal state
  const [modal, setModal] = useState(null); // { book }
  const [selectedUserId, setSelectedUserId] = useState("");
  const [issuing, setIssuing] = useState(false);

  useEffect(() => {
    fetchBooks();
    fetchUsers();
  }, []);

  const fetchBooks = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/books");
      setBooks(res.data);
    } catch (error) {
      console.log("Error fetching books");
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/auth/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(res.data);
    } catch (err) {
      console.log("Error fetching users");
    }
  };

  const openModal = (book) => {
    setModal(book);
    setSelectedUserId("");
  };

  const handleDeleteBook = async (book) => {
    if (
      !window.confirm(
        `Delete "${book.book_name}"? This cannot be undone.`
      )
    ) {
      return;
    }
    try {
      await axios.delete(`http://localhost:5000/api/books/${book.id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
      if (modal?.id === book.id) setModal(null);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (typeof err.response?.data === "string"
          ? err.response.data
          : "Failed to delete book");
      alert(msg);
    }
  };

  const handleIssue = async () => {
    if (!selectedUserId) {
      alert("Please select a user.");
      return;
    }
    const selectedUser = users.find((u) => String(u.id) === String(selectedUserId));
    if (!selectedUser) return;

    const issue_date = new Date().toISOString().split("T")[0];
    setIssuing(true);
    try {
      await axios.post("http://localhost:5000/api/books/issue", {
        book_id: modal.id,
        person_name: selectedUser.username,
        person_id: selectedUser.id,   // ← actual user ID for dashboard linking
        issue_date,
      });
      alert("Book Issued Successfully");
      setModal(null);
      fetchBooks();
    } catch (error) {
      alert(error.response?.data || "Issue Failed");
    } finally {
      setIssuing(false);
    }
  };

  const filteredBooks = books.filter((book) =>
    book.book_name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div style={{ padding: "20px" }}>
      <h2>Issue Book</h2>

      {/* Search */}
      <div className="search-bar-wrapper">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          className="search-input"
          placeholder="Search book..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className="search-clear" onClick={() => setSearch("")}>✕</button>
        )}
      </div>

      {/* Table */}
      <div style={{ maxHeight: "400px", overflowY: "auto", border: "1px solid #ccc", marginTop: "10px" }}>
        <table border="1" cellPadding="10" width="100%">
          <thead style={{ position: "sticky", top: 0, background: "#fff" }}>
            <tr>
              <th>Book ID</th>
              <th>Book Name</th>
              <th>Author</th>
              <th>Quantity</th>
              <th>Issue</th>
              <th style={{ width: 56 }} aria-label="Delete" />
            </tr>
          </thead>
          <tbody>
            {filteredBooks.length === 0 ? (
              <tr><td colSpan="6" style={{ textAlign: "center" }}>No Books Available</td></tr>
            ) : (
              filteredBooks.map((book) => (
                <tr key={book.id}>
                  <td>{book.id}</td>
                  <td>{book.book_name}</td>
                  <td>{book.author}</td>
                  <td>{book.quantity}</td>
                  <td>
                    <button
                      className="issue-btn"
                      onClick={() => openModal(book)}
                      disabled={book.quantity <= 0}
                    >
                      Issue
                    </button>
                  </td>
                  <td style={{ textAlign: "center" }}>
                    <button
                      type="button"
                      className="icon-delete-btn"
                      onClick={() => handleDeleteBook(book)}
                      aria-label={`Delete ${book.book_name}`}
                      title="Delete book"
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
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Issue Modal */}
      {modal && (
        <div className="issue-overlay" onClick={() => setModal(null)}>
          <div className="issue-modal" onClick={(e) => e.stopPropagation()}>
            <div className="issue-modal-header">
              <h3>Issue Book</h3>
            </div>
            <div className="issue-modal-body">
              <p className="issue-book-name">"{modal.book_name}"</p>
              <p className="issue-author">by {modal.author}</p>

              <label className="issue-label">Select User</label>
              <select
                className="issue-select"
                value={selectedUserId}
                onChange={(e) => setSelectedUserId(e.target.value)}
              >
                <option value="">— Choose a user —</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.username} (ID: {u.id})
                  </option>
                ))}
              </select>

              <p className="issue-date-note">
                📅 Issue Date: <strong>{new Date().toLocaleDateString("en-IN")}</strong>
              </p>
            </div>
            <div className="issue-modal-footer">
              <button className="btn-cancel" onClick={() => setModal(null)}>Cancel</button>
              <button
                className="btn-issue-confirm"
                onClick={handleIssue}
                disabled={!selectedUserId || issuing}
              >
                {issuing ? "Issuing…" : "Confirm Issue"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default IssueBook;
