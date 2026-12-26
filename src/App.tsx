import { lazy, Suspense, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource-variable/manrope";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { Logo } from "./components/Logo";
import { Home } from "./pages/Home";
import { Privacy } from "./pages/Privacy";
import { Interface } from "./ui";
import "./product.css";

const Demo = lazy(() => import("./pages/Demo"));
const TeamApp = lazy(() => import("./team/TeamApp"));

const homeTitle = "Knock Once · Decision planner";

/** Emailed links return to the site root with one of these in the query. */
function fromEmailLink() {
  const query = new URLSearchParams(location.search);
  return query.has("token") || query.has("amplifygen3_code");
}

function useRoute() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    function onChange() {
      setHash(location.hash);
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash.replace(/^#\/?/, "").split("/");
}

function App() {
  const route = useRoute();
  const page = route[0];
  useEffect(() => {
    if (page !== "demo" && page !== "app")
      document.title = page === "privacy" ? "Privacy · Knock Once" : homeTitle;
  }, [page]);

  if (page === "demo") return <Demo page={route[1]} />;
  if (page === "app" || fromEmailLink()) return <TeamApp route={route} />;
  if (page === "privacy") return <Privacy />;
  return <Home />;
}

const loading = (
  <div className="center">
    <Logo />
    Opening…
  </div>
);

createRoot(document.getElementById("root")!).render(
  <Interface>
    <ErrorBoundary>
      <Suspense fallback={loading}>
        <App />
      </Suspense>
    </ErrorBoundary>
  </Interface>,
);
