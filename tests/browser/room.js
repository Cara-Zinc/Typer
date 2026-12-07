async (page) => {
  const assert = (value, message) => { if (!value) throw new Error(message); };
  await page.setViewportSize({ width: 1920, height: 1280 });
  await page.getByRole("button", { name: "Habit", exact: true }).click();
  await page.getByRole("button", { name: "Room", exact: true }).click();
  const switchCompanion = page.getByRole("button", { name: "Switch companion" });
  if (await switchCompanion.isVisible()) await switchCompanion.click();
  const all = page.getByRole("button", { name: "All 12 Companions" });
  if (await all.isVisible()) await all.click();
  await page.getByRole("heading", { name: "Literary Companions" }).waitFor();
  assert(await page.getByRole("button", { name: /Poe.*Raven/ }).isVisible(), "New main-branch companion available");
  await page.screenshot({ path: "output/playwright/companions.png" });
  await page.getByRole("button", { name: /Poe.*Raven/ }).click();
  await page.getByRole("button", { name: "Adopt Poe" }).click();
  await page.getByRole("button", { name: "Switch companion" }).waitFor();
  await page.getByRole("tab", { name: "Feed", exact: true }).click();
  await page.screenshot({ path: "output/playwright/feed.png" });
  await page.getByRole("tab", { name: "Furnish", exact: true }).click();
  const furniture = page.locator(".cursor-grab:visible").first();
  const original = await page.evaluate(() => JSON.parse(window.__test.files["/test/app/pets/room.json"]).items[0]);
  let bounds = await furniture.boundingBox();
  await page.mouse.move(bounds.x + 10, bounds.y + 10);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 50, bounds.y + 10, { steps: 5 });
  await page.screenshot({ path: "output/playwright/room-grid-drag.png" });
  await page.mouse.up();
  await page.waitForFunction(original => JSON.parse(window.__test.files["/test/app/pets/room.json"]).items[0].x === original.x + 40, original);
  const placed = await page.evaluate(() => window.__test.files["/test/app/pets/room.json"]);
  bounds = await furniture.boundingBox();
  await page.mouse.move(bounds.x + 10, bounds.y + 10);
  await page.mouse.down();
  await page.mouse.move(bounds.x + 170, bounds.y + 50, { steps: 5 });
  await page.mouse.up();
  assert(await page.evaluate(() => window.__test.files["/test/app/pets/room.json"]) === placed, "Overlapping drop rejected");
  await page.getByRole("tab", { name: "Visit", exact: true }).click();
  await page.screenshot({ path: "output/playwright/room.png" });
  await page.getByRole("button", { name: "Switch companion" }).click();
  await page.getByRole("button", { name: "All 12 Companions" }).waitFor();
  await page.getByRole("button", { name: "Return", exact: true }).click();
  await page.getByRole("button", { name: "Rewards", exact: true }).click();
  for (const name of ["Shop", "Slot", "Owned", "Redeemed"]) {
    await page.getByRole("tab", { name, exact: true }).click();
    assert(await page.getByRole("tab", { name, exact: true }).getAttribute("aria-selected") === "true", name + " accessible");
  }
  const persisted = await page.evaluate(() => ({
    pet: window.__test.files["/test/app/pets/pet.json"],
    tasks: window.__test.files["/test/app/habits/task_log.json"],
    tokens: window.__test.files["/test/app/habits/tokens.json"],
    room: window.__test.files["/test/app/pets/room.json"],
  }));
  await page.reload();
  await page.getByRole("button", { name: "Habit", exact: true }).waitFor();
  assert(await page.getByRole("button", { name: "Habit", exact: true }).getAttribute("aria-current") === "page", "Last workspace restored");
  assert(await page.evaluate(p => {
    const before = JSON.parse(p.pet);
    const after = JSON.parse(window.__test.files["/test/app/pets/pet.json"]);
    const identity = ["kindId", "name", "mbti", "adoptedAt"].every(k => before[k] === after[k]);
    const unchanged = ["tasks", "tokens", "room"].every(k => {
      const paths = { room: "/test/app/pets/room.json", tasks: "/test/app/habits/task_log.json", tokens: "/test/app/habits/tokens.json" };
      return window.__test.files[paths[k]] === p[k];
    });
    return identity && unchanged;
  }, persisted), "Persisted user files survive restart (hunger/lastTick may settle)");
  return ["12-companion roster including new main artwork", "Adoption, rematch and Feed entry", "Main grid snapping and blocked overlap", "All reward modes accessible", "Last workspace and persisted files retained"];
}
