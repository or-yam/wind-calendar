import renderIndex from "#wind-calendar/index-renderer";
import { defineHandler } from "nitro";

export default defineHandler((event) => {
  const { pathname } = event.url;
  if (pathname === "/" || pathname === "/index.html") return renderIndex(event);

  return new Response("Not Found", {
    status: 404,
    statusText: "Not Found",
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
});
