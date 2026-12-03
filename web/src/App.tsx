import { useEffect, useState } from "react";
import { AdminPage } from "@/pages/AdminPage";
import { ExplanationPage } from "@/pages/ExplanationPage";

const THEME_STORAGE_KEY = "quiz_theme";

function getInitialDark(): boolean {
  if (typeof window === "undefined") return false;
  const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (saved === "dark") return true;
  if (saved === "light") return false;
  return false;
}

export function App() {
  const [isDark, setIsDark] = useState<boolean>(getInitialDark);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
    window.localStorage.setItem(THEME_STORAGE_KEY, isDark ? "dark" : "light");
  }, [isDark]);

  const pathname = typeof window !== "undefined" ? window.location.pathname : "/admin";
  const explanationMatch = /^\/q\/([a-z0-9_-]{8,64})\/?$/i.exec(pathname);

  if (explanationMatch) {
    return (
      <ExplanationPage
        slug={explanationMatch[1]}
        isDark={isDark}
        onToggleTheme={() => setIsDark((prev) => !prev)}
      />
    );
  }

  return (
    <AdminPage
      isDark={isDark}
      onToggleTheme={() => setIsDark((prev) => !prev)}
    />
  );
}

export default App;
