import { useEffect, useState } from "react";
import axios from "axios";
import "./BookList.css";

const token = () => localStorage.getItem("token");

function BookList() {
  const [books, setBooks] = useState([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchBooks();
  }, []);

  const fetchBooks = async () => {
    try {
      const res = await axios.get("http://localhost:5000/api/books");
      setBooks(res.data);
    } catch (error) {
      console.log("Error fetching books");
    }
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
        headers: { Authorization: `Bearer ${token()}` },
      });
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (typeof err.response?.data === "string"
          ? err.response.data
          : "Failed to delete book");
      alert(msg);
    }
  };

  const filteredBooks = books.filter(
    (book) =>
      book.book_name?.toLowerCase().includes(search.toLowerCase()) ||
      book.author?.toLowerCase().includes(search.toLowerCase()) ||
      String(book.id).includes(search)
  );

  return (
    <div style={{ padding: "20px" }}>
      <h2>Book List</h2>

      <div className="search-bar-wrapper">
        <span className="search-icon">🔍</span>
        <input
          type="text"
          className="search-input"
          placeholder="Search by name, author or ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button className="search-clear" onClick={() => setSearch("")}>✕</button>
        )}
      </div>

      <div
        style={{
          maxHeight: "400px",
          overflowY: "auto",
          border: "1px solid #ccc",
        }}
      >
        <table border="1" cellPadding="10" width="100%">
          <thead style={{ position: "sticky", top: 0, background: "#fff" }}>
            <tr>
              <th>Book ID</th>
              <th>Book Name</th>
              <th>Author</th>
              <th>Quantity</th>
              <th style={{ width: 56 }} aria-label="Delete" />
            </tr>
          </thead>

          <tbody>
            {filteredBooks.length === 0 ? (
              <tr>
                <td colSpan="5" style={{ textAlign: "center" }}>
                  {search ? "No books match your search" : "No Books Available"}
                </td>
              </tr>
            ) : (
              filteredBooks.map((book) => (
                <tr key={book.id}>
                  <td>{book.id}</td>
                  <td>{book.book_name}</td>
                  <td>{book.author}</td>
                  <td>{book.quantity}</td>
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
    </div>
  );
}

export default BookList;
