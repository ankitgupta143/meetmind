"use client";

import { useEffect } from "react";
import { ThemeProvider as NextThemesProvider } from "next-themes";

export default function ThemeProvider({ children }) {
  useEffect(() => {
    try {
      const saved = localStorage.getItem("meetmind_accent_color") || "teal";
      document.documentElement.setAttribute("data-accent", saved);
    } catch (_) {}
  }, []);

  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      themes={["light", "dark"]}
      disableTransitionOnChange
    >
      {children}
    </NextThemesProvider>
  );
}
