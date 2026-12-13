declare module "#wind-calendar/index-renderer" {
  export default function renderIndex(event: import("nitro").H3Event): Response | Promise<Response>;
}
