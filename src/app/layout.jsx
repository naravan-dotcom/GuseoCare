import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({
  src: "../fonts/GeistVF.woff2",
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

const geistMono = localFont({
  src: "../fonts/GeistMonoVF.woff2",
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

export const metadata = {
  title: {
    default: "GuseoCare - SIMRS Universitas Guseo",
    template: "%s | GuseoCare",
  },
  description:
    "Sistem Informasi Manajemen Rumah Sakit Pendidikan Universitas Guseo untuk layanan janji temu, rekam medis, dan farmasi terpadu.",
  icons: {
    icon: "/guseocare-logo.png",
    shortcut: "/guseocare-logo.png",
    apple: "/guseocare-logo.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}