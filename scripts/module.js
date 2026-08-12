const MODULE_ID = "grid-based-regions-default";

const FALLBACK_GRID_BASED_TYPES = new Set(["circle", "cone", "ellipse", "emanation", "line"]);

function supportsGridBased(type) {
  try {
    const model = foundry.data.BaseShapeData.TYPES?.[type];
    return !!model && Object.hasOwn(model.schema.fields, "gridBased");
  }
  catch {
    return FALLBACK_GRID_BASED_TYPES.has(type);
  }
}

function shouldForceGridBased(shape) {
  if (!shape || typeof shape !== "object" || shape.gridBased) return false;
  return supportsGridBased(shape.type);
}

Hooks.on("preCreateRegionDocument", (region, data, options, userId) => {
  try {
    const shapes = data?.shapes;
    if (!Array.isArray(shapes) || shapes.length === 0) return;
    const next = shapes.map(shape => shouldForceGridBased(shape) ? { ...shape, gridBased: true } : shape);
    if (next.some((shape, index) => shape !== shapes[index])) region.updateSource({ shapes: next });
  }
  catch (err) {
    console.error(`${MODULE_ID} | Failed to enable gridBased on new Region shapes.`, err);
  }
});

Hooks.on("preUpdateRegionDocument", (region, data, options, userId) => {
  try {
    const shapes = data?.shapes;
    if (!Array.isArray(shapes) || shapes.length === 0) return;
    const existingCount = region.shapes.length;
    for (let index = existingCount; index < shapes.length; index++) {
      if (shouldForceGridBased(shapes[index])) shapes[index].gridBased = true;
    }
  }
  catch (err) {
    console.error(`${MODULE_ID} | Failed to enable gridBased on new Region shapes.`, err);
  }
});
