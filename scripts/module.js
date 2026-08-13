const MODULE_ID = "grid-based-regions-default";

const GRID_BASED_TYPES = new Set(["circle", "cone", "ellipse", "emanation", "line"]);

function debug(...args) {
  if (game.settings.get(MODULE_ID, "debug")) console.log(`${MODULE_ID} |`, ...args);
}

function shouldForceGridBased(shape) {
  if (!shape || typeof shape !== "object" || shape.gridBased) return false;
  return GRID_BASED_TYPES.has(shape.type);
}

Hooks.on("init", () => {
  game.settings.register(MODULE_ID, "debug", {
    name: "Debug Logging",
    hint: "Log Region shape creation details to the console.",
    scope: "world",
    config: true,
    default: false,
    type: Boolean
  });
});

Hooks.on("preCreateRegionDocument", (region, data, options, userId) => {
  try {
    debug("preCreateRegionDocument fired", data);
    const shapes = data?.shapes;
    if (!Array.isArray(shapes) || shapes.length === 0) return;
    const next = shapes.map(shape => shouldForceGridBased(shape) ? { ...shape, gridBased: true } : shape);
    if (!next.some((shape, index) => shape !== shapes[index])) return;
    data.shapes = next;
    region.updateSource({ shapes: next });
    debug("Enabled gridBased on shapes:", next.filter(s => s.gridBased).map(s => s.type));
  }
  catch (err) {
    console.error(`${MODULE_ID} | Failed to enable gridBased on new Region shapes.`, err);
  }
});

Hooks.on("preUpdateRegionDocument", (region, data, options, userId) => {
  try {
    debug("preUpdateRegionDocument fired", data);
    const shapes = data?.shapes;
    if (!Array.isArray(shapes) || shapes.length === 0) return;
    const existingCount = region.shapes.length;
    let changed = false;
    for (let index = existingCount; index < shapes.length; index++) {
      if (shouldForceGridBased(shapes[index])) {
        shapes[index].gridBased = true;
        changed = true;
      }
    }
    if (changed) debug("Enabled gridBased on shapes added to existing Region:", shapes.slice(existingCount).map(s => s.type));
  }
  catch (err) {
    console.error(`${MODULE_ID} | Failed to enable gridBased on new Region shapes.`, err);
  }
});
