export const scales = [1, 1.5, 2, 3];
export const spacingRange = { min: 48, max: 128, step: 8 };
export const defaultSettings = { scale: 1, spacing: 80 };
export type DiagramSettings = typeof defaultSettings;

export function diagramSettings(scale: unknown, spacing: unknown): DiagramSettings {
  const { min, max, step } = spacingRange;
  return {
    scale: typeof scale === "number" && scales.includes(scale) ? scale : defaultSettings.scale,
    spacing:
      typeof spacing === "number" &&
      spacing >= min &&
      spacing <= max &&
      (spacing - min) % step === 0
        ? spacing
        : defaultSettings.spacing,
  };
}
