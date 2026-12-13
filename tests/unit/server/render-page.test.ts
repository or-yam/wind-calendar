import { expect, test, vi } from "vitest";
import page from "../../../server/render-page";
import { callHandler } from "../../helpers/nitro-mocks";

const renderIndex = vi.hoisted(() =>
  vi.fn(() => new Response("<!doctype html>app", { headers: { "content-type": "text/html" } })),
);
vi.mock("#wind-calendar/index-renderer", () => ({ default: renderIndex }));

const renderPage = async (event: Parameters<typeof page>[0]) => page(event);

test.each(["/", "/index.html", "/?locations=herzliya"])("renders the app for %s", async (path) => {
  renderIndex.mockClear();
  const response = await callHandler(renderPage, path);

  expect(renderIndex).toHaveBeenCalledOnce();
  expect(response.statusCode).toBe(200);
  expect(response.body).toBe("<!doctype html>app");
});

test.each([
  "/nope",
  "/api/nope",
  "/.well-known/oauth-protected-resource",
  "/.well-known/oauth-protected-resource/mcp",
  "/.well-known/oauth-authorization-server",
])("answers %s with a plain-text 404", async (path) => {
  renderIndex.mockClear();
  const response = await callHandler(renderPage, path);

  expect(renderIndex).not.toHaveBeenCalled();
  expect(response.statusCode).toBe(404);
  expect(response.headers["content-type"]).toBe("text/plain; charset=utf-8");
  expect(response.body).toBe("Not Found");
});
