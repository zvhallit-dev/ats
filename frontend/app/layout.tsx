import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Auth0Provider } from "@auth0/nextjs-auth0/client";
import { AuthProvider } from "@/lib/auth-context";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Xperts⁴ Recruit",
  description: "Xperts⁴ Recruit — recruitment ATS backoffice",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans antialiased`}>
        <Auth0Provider>
          <AuthProvider>{children}</AuthProvider>
        </Auth0Provider>
      </body>
    </html>
  );
}
