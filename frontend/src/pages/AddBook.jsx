import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./AddBook.css";

function AddBook() {
  const navigate = useNavigate();

  const [data, setData] = useState({
    book_name: "",
    author: "",
    quantity: "",
  });

  const handleChange = (e) => {
    setData({
      ...data,
      [e.target.name]: e.target.value,
    });
  };

const handleSubmit = async (e) => {
  e.preventDefault();

  try {
    const res = await axios.post(
      "http://localhost:5000/api/books/add",
      data
    );

    console.log("Response:", res.data);

    alert(res.data.message);

    navigate("/dashboard");

  } catch (err) {
    console.log(err);
    alert("Error Adding Book");
  }
};



  return (
    <div className="auth-container">
      <h2>Add Book</h2>

      <form onSubmit={handleSubmit}>
        <input
          type="text"
          name="book_name"
          placeholder="Enter Book Name"
          value={data.book_name}
          onChange={handleChange}
          required
        />

        <input
          type="text"
          name="author"
          placeholder="Enter Author Name"
          value={data.author}
          onChange={handleChange}
          required
        />

        <input
          type="number"
          name="quantity"
          placeholder="Enter Quantity"
          value={data.quantity}
          onChange={handleChange}
          required
        />

        <button type="submit">Add Book</button>
      </form>
    </div>
  );
}

export default AddBook;
