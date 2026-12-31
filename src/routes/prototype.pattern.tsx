import { createFileRoute } from "@tanstack/react-router";
import { PatternPrototype, type View } from "../prototype/PatternPrototype";

import { diagramSettings, type DiagramSettings } from "../prototype/diagramSettings";

export const Route = createFileRoute("/prototype/pattern")({
  validateSearch: ({
    variant,
    stations,
    sample,
    view,
    scale,
    spacing,
  }): DiagramSettings & {
    variant: "A" | "B" | "C" | "D";
    stations?: number;
    sample?: "local" | "mixed";
    view?: View;
  } => ({
    ...diagramSettings(scale, spacing),
    view: view === "timetable" ? "timetable" : "diagram",
    sample: sample === "local" || sample === "mixed" ? sample : undefined,
    stations: stations === 18 ? 18 : undefined,
    variant: variant === "A" || variant === "B" || variant === "C" ? variant : "D",
  }),
  head: () => ({ meta: [{ title: "青葉線のダイヤ編集 | suji 試作" }] }),
  component: Editor,
});
function Editor() {
  const { variant, stations, sample, view, scale, spacing } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PatternPrototype
      key={String(stations) + sample}
      sample={sample}
      view={view}
      settings={{ scale, spacing }}
      onSettingsChange={(next) =>
        void navigate({
          search: (prev) => ({ ...prev, ...next }),
          replace: true,
          resetScroll: false,
        })
      }
      onViewChange={(next) =>
        void navigate({ search: (prev) => ({ ...prev, view: next }), resetScroll: false })
      }
      extended={stations === 18}
      variant={variant}
      onSwitch={(next) =>
        void navigate({ search: (prev) => ({ ...prev, variant: next }), replace: true })
      }
    />
  );
}
