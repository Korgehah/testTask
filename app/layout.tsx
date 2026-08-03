import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Вертикальная лента — прототип",
  description:
    "Минимальный прототип ленты коротких видео: scroll-snap, автоплей, предзагрузка, виртуализация.",
};

// viewportFit=cover + height 100dvh нужны, чтобы контент корректно
// вёл себя под мобильной адресной строкой и панелями браузера.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
