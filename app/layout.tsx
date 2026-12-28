import "@fontsource/barlow-condensed/800.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/800.css";
import "./style.css";
export const metadata = {
  title: "Kneoppardy! • Spelstudion",
  applicationName: "Kneoppardy!",
  icons: {
    icon: "/icon.svg?v=kneoppardy",
    apple: "/icon-180.png?v=kneoppardy",
  },
  appleWebApp: { capable: true, title: "Kneoppardy!" },
  description: "En svensk frågesport för hela rummet",
};
export const viewport = {
  themeColor: "#07142f",
  width: "device-width",
  initialScale: 1,
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sv">
      <body>{children}</body>
    </html>
  );
}
