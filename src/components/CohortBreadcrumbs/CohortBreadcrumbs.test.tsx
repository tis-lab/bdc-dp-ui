import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import CohortBreadcrumbs from "./CohortBreadcrumbs";

const renderAt = (path: "/build" | "/refine") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="build" element={<CohortBreadcrumbs current="build" />} />
        <Route path="refine" element={<CohortBreadcrumbs current="refine" />} />
      </Routes>
    </MemoryRouter>,
  );

it("on build, links home and marks build as current", () => {
  renderAt("/build");
  expect(screen.getByRole("link", { name: "Cohort Builder" })).toHaveAttribute(
    "href",
    "/",
  );
  expect(screen.getByText("Build a Cohort")).toHaveAttribute(
    "aria-current",
    "page",
  );
  expect(screen.queryByText("Refine Cohort")).not.toBeInTheDocument();
});

it("on refine, links home and build, marks refine as current", () => {
  renderAt("/refine");
  expect(screen.getByRole("link", { name: "Build a Cohort" })).toHaveAttribute(
    "href",
    "/build",
  );
  expect(screen.getByText("Refine Cohort")).toHaveAttribute(
    "aria-current",
    "page",
  );
});
