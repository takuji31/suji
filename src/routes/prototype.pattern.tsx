import { createFileRoute } from "@tanstack/react-router";
import { PatternPrototype } from "../prototype/PatternPrototype";

export const Route = createFileRoute("/prototype/pattern")({
  validateSearch: ({ variant }): { variant: "A" | "B" | "C" | "D" } => ({
    variant: variant === "A" || variant === "B" || variant === "C" ? variant : "D",
  }),
  head: () => ({ meta: [{ title: "青葉線のダイヤ編集 | suji 試作" }] }),
  component: Editor,
});
function Editor() {
  const { variant } = Route.useSearch();
  const navigate = Route.useNavigate();
  return (
    <PatternPrototype
      variant={variant}
      onSwitch={(next) => void navigate({ search: { variant: next }, replace: true })}
    />
  );
}
