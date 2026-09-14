import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { TruckProvider } from "./context/TruckContext";
import { AuthProvider } from "./context/AuthContext";
import "./styles/global.css";
import "./styles/dashboard.css";
import "./styles/trucks.css";
import "./styles/Sliderbar.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <TruckProvider>
          <App />
        </TruckProvider>
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
