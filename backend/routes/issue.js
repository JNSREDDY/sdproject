router.post("/issue", (req, res) => {
  const { book_id, person_name, person_id, issue_date } = req.body;

  db.query(
    "SELECT quantity FROM books WHERE id = ?",
    [book_id],
    (err, result) => {
      if (result[0].quantity <= 0)
        return res.json("Book not available");

      db.query(
        "INSERT INTO issued_books (book_id, person_name, person_id, issue_date) VALUES (?, ?, ?, ?)",
        [book_id, person_name, person_id, issue_date]
      );

      db.query(
        "UPDATE books SET quantity = quantity - 1 WHERE id = ?",
        [book_id]
      );

      res.json("Book Issued");
    }
  );
});
