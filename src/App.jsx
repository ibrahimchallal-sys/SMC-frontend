import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "./Home.jsx";
import APropos from "./apropos";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/a-propos" element={<APropos />} />
      </Routes>
    </BrowserRouter>
  );
}