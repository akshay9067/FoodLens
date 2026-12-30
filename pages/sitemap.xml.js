export function getServerSideProps({ req, res }) {
  const protocol = req.headers["x-forwarded-proto"] === "https" ? "https" : "http";
  const origin = new URL(process.env.SITE_URL || protocol + "://" + req.headers.host).origin;
  const urls = ["/", "/scan", "/tracker", "/login", "/profile"]
    .map(path => "<url><loc>" + origin + path + "</loc></url>")
    .join("\n");
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.end('<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + urls + "\n</urlset>");
  return { props: {} };
}

export default function Sitemap() {
  return null;
}
