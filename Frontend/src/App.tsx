import { useState } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import reactLogo from "./assets/react.svg";
import viteLogo from "/vite.svg";
import FoodCalorieDetector from "./foodcalories";
import "./App.css";

function Apps() {
  const [count, setCount] = useState(0);
  const navigate = useNavigate();
  return (
    <>
      <div>
        <a href="https://vite.dev" target="_blank">
          <img src={viteLogo} className="logo" alt="Vite logo" />
        </a>
        <a href="https://react.dev" target="_blank">
          <img src={reactLogo} className="logo react" alt="React logo" />
        </a>
      </div>
      <h1>Vite + React</h1>
      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <button onClick={() => navigate("/calories-detection")}>
          Click Me
        </button>
        <p>
          Edit <code>src/App.tsx</code> and save to test HMR
        </p>
      </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
    </>
  );
}
const router = createBrowserRouter([
  {
    path: "/",
    element: <Apps />,
  },
  {
    path: "/calories-detection",
    element: <FoodCalorieDetector />,
  },
]);

function App() {
  return <RouterProvider router={router} />;
}

export default App;
