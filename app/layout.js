import "./globals.css";

export const metadata = {
  title: "Finance Agent",
  description: "Personal finance dashboard"
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "Inter, Arial, sans-serif", background: "#f5f6f8", color: "#111827" }}>
        {children}
      </body>
    </html>
  );
}
