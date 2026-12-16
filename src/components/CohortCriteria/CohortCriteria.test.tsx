import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CohortCriteria, { type Props } from "./CohortCriteria";
import {
  getSearchItemKey,
  type SearchItem,
} from "../../api/graphql/queries/resolveTerms";
import {
  DEFAULT_VALUE_REFINEMENT,
  type ValueRefinementValue,
} from "../Refinement/ValueRefinement";
import type {
  Criteria,
  CriteriaKind,
} from "../../hooks/useCohortSummary";

// ----------------------------------------------------------------------

const term = (id: string, label: string): SearchItem => ({
  __typename: "Term",
  id,
  label,
  category: "biolink:PhenotypicFeature",
  description: null,
  synonyms: null,
  bdc: { studyCount: 0, studies: [], variableNames: [] },
});

const hypertension = term("HP:0000822", "Hypertension");
const diabetes = term("MONDO:0005015", "Diabetes mellitus");
const smoking = term("HP:0034430", "Smoking");

const systolicBp: SearchItem = {
  __typename: "BdcConcept",
  conceptType: "bdc:systolic_bp",
  displayLabel: "Systolic blood pressure",
  bdchmType: "observation",
  studyCount: 12,
  studies: [],
};

const criteriaOf = (overrides: Partial<Criteria> = {}): Criteria => ({
  include: [],
  exclude: [],
  match: "all",
  ...overrides,
});

/** onRemove is curried by kind; each kind gets its own spy. */
const setup = (
  criteria: Criteria,
  props: Partial<Pick<Props, "showRefinement" | "refinements">> = {},
) => {
  const removeFns: Record<CriteriaKind, jest.Mock> = {
    include: jest.fn(),
    exclude: jest.fn(),
  };
  const onRemove = jest.fn((kind: CriteriaKind) => removeFns[kind]);
  const onMatchChange = jest.fn();
  const onRefinementChange = jest.fn();
  const user = userEvent.setup();

  render(
    <CohortCriteria
      criteria={criteria}
      onRemove={onRemove}
      onMatchChange={onMatchChange}
      refinements={{}}
      onRefinementChange={onRefinementChange}
      {...props}
    />,
  );

  return { user, onRemove, removeFns, onMatchChange, onRefinementChange };
};

const section = (name: "Include" | "Exclude") =>
  screen.getByRole("region", { name });

// ----------------------------------------------------------------------

describe("CohortCriteria", () => {
  describe("header", () => {
    it("labels the panel and describes its purpose", () => {
      setup(criteriaOf());

      expect(
        screen.getByRole("region", { name: "Cohort Criteria" }),
      ).toBeInTheDocument();
      expect(
        screen.getByText(
          "Define who should and should not be part of this cohort.",
        ),
      ).toBeInTheDocument();
    });

    it.each([
      [criteriaOf(), "0 criteria"],
      [criteriaOf({ include: [hypertension] }), "1 criterion"],
      [criteriaOf({ exclude: [smoking] }), "1 criterion"],
      [
        criteriaOf({ include: [hypertension, diabetes], exclude: [smoking] }),
        "3 criteria",
      ],
    ])("counts include and exclude together (%#)", (criteria, label) => {
      setup(criteria);
      expect(screen.getByText(label)).toBeInTheDocument();
    });
  });

  describe("empty state", () => {
    it("shows guidance and no sections when nothing is selected", () => {
      setup(criteriaOf());

      expect(screen.getByText("No criteria added yet")).toBeInTheDocument();
      expect(
        screen.getByText(
          "Search above, then add a concept as Include or Exclude.",
        ),
      ).toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Include" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("region", { name: "Exclude" }),
      ).not.toBeInTheDocument();
    });

    it("hides the empty state once any criterion exists", () => {
      setup(criteriaOf({ exclude: [smoking] }));
      expect(
        screen.queryByText("No criteria added yet"),
      ).not.toBeInTheDocument();
    });
  });

  describe("sections", () => {
    it("lists each item under the section it belongs to", () => {
      setup(
        criteriaOf({ include: [hypertension, systolicBp], exclude: [smoking] }),
      );

      const include = section("Include");
      const exclude = section("Exclude");

      expect(within(include).getByText("Hypertension")).toBeInTheDocument();
      expect(
        within(include).getByText("Systolic blood pressure"),
      ).toBeInTheDocument();
      expect(within(include).queryByText("Smoking")).not.toBeInTheDocument();

      expect(within(exclude).getByText("Smoking")).toBeInTheDocument();
      expect(
        within(exclude).queryByText("Hypertension"),
      ).not.toBeInTheDocument();
    });

    it("shows the include empty text when only exclusions exist", () => {
      setup(criteriaOf({ exclude: [smoking] }));
      expect(
        within(section("Include")).getByText("No inclusion criteria added"),
      ).toBeInTheDocument();
    });

    it("shows the exclude empty text when only inclusions exist", () => {
      setup(criteriaOf({ include: [hypertension] }));
      expect(
        within(section("Exclude")).getByText("No exclusion criteria added"),
      ).toBeInTheDocument();
    });
  });

  describe("removing", () => {
    it("removes an included item through the include handler", async () => {
      const { user, onRemove, removeFns } = setup(
        criteriaOf({ include: [hypertension], exclude: [smoking] }),
      );

      await user.click(
        within(section("Include")).getByRole("button", { name: "Remove" }),
      );

      expect(onRemove).toHaveBeenCalledWith("include");
      expect(removeFns.include).toHaveBeenCalledTimes(1);
      expect(removeFns.include).toHaveBeenCalledWith(hypertension);
      expect(removeFns.exclude).not.toHaveBeenCalled();
    });

    it("removes an excluded item through the exclude handler", async () => {
      const { user, removeFns } = setup(
        criteriaOf({ include: [hypertension], exclude: [smoking] }),
      );

      await user.click(
        within(section("Exclude")).getByRole("button", { name: "Remove" }),
      );

      expect(removeFns.exclude).toHaveBeenCalledWith(smoking);
      expect(removeFns.include).not.toHaveBeenCalled();
    });

    it("removes the specific item clicked, not the first one", async () => {
      const { user, removeFns } = setup(
        criteriaOf({ include: [hypertension, diabetes] }),
      );

      const buttons = within(section("Include")).getAllByRole("button", {
        name: "Remove",
      });
      await user.click(buttons[1]);

      expect(removeFns.include).toHaveBeenCalledWith(diabetes);
    });
  });

  describe("match toggle", () => {
    const toggle = () =>
      screen.queryByRole("group", { name: "Inclusion logic" });

    it.each([
      ["no inclusions", criteriaOf({ exclude: [smoking] })],
      ["one inclusion", criteriaOf({ include: [hypertension] })],
      [
        "one inclusion plus exclusions",
        criteriaOf({ include: [hypertension], exclude: [smoking, diabetes] }),
      ],
    ])("is hidden with %s", (_, criteria) => {
      setup(criteria);
      expect(toggle()).not.toBeInTheDocument();
    });

    it("appears inside the Include section with two or more inclusions", () => {
      setup(criteriaOf({ include: [hypertension, diabetes] }));

      expect(
        within(section("Include")).getByRole("group", {
          name: "Inclusion logic",
        }),
      ).toBeInTheDocument();
      expect(
        screen.getByText("Include participants who match"),
      ).toBeInTheDocument();
    });

    it.each(["all", "any"] as const)(
      "marks %s as the selected option",
      (match) => {
        setup(criteriaOf({ include: [hypertension, diabetes], match }));

        const all = screen.getByRole("button", { name: "All" });
        const any = screen.getByRole("button", { name: "Any" });
        expect(all).toHaveAttribute("aria-pressed", String(match === "all"));
        expect(any).toHaveAttribute("aria-pressed", String(match === "any"));
      },
    );

    it("reports a change to the other option", async () => {
      const { user, onMatchChange } = setup(
        criteriaOf({ include: [hypertension, diabetes], match: "all" }),
      );

      await user.click(screen.getByRole("button", { name: "Any" }));

      expect(onMatchChange).toHaveBeenCalledTimes(1);
      expect(onMatchChange).toHaveBeenCalledWith("any");
    });

    it("ignores a click on the already-selected option", async () => {
      const { user, onMatchChange } = setup(
        criteriaOf({ include: [hypertension, diabetes], match: "all" }),
      );

      // An exclusive ToggleButtonGroup reports null when deselecting.
      await user.click(screen.getByRole("button", { name: "All" }));

      expect(onMatchChange).not.toHaveBeenCalled();
    });
  });

  describe("refinement", () => {
    const valueInputs = () =>
      screen.queryAllByRole("spinbutton", { name: "Value" });

    it("is hidden by default, as on the builder page", () => {
      setup(criteriaOf({ include: [hypertension], exclude: [smoking] }));
      expect(valueInputs()).toHaveLength(0);
    });

    it("shows one value input per criterion in both sections", () => {
      setup(
        criteriaOf({ include: [hypertension, systolicBp], exclude: [smoking] }),
        { showRefinement: true },
      );

      expect(
        within(section("Include")).getAllByRole("spinbutton", { name: "Value" }),
      ).toHaveLength(2);
      expect(
        within(section("Exclude")).getAllByRole("spinbutton", { name: "Value" }),
      ).toHaveLength(1);
    });

    it("starts empty when a criterion has no saved refinement", () => {
      setup(criteriaOf({ include: [hypertension] }), { showRefinement: true });
      expect(valueInputs()[0]).toHaveValue(null);
    });

    it("shows each criterion's own saved value", () => {
      const saved: ValueRefinementValue = {
        ...DEFAULT_VALUE_REFINEMENT,
        value: 140,
      };
      setup(criteriaOf({ include: [hypertension, diabetes] }), {
        showRefinement: true,
        refinements: { [getSearchItemKey(diabetes)]: saved },
      });

      const [first, second] = valueInputs();
      expect(first).toHaveValue(null);
      expect(second).toHaveValue(140);
    });

    it("reports a change with the edited item and the new value", async () => {
      const { user, onRefinementChange } = setup(
        criteriaOf({ include: [hypertension], exclude: [smoking] }),
        { showRefinement: true },
      );

      await user.type(
        within(section("Exclude")).getByRole("spinbutton", { name: "Value" }),
        "5",
      );

      expect(onRefinementChange).toHaveBeenCalledTimes(1);
      expect(onRefinementChange).toHaveBeenCalledWith(smoking, {
        ...DEFAULT_VALUE_REFINEMENT,
        value: 5,
      });
    });

    it("keeps the other fields of a saved refinement when one changes", async () => {
      const saved: ValueRefinementValue = {
        kind: "value",
        op: "lte",
        value: 3,
        unit: "g",
      };
      const { user, onRefinementChange } = setup(
        criteriaOf({ include: [hypertension] }),
        {
          showRefinement: true,
          refinements: { [getSearchItemKey(hypertension)]: saved },
        },
      );

      await user.clear(valueInputs()[0]);

      expect(onRefinementChange).toHaveBeenLastCalledWith(hypertension, {
        ...saved,
        value: null,
      });
    });
  });
});
