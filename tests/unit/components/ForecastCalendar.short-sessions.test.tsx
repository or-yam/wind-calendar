import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { createCalendarHarness, makeSession } from "../../helpers/forecast-calendar-render";
import { stubViewport } from "../../helpers/viewport";

let calendar: ReturnType<typeof createCalendarHarness>;
beforeEach(() => {
  stubViewport(1280);
  calendar = createCalendarHarness();
});
afterEach(() => {
  calendar.cleanup();
  vi.unstubAllGlobals();
});

const isHidden = (event: HTMLElement, selector: string) =>
  event.querySelector(selector)!.classList.contains("hidden");

function layout(id: string) {
  const event = calendar.event(id);
  return {
    height: event.style.height,
    time: isHidden(event, ".session-event__time"),
    directions: isHidden(event, ".session-event__directions"),
    location: isHidden(event, ".session-event__location"),
    badges: isHidden(event, ".session-event__badges"),
    wind: event.querySelector(".session-event__wind") !== null,
  };
}

it("drops the time row, then the direction row, but keeps the name and badge on short sessions", async () => {
  await calendar.render([
    makeSession("One", 6, 7),
    makeSession("Two", 9, 11),
    makeSession("Three", 13, 16),
  ]);

  expect(layout("One")).toEqual({
    height: "36px",
    time: true,
    directions: true,
    location: false,
    badges: false,
    wind: true,
  });
  expect(layout("Two")).toMatchObject({ height: "72px", time: true, directions: false });
  expect(layout("Three")).toMatchObject({ height: "108px", time: false, directions: false });
});

it("keeps the full aria-label including the time on a 1h session", async () => {
  await calendar.render([makeSession("One", 6, 7)]);
  expect(calendar.event("One").getAttribute("aria-label")).toContain("06:00 – 07:00");
  expect(calendar.event("One").querySelector(".session-event__location")?.className).toContain(
    "truncate",
  );
});
