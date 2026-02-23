import type { Metadata } from "next";
import "./globals.css"; // <--- ESTA LÍNEA ES LA QUE ACTIVA TODO EL DISEÑO

export const metadata: Metadata = {
  title: "Pegatos Inventory Management",
  description: "Vet Clinic Inventory System",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Manrope:wght@200..800&display=swap" rel="stylesheet" />
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans bg-background-light text-slate-900 min-h-screen">
        {children}
      </body>
    </html>
  );
}