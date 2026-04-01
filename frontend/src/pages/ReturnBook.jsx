import axios from "axios";
import { useEffect, useState } from "react";
import "./BookList.css";
import "./ReturnBook.css";

const FINE_FREE_DAYS = 7;
const FINE_PER_DAY = 1; // ₹1 per day after 7 days

const calcFine = (issueDate) => {
  if (!issueDate) return { days: 0, fine: 0 };
  const issued = new Date(issueDate);
  const today = new Date();
  // Strip time component for fair day comparison
  issued.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);
  const diffMs = today - issued;
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const fine = days > FINE_FREE_DAYS ? (days - FINE_FREE_DAYS) * FINE_PER_DAY : 0;
  return { days, fine };
};

const ReturnBook = () => {
  const [issuedBooks, setIssuedBooks] = useState([]);
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState(null); // { book, days, fine }

  const fetchIssuedBooks = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/books/issued");
      setIssuedBooks(res.data);
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    fetchIssuedBooks();
  }, []);

  // Called when user presses the Return button — shows fine popup
  const handleReturnClick = (book) => {
    const { days, fine } = calcFine(book.issue_date);
    setModal({ book, days, fine });
  };

  // Called when user confirms return inside the popup
  const confirmReturn = async () => {
    try {
      await axios.put(`http://localhost:5000/api/books/return/${modal.book.id}`);
      setModal(null);
      fetchIssuedBooks();
    } catch (err) {
      console.log(err);
      alert("Error returning book");
    }
  };

  const filteredBooks = issuedBooks.filter(
    (book) =>
      book.book_name?.toLowerCase().includes(search.toLowerCase()) ||
      book.author?.toLowerCase().includes(search.toLowerCase()) ||
      book.person_name?.toLowerCase().includes(search.toLowerCase()) ||
      String(book.person_id).includes(search)
  );

  return (
    <div style={{ padding: "20px" }}>
      <h2>Issued Books (Return)</h2>

      {/* Search bar */}
      <div className="search-bar-wrapper">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          className="search-input"
          placeholder="Search by book, author or person…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className="search-clear" onClick={() => setSearch("")}>✕</button>
        )}
      </div>

      {filteredBooks.length === 0 ? (
        <p style={{ textAlign: "center", color: "#aaa", marginTop: "40px", fontStyle: "italic" }}>
          {search ? "No results match your search" : "No issued books"}
        </p>
      ) : (
        <div style={{ maxHeight: "480px", overflowY: "auto", border: "1px solid #ccc" }}>
          <table border="1" cellPadding="10" width="100%">
            <thead>
              <tr>
                <th>Book Name</th>
                <th>Author</th>
                <th>Person Name</th>
                <th>Person ID</th>
                <th>Issue Date</th>
                <th>Days Out</th>
                <th>Fine</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredBooks.map((book) => {
                const { days, fine } = calcFine(book.issue_date);
                const issueDateStr = book.issue_date
                  ? new Date(book.issue_date).toLocaleDateString("en-IN")
                  : "N/A";
                return (
                  <tr key={book.id}>
                    <td>{book.book_name}</td>
                    <td>{book.author}</td>
                    <td>{book.person_name}</td>
                    <td>{book.person_id}</td>
                    <td>{issueDateStr}</td>
                    <td className="days-cell">{days}d</td>
                    <td className={fine > 0 ? "fine-cell overdue" : "fine-cell"}>
                      {fine > 0 ? `₹${fine}` : "—"}
                    </td>
                    <td>
                      <button className="return-btn" onClick={() => handleReturnClick(book)}>
                        Return
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Fine Confirmation Modal */}
      {modal && (
        <div className="fine-overlay" onClick={() => setModal(null)}>
          <div className="fine-modal" onClick={(e) => e.stopPropagation()}>
            <div className="fine-modal-header">
              <span className="fine-modal-icon">{modal.fine > 0 ? "⚠️" : "✅"}</span>
              <h3>Confirm Return</h3>
            </div>

            <div className="fine-modal-body">
              <p className="fine-book-title">"{modal.book.book_name}"</p>
              <p className="fine-person">Borrowed by: <strong>{modal.book.person_name}</strong></p>

              <div className="fine-info-grid">
                <div className="fine-info-item">
                  <span className="fine-label">Issue Date</span>
                  <span className="fine-value">
                    {new Date(modal.book.issue_date).toLocaleDateString("en-IN")}
                  </span>
                </div>
                <div className="fine-info-item">
                  <span className="fine-label">Days Kept</span>
                  <span className={`fine-value ${modal.days > FINE_FREE_DAYS ? "text-red" : ""}`}>
                    {modal.days} day{modal.days !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="fine-info-item">
                  <span className="fine-label">Free Period</span>
                  <span className="fine-value">7 days</span>
                </div>
                <div className="fine-info-item">
                  <span className="fine-label">Overdue By</span>
                  <span className={`fine-value ${modal.days > FINE_FREE_DAYS ? "text-red" : ""}`}>
                    {modal.days > FINE_FREE_DAYS
                      ? `${modal.days - FINE_FREE_DAYS} day${modal.days - FINE_FREE_DAYS !== 1 ? "s" : ""}`
                      : "—"}
                  </span>
                </div>
              </div>

              {modal.fine > 0 ? (
                <div className="fine-amount-box overdue-box">
                  <span>Fine Amount</span>
                  <span className="fine-amount">₹{modal.fine}</span>
                  <p className="fine-note">
                    ₹1 × {modal.days - FINE_FREE_DAYS} overdue day{modal.days - FINE_FREE_DAYS !== 1 ? "s" : ""}
                  </p>
                </div>
              ) : (
                <div className="fine-amount-box no-fine-box">
                  <span>✔ Returned within free period — No Fine</span>
                </div>
              )}
            </div>

            <div className="fine-modal-footer">
              <button className="btn-cancel" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn-confirm" onClick={confirmReturn}>
                {modal.fine > 0 ? `Collect ₹${modal.fine} & Return` : "Confirm Return"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReturnBook;

