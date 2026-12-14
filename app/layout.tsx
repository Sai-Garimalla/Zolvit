import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DirectoryHub — MySQL Records Management",
  description:
    "Full-stack Student & Employee Management System powered by Next.js, React, Tailwind CSS, and MySQL.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
