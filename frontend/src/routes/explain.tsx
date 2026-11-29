
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/explain")({
  beforeLoad: () => {
    throw redirect({ to: "/dashboard", replace: true });
  },
});
  