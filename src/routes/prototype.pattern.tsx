import { createFileRoute } from "@tanstack/react-router";
import { PatternPrototype, type View, type Screen } from "../prototype/PatternPrototype";

import { diagramSettings, type DiagramSettings } from "../prototype/diagramSettings";

export const Route = createFileRoute("/prototype/pattern")({
  validateSearch: ({
    variant,
    screen,
    stations,
    sample,
    view,
    scale,
    spacing,
  }): DiagramSettings & {
    variant: "A" | "B" | "C" | "D" | "E";
    screen?: Screen;
    stations?: number;
    sample?: "local" | "mixed";
    view?: View;
  } => ({
    ...diagramSettings(scale, spacing),
    view: view === "timetable" ? "timetable" : "diagram",
    sample: sample === "local" || sample === "mixed" ? sample : undefined,
    stations: stations === 18 ? 18 : undefined,
    screen: screen === "trains" ? "trains" : "patterns",
    variant:
      variant === "D" || variant === "A" || variant === "B" || variant === "C" ? variant : "E",
  }),
  head: () => ({ meta: [{ title: "青葉線のダイヤ編集 | suji 試作" }] }),
  component: Editor,
});
function Editor() {
  const { variant, screen, stations, sample, view, scale, spacing } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PatternPrototype
      key={String(stations) + sample}
      screen={screen}
      onScreenChange={(next) => void navigate({ search: (prev) => ({ ...prev, screen: next }) })}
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
