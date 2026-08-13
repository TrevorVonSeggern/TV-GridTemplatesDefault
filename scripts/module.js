const MODULE_ID = "grid-based-regions-default";

const GRID_BASED_TYPES = new Set(["circle", "cone", "ellipse", "emanation", "line"]);

function forceShape(shape) {
  if (!shape || typeof shape !== "object" || shape.gridBased || !GRID_BASED_TYPES.has(shape.type)) return shape;
  return { ...shape, gridBased: true };
}

function sanitizeElevation(data) {
  if (!data || typeof data !== "object" || data.elevation === undefined) return data;
  const clean = {};
  if (data.elevation && typeof data.elevation === "object") {
    for (const key of ["top", "bottom"]) {
      clean[key] = Number.isFinite(data.elevation[key]) ? data.elevation[key] : 0;
    }
  }
  else clean.top = clean.bottom = 0;
  return { ...data, elevation: clean };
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
    if (Array.isArray(data)) data = data.map(d => {
      const cleaned = d?.shapes ? { ...d, shapes: d.shapes.map(forceShape) } : d;
      return sanitizeElevation(cleaned);
    });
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
    return _update.call(this, sanitizeElevation(data), options);
  };

  const _prepareSceneControls = RegionLayer.prototype.prepareSceneControls;
  RegionLayer.prototype.prepareSceneControls = async function (...args) {
    const controls = await _prepareSceneControls.call(this, ...args);
    for (const group of controls) {
      for (const tool of group.tools ?? []) {
        if (tool.shapeData && GRID_BASED_TYPES.has(tool.shapeData.type)) tool.shapeData.gridBased = true;
      }
    }
    return controls;
  };

  const _createDragShapeData = RegionLayer.prototype._createDragShapeData;
  RegionLayer.prototype._createDragShapeData = function (...args) {
    const shape = _createDragShapeData.call(this, ...args);
    if (shape && GRID_BASED_TYPES.has(shape.type)) {
      if (shape.updateSource) shape.updateSource({ gridBased: true });
      else shape.gridBased = true;
    }
    return shape;
  };
});
