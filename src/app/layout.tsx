import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CareFlow HIMS — Hospital Information Management System",
  description:
    "End-to-end Hospital Information Management System covering Patient Registration, OPD Appointments, Consultations, IPD Admissions & Beds, Billing, and Discharge.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}

