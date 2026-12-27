import { useState, useEffect } from "react";
import axios from "axios";

function App() {
  const [message, setMessage] = useState("იტვირთება...");

  useEffect(() => {
    axios.get("http://localhost:5000/api/test")
      .then((res) => {
        setMessage(res.data.message);
      })
      .catch(() => {
        setMessage("კავშირი ვერ დამყარდა");
      });
  }, []);

  return (
    <div>
      <h1>მევენახის გზამკვლევი</h1>
      <p>{message}</p>
    </div>
  );
}

export default App;