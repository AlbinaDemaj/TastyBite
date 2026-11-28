import { useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { Navbar, Footer } from "./components/Common";
import Home from "./pages/Home";
import Explore from "./pages/Explore";
import Recipe from "./pages/Recipe";
import Fridge from "./pages/Fridge";
import Planner from "./pages/Planner";
import ShoppingList from "./pages/ShoppingList";
import Saved from "./pages/Saved";
import Create from "./pages/Create";
import Tools from "./pages/Tools";
import NotFound from "./pages/NotFound";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Navbar />
      <main id="main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/recipes" element={<Explore />} />
          <Route path="/recipe/:id" element={<Recipe />} />
          <Route path="/fridge" element={<Fridge />} />
          <Route path="/planner" element={<Planner />} />
          <Route path="/list" element={<ShoppingList />} />
          <Route path="/saved" element={<Saved />} />
          <Route path="/create" element={<Create />} />
          <Route path="/create/:id" element={<Create />} />
          <Route path="/tools" element={<Tools />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
