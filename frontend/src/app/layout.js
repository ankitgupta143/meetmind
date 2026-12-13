import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "./editorial.css";
import "../components/art/scenes.css";
import { Toaster } from "sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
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
