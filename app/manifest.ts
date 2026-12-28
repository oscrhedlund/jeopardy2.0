export default function manifest() {
  return {
    name: "Kneoppardy!",
    short_name: "Kneoppardy!",
    start_url: "/",
    display: "standalone",
    background_color: "#07142f",
    theme_color: "#07142f",
    icons: [
      {
        src: "/icon-192.png?v=kneoppardy",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png?v=kneoppardy",
        sizes: "512x512",
        type: "image/png",
      },
      { src: "/icon.svg?v=kneoppardy", sizes: "any", type: "image/svg+xml" },
    ],
    shortcuts: [
      { name: "Spelledare", url: "/admin" },
      { name: "Spela", url: "/play" },
    ],
  };
}
