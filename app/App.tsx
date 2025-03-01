import ActiveLoans from "./routes/active-loans";
import Borrowers from "./routes/borrowers";
import DefaultedLoans from "./routes/defaulted-loans";
import { Welcome } from "./welcome/welcome";
import { HashRouter, Link, Route, Routes } from "react-router";

export default function App() {
  return (
    <div className="min-h-screen bg-background">
      <HashRouter>
        <div className="container mx-auto">
          <div className="my-8">
            <Link to="/">
              <img src="/logo.svg" alt="logo" width="200px" />
            </Link>
            <p className="text-2xl mt-2 mb-4">Cooler Metrics</p>
            <Routes>
              <Route path="/" element={<Welcome />} />
              <Route path="/defaulted-loans" element={<DefaultedLoans />} />
              <Route path="/borrowers" element={<Borrowers />} />
              <Route path="/active-loans" element={<ActiveLoans />} />
            </Routes>
          </div>
        </div>
      </HashRouter>
    </div>
  );
}
