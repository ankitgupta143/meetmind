import localFont from "next/font/local";
import "./globals.css";
import "./editorial.css";
import "../components/art/scenes.css";
import { Toaster } from "sonner";

const geistSans = localFont({
  src: "./fonts/geist-latin.woff2",
  weight: "100 900",
  variable: "--font-geist-sans",
});

const geistMono = localFont({
  src: "./fonts/geist-mono-latin.woff2",
  weight: "100 900",
  variable: "--font-geist-mono",
});

export const viewport = { viewportFit: "cover", interactiveWidget: "resizes-content" };

export const metadata = {
  title: "MeetMind",
  description: "Search meeting transcripts and share decisions and follow-ups.",
};

import { UploadModalProvider } from "@/context/UploadModalContext";
import { ExportDrawerProvider } from "@/context/ExportDrawerContext";
import { AuthProvider } from "@/context/AuthContext";
import ThemeProvider from "@/components/providers/ThemeProvider";
import MotionProvider from "@/components/providers/MotionProvider";

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider>
          <MotionProvider>
            <AuthProvider>
              <UploadModalProvider>
                <ExportDrawerProvider>
                  {children}
                  <Toaster richColors position="top-right" mobileOffset="12px" />
                </ExportDrawerProvider>
              </UploadModalProvider>
            </AuthProvider>
          </MotionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
