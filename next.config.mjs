export default {
  distDir: process.env.QUIZ_BUILD_DIR || ".next",
  devIndicators: false,
  serverExternalPackages: ["postgres", "ably"],
  async rewrites() {
    return [
      "/admin",
      "/admin/game",
      "/admin/questions",
      "/admin/settings",
      "/tv",
      "/play",
      "/results",
    ].map((source) => ({ source, destination: "/" }));
  },
};
