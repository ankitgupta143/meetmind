"use client";

import { useEffect } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export default function ThemeProvider({ children }) {
  useEffect(() => {
    try {
      const saved = localStorage.getItem("meetmind_accent_color") || "purple";
      document.documentElement.setAttribute("data-accent", saved);
    } catch (_) {}
  }, []);

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="dark"
      enableSystem
      themes={["light", "dark"]}
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
