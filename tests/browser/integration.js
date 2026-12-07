async (page) => {
  const passed = [];
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const nav = name => page.getByRole("navigation", { name: "Primary workflow" }).getByRole("button", { name, exact: true });
  const files = () => page.evaluate(() => ({
    tokens: JSON.parse(window.__test.files["/test/app/habits/tokens.json"]).tokens,
    tasks: JSON.parse(window.__test.files["/test/app/habits/task_log.json"]),
    activity: JSON.parse(window.__test.files["/test/app/habits/activity_log.json"] || '{"days":{}}'),
  }));
  const start = async (minutes = 5) => {
    await page.getByRole("button", { name: "Start Lock-In" }).click();
    await page.getByRole("spinbutton").fill(String(minutes));
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.locator(".lock-in-active").waitFor();
  };
  const end = async () => {
    await page.getByRole("button", { name: "End", exact: true }).click();
    await page.getByRole("button", { name: "End anyway" }).click();
    await page.getByRole("navigation", { name: "Primary workflow" }).waitFor();
  };

  assert((await nav("Library").getAttribute("aria-current")) === "page", "First run must use Library");
  assert((await files()).tokens === 20, "Fixture token baseline");
  await nav("Typer").click();
  await page.locator("textarea.typer-capture").fill("one two three four five");
  await page.waitForFunction(() => Object.values(JSON.parse(window.__test.files["/test/app/habits/activity_log.json"] || '{"days":{}}').days).some(d => d.wordsWritten === 5));
  await page.getByRole("button", { name: "Collapse chapters sidebar" }).click();
  await page.getByRole("button", { name: "Expand chapters sidebar" }).waitFor();
  await nav("Habit").click();
  assert((await page.locator(".habits-briefing").textContent()).includes("Read time"), "Reading time must not be labelled Focus");
  await page.keyboard.press("ArrowRight");
  await page.getByRole("button", { name: "Room", exact: true }).click();
  assert((await page.locator("main").first().innerText()).includes("1 / 12"), "Hidden onboarding must ignore navigation keys");
  await page.keyboard.press("ArrowRight");
  assert((await page.locator("main").first().innerText()).includes("2 / 12"), "Visible onboarding responds to keys");
  await nav("Typer").click();
  assert(await page.locator("textarea.typer-capture").inputValue() === "one two three four five", "Typer state survives Habit");
  passed.push("Real word deltas, mounted editor state, sidebar collapse, onboarding visibility");

  for (const [width, height] of [[1920,1280],[1180,820],[834,1194],[820,640]]) {
    await page.setViewportSize({ width, height });
    const layout = await page.evaluate(() => {
      const header = document.querySelector(".app-header");
      const buttons = [...header.querySelectorAll(".app-nav-button")];
      const box = element => element.getBoundingClientRect();
      const navBox = box(header.querySelector("nav"));
      const actions = box(header.querySelector(".app-actions"));
      return buttons.length === 4 && buttons.every(b => box(b).width >= b.scrollWidth - 1)
        && navBox.right <= actions.left + 1 && actions.right <= innerWidth
        && document.documentElement.scrollWidth <= innerWidth;
    });
    assert(layout, `Navigation fits ${width}x${height}`);
    await page.screenshot({ path: `output/playwright/header-${width}.png` });
  }
  await page.getByRole("button", { name: "Collapse top bar" }).click();
  await page.getByRole("button", { name: "Expand top bar" }).waitFor();
  await page.getByRole("button", { name: "Expand top bar" }).click();
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.keyboard.press("Escape");
  assert(await page.getByRole("menu").count() === 0, "Escape closes More menu");
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("menuitem", { name: "Dark theme" }).click();
  passed.push("Four-entry header at four sizes, collapse/expand, menu Escape and theme");

  await start();
  assert(await page.getByRole("navigation", { name: "Primary workflow" }).count() === 0, "Lock-In hides navigation");
  await page.waitForFunction(() => window.__test.audio?.loop && !window.__test.audio.paused);
  await page.getByRole("button", { name: "Mute audio", exact: true }).click();
  await page.waitForFunction(() => window.__test.audio.muted);
  await page.getByRole("slider", { name: "Audio volume" }).fill("0.2");
  await page.waitForFunction(() => window.__test.audio.volume === 0.2);
  await page.screenshot({ path: "output/playwright/lock-in-dark.png" });
  await page.getByRole("button", { name: "End", exact: true }).click();
  await page.getByRole("button", { name: "Stay", exact: true }).click();
  assert(await page.locator(".lock-in-active").count() === 1, "Stay preserves session");
  await end();
  assert((await files()).tokens === 20 && (await files()).tasks.length === 0, "Early exit must not reward");
  assert(await page.locator("textarea.typer-capture").inputValue() === "one two three four five", "Lock-In preserves draft");
  assert(await page.evaluate(() => !window.__test.win.fullscreen && !window.__test.win.top && window.__test.win.closable), "Window restored after early end");
  passed.push("Dark Lock-In, real audio playback/loop/mute/volume, stay/early exit, draft preservation");

  await page.evaluate(() => { window.__test.win.fullscreen = true; window.__test.win.top = true; });
  await start();
  await page.evaluate(() => window.__test.offset += 301000);
  await page.getByRole("heading", { name: "White Room released" }).waitFor();
  const completed = await files();
  assert(completed.tokens === 25 && completed.tasks.length === 1, "Completion rewards exactly once");
  assert(Object.values(completed.activity.days).reduce((n,d) => n+d.wordsWritten,0) === 5, "Focus reward does not fabricate words");
  assert(await page.evaluate(() => window.__test.win.fullscreen && window.__test.win.top), "Existing fullscreen/on-top restored");
  await page.getByRole("button", { name: "Return to Triptych" }).click();
  await nav("Habit").click();
  await page.getByRole("button", { name: "Overview", exact: true }).click();
  await page.getByText("1 entries", { exact: true }).waitFor();
  assert((await page.locator(".habits-briefing").textContent()).includes("Earned5"), "Reward refreshes real statistics immediately");
  await page.getByPlaceholder("e.g. Ran 5km · Finished chapter 3").fill("Manual entry after focus");
  await page.getByRole("button", { name: /Record.*Earn/ }).click();
  await page.getByText("2 entries", { exact: true }).waitFor();
  const manual = await files();
  assert(manual.tasks.length === 2 && manual.tasks.some(t => t.description.startsWith("Lock-In")), "Manual logging must preserve focus history");
  passed.push("Completion, exactly-once reward, real stats refresh, append-only history, preexisting window state");

  await nav("Typer").click();
  await page.evaluate(() => { window.__test.win.fullscreen = false; window.__test.win.top = false; });
  await start();
  await page.evaluate(() => window.__test.emit("tauri://close-requested"));
  await page.getByRole("button", { name: "Stay", exact: true }).click();
  await page.evaluate(() => window.__test.emit("tauri://close-requested"));
  await page.getByRole("button", { name: "Close app", exact: true }).click();
  await page.waitForFunction(() => window.__test.win.closed);
  assert((await files()).tasks.length === 2, "Close early must not reward");
  await page.evaluate(() => { window.__test.failWindow = true; });
  await start();
  await end();
  assert((await files()).tasks.length === 2, "API failure still permits in-app early exit");
  await page.evaluate(() => { window.__test.failWindow = false; });
  passed.push("Close-request confirmation and failed-window-API fallback (mocked native calls)");
  assert(errors.length === 0, errors.join("\n"));
  return passed;
}
