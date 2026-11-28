import "./globals.css";

export const metadata = {
  title: "WebsiteCare - Web Sitesi Sağlık ve Bakım Platformu",
  description: "Web sitelerinizin erişilebilirlik ve teknik durumunu tek bir panelden takip edin.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
