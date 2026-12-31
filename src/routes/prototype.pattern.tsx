import { createFileRoute } from "@tanstack/react-router";
import { PatternPrototype, type View } from "../prototype/PatternPrototype";

export const Route = createFileRoute("/prototype/pattern")({
  validateSearch: ({
    variant,
    stations,
    sample,
    view,
  }): {
    variant: "A" | "B" | "C" | "D";
    stations?: number;
    sample?: "local" | "mixed";
    view?: View;
  } => ({
    view: view === "timetable" ? "timetable" : "diagram",
    sample: sample === "local" || sample === "mixed" ? sample : undefined,
    stations: stations === 18 ? 18 : undefined,
    variant: variant === "A" || variant === "B" || variant === "C" ? variant : "D",
  }),
  head: () => ({ meta: [{ title: "青葉線のダイヤ編集 | suji 試作" }] }),
  component: Editor,
});
function Editor() {
  const { variant, stations, sample, view } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PatternPrototype
      key={String(stations) + sample}
      sample={sample}
      view={view}
      onViewChange={(next) =>
        void navigate({ search: (prev) => ({ ...prev, view: next }), resetScroll: false })
      }
      extended={stations === 18}
      variant={variant}
      onSwitch={(next) =>
        void navigate({ search: { variant: next, stations, sample, view }, replace: true })
      }
    />
  );
}
