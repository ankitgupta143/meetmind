import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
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
  description: "AI Meeting Intelligence",
};

import { UploadModalProvider } from "@/context/UploadModalContext";
import { ExportDrawerProvider } from "@/context/ExportDrawerContext";
import { AuthProvider } from "@/context/AuthContext";
import ThemeProvider from "@/components/providers/ThemeProvider";

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <ThemeProvider>
          <AuthProvider>
            <UploadModalProvider>
              <ExportDrawerProvider>
                {children}
                <Toaster richColors position="top-right" mobileOffset="12px" />
              </ExportDrawerProvider>
            </UploadModalProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
