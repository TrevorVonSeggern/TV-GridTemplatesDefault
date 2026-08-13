const MODULE_ID = "grid-based-regions-default";

const GRID_BASED_TYPES = new Set(["circle", "cone", "ellipse", "emanation", "line"]);

function forceShape(shape) {
  if (!shape || typeof shape !== "object" || shape.gridBased || !GRID_BASED_TYPES.has(shape.type)) return shape;
  return { ...shape, gridBased: true };
}

function debug(...args) {
  if (game.settings.get(MODULE_ID, "debug")) console.log(`${MODULE_ID} |`, ...args);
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

  const _createDocuments = RegionDocument.createDocuments;
  RegionDocument.createDocuments = async function (data, options) {
    if (Array.isArray(data)) data = data.map(d => d?.shapes ? { ...d, shapes: d.shapes.map(forceShape) } : d);
    debug("createDocuments patched:", data);
    return _createDocuments.call(this, data, options);
  };

  const _update = RegionDocument.prototype.update;
  RegionDocument.prototype.update = async function (data, options) {
    if (data?.shapes && Array.isArray(data.shapes)) {
      const existing = this.shapes.length;
      data.shapes = data.shapes.map((shape, index) => index >= existing ? forceShape(shape) : shape);
      debug("update patched, existing shapes:", existing, data.shapes);
    }
    return _update.call(this, data, options);
  };
});
