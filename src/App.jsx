import { lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Home from "./Home.jsx";
import APropos from "./APropos.jsx";
import Vehicules from "./pages/Vehicules.jsx";
import VehiculeDetail from "./pages/VehiculeDetail.jsx";
import Reserver from "./pages/Reserver.jsx";
import NotFound from "./pages/NotFound.jsx";
import Dashboard from "./DashboardClient.jsx";
import EmployeDashboard from "./EmployeDashboard.jsx";
import AiAssistant from "./components/AiAssistant.jsx";
import "./pages/vehicules.css";
import "./pages/auth.css";

// Les pages d'authentification embarquent l'animation Lottie : on les charge à la demande.
const Connexion = lazy(() => import("./pages/Connexion.jsx"));
const Inscription = lazy(() => import("./pages/Inscription.jsx"));
// L'espace administrateur embarque Chart.js : chargement différé pour garder le site léger.
const AdminDashboard = lazy(() => import("./AdminDashboard.jsx"));

function ChargementPage() {
  return (
    <div className="page-chargement" role="status">
      Chargement…
    </div>
  );
}

function Contenu() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);

  return (
    <div key={location.pathname} className="page-enter">
      <Suspense fallback={<ChargementPage />}>
        <Routes location={location}>
          <Route path="/" element={<Home />} />
          <Route path="/voitures" element={<Vehicules />} />
          <Route path="/voitures/:id" element={<VehiculeDetail />} />
          <Route path="/reserver/:vehiculeId" element={<Reserver />} />
          <Route path="/a-propos" element={<APropos />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/inscription" element={<Inscription />} />
          <Route path="/client/:id" element={<Dashboard />} />
          <Route path="/DashboardClient" element={<Dashboard />} />
          <Route path="/EmpoleyDashboard" element={<EmployeDashboard/>} />
          <Route path="/admin" element={<AdminDashboard/>} />
          <Route path="/DashboardAdmin" element={<AdminDashboard/>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Contenu />
      <AiAssistant />
    </BrowserRouter>
  );
}
