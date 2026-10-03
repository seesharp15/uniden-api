import { defineConfig } from "vitepress";

// The site: one page per topic, one per model, the library pages, and a generated page per
// command. docs/commands/ is written by scripts/gen-docs.mjs from src/data/commands.json; do not
// edit it by hand.

const guide = [
  { text: "Introduction", link: "/" },
  { text: "Operating the radio", link: "/operating" },
  { text: "Sources", link: "/sources" },
];

const protocol = [
  { text: "Protocol", link: "/protocol" },
  { text: "State and display", link: "/state-and-display" },
  { text: "Lists and menus", link: "/lists-and-menus" },
  { text: "Analysis and streams", link: "/analysis-and-streams" },
  { text: "Hidden and debug features", link: "/hidden-and-debug" },
  { text: "Errata", link: "/errata" },
];

const models = [
  { text: "Overview", link: "/models/" },
  { text: "SDS100", link: "/models/sds100" },
  { text: "SDS150", link: "/models/sds150" },
  { text: "SDS200", link: "/models/sds200" },
  { text: "BCD436HP", link: "/models/bcd436hp" },
  { text: "BCD536HP", link: "/models/bcd536hp" },
  { text: "HomePatrol-1 and -2", link: "/models/homepatrol" },
  { text: "BCD396T (legacy)", link: "/models/bcd396t" },
];

const library = [
  { text: "Using uniden-api", link: "/library" },
  { text: "The emulator", link: "/emulator" },
  { text: "HTTP service and clients", link: "/http" },
];

export default defineConfig({
  title: "uniden-api",
  description:
    "Unofficial knowledge base for the remote protocol of Uniden HomePatrol-family scanners: specification, library, emulator, every claim cited.",
  base: "/uniden-api/",
  lang: "en-US",
  lastUpdated: false,
  ignoreDeadLinks: false,
  // The README is for people browsing the folder on GitHub, not a page of the site.
  srcExclude: ["README.md"],
  markdown: {
    // Protocol placeholders such as <level> appear in prose, including in the generated command
    // pages. With raw HTML off they render as text instead of being parsed as Vue tags.
    html: false,
  },
  themeConfig: {
    nav: [
      { text: "Guide", items: guide },
      { text: "Protocol", items: protocol },
      { text: "Commands", link: "/commands/" },
      { text: "Models", items: models },
      { text: "Files", link: "/files-and-card" },
      { text: "Library", items: library },
    ],
    sidebar: [
      { text: "Guide", items: guide },
      { text: "Protocol", items: protocol },
      { text: "Commands", items: [{ text: "Command specification", link: "/commands/" }] },
      { text: "Models", items: models },
      { text: "Files", items: [{ text: "Files and the SD card", link: "/files-and-card" }] },
      { text: "The library", items: library },
    ],
    search: { provider: "local" },
    outline: [2, 3],
    socialLinks: [{ icon: "github", link: "https://github.com/seesharp15/uniden-api" }],
    footer: {
      message:
        "Unofficial. Not affiliated with or endorsed by Uniden. Product names are trademarks of their owners, used only to identify the hardware.",
      copyright: "MIT licensed",
    },
  },
});
