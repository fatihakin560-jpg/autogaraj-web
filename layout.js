import "./globals.css";
import Link from "next/link";

export const metadata = {
  title: "deneyenesor | Sade Topluluk Forumu",
  description: "deneyenesor forumu: soru sor, yanıtla, deneyim paylaş.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="tr">
      <body>
        <header className="header">
          <div className="header-inner">
            <Link href="/" className="brand" aria-label="deneyenesor Ana Sayfa">
              <img
                src="/logo.svg"
                alt="deneyenesor logo"
                width={42}
                height={42}
                style={{ borderRadius: 10, display: "block" }}
              />
              <span>
                deneyene<span>sor</span>
              </span>
            </Link>
            <nav className="nav" aria-label="Forum Menü">
              <Link href="/">Konular</Link>
              <Link href="/kosullar">Kurallar</Link>
            </nav>
          </div>
        </header>

        <main className="container">{children}</main>

        <footer className="footer">
          deneyenesor ·{" "}
          <Link href="/kosullar" style={{ textDecoration: "underline" }}>
            KVKK, Kullanım Koşulları ve Çerez
          </Link>
        </footer>
      </body>
    </html>
  );
}
