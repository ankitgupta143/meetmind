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

const title = "MeetMind | AI Meeting Notes";
const description = "Transcribe recordings, find decisions, and keep track of who promised what by when.";

export const metadata = {
  metadataBase: new URL("https://meetmind-ai-notes.vercel.app"),
  title: {
    default: title,
    template: "%s | MeetMind",
  },
  description,
  alternates: {
    canonical: "/",
  },
  openGraph: { title, description, siteName: "MeetMind", type: "website", url: "/" },
  twitter: { card: "summary_large_image", title, description },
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
