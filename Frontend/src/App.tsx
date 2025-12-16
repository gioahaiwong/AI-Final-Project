import { useEffect, useState } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import FoodCalorieDetector from "./foodcalories";
import picture from "./logo.png";
import "./App.css";

function Apps() {
  const navigate = useNavigate();
  const [ada, setAda] = useState(false);
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);
  const handleNextPage = () => {
    setAda(true);
    setTimeout(() => {
      navigate("/calories-detection");
    }, 1000);
  };
  return (
    <div>
      <div className={`intro-container ${ada ? "fade-out" : ""}`}>
        <h1 className="welcome-text">WELCOME TO</h1>
        <div className="innerintro-container">
          <img src={picture} className="pictureLogo"></img>
        </div>
        <button className="button-start" onClick={handleNextPage}>
          START
        </button>
      </div>
    </div>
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
