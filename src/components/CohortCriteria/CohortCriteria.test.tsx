import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import CohortCriteria, { type Props } from "./CohortCriteria";
import { type SearchItem } from "../../api/graphql/queries/resolveTerms";
import {
  DEFAULT_VALUE_REFINEMENT,
  type ValueRefinementValue,
} from "../Refinement/ValueRefinement";
import { getSearchItemKey } from "../../utils/searchItem";
import { Criteria, CriteriaKind } from "../../utils/criteria";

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
    // Only measurements with known units get value inputs; see unitsFor.
    const bmi: SearchItem = {
      __typename: "BdcConcept",
      conceptType: "OBA:2045455",
      displayLabel: "Body mass index",
      bdchmType: "observation",
      studyCount: 4,
      studies: [],
    };
    const glucose: SearchItem = {
      __typename: "Term",
      id: "OMOP:4156660",
      label: "Glucose",
      category: "biolink:ClinicalMeasurement",
      description: null,
      synonyms: null,
      bdc: { studyCount: 0, studies: [], variableNames: [] },
    };

    const valueInputs = () =>
      screen.queryAllByRole("spinbutton", { name: "Value" });

    const refined = (
      overrides: Partial<ValueRefinementValue>,
    ): ValueRefinementValue => ({ ...DEFAULT_VALUE_REFINEMENT, ...overrides });

    it("is hidden by default, as on the builder page", () => {
      setup(criteriaOf({ include: [bmi], exclude: [glucose] }));
      expect(valueInputs()).toHaveLength(0);
    });

    it("shows a value input for each measurement in both sections", () => {
      setup(criteriaOf({ include: [bmi, hypertension], exclude: [glucose] }), {
        showRefinement: true,
      });

      expect(
        within(section("Include")).getAllByRole("spinbutton", {
          name: "Value",
        }),
      ).toHaveLength(1);
      expect(
        within(section("Exclude")).getAllByRole("spinbutton", {
          name: "Value",
        }),
      ).toHaveLength(1);
    });

    it("shows a condition as present, with no value input", () => {
      setup(criteriaOf({ include: [hypertension] }), { showRefinement: true });

      expect(valueInputs()).toHaveLength(0);
      expect(
        within(section("Include")).getByText("Present"),
      ).toBeInTheDocument();
    });

    it("marks a measurement with no units as present only", () => {
      setup(criteriaOf({ include: [systolicBp] }), { showRefinement: true });

      expect(valueInputs()).toHaveLength(0);
      expect(
        within(section("Include")).getByText("Present"),
      ).toBeInTheDocument();
      expect(
        within(section("Include")).getByRole("img", {
          name: "Value filtering not available",
        }),
      ).toBeInTheDocument();
    });

    it("words each section's criteria by whether they include or exclude", () => {
      setup(criteriaOf({ include: [hypertension], exclude: [smoking] }), {
        showRefinement: true,
      });

      expect(
        within(section("Include")).getByText("Present"),
      ).toBeInTheDocument();
      expect(
        within(section("Exclude")).getByText(
          "NOT Present or IS (Absent or null)",
        ),
      ).toBeInTheDocument();
      expect(within(section("Exclude")).queryByText("Present")).toBeNull();
    });

    it("starts empty when a measurement has no saved refinement", () => {
      setup(criteriaOf({ include: [bmi] }), { showRefinement: true });
      expect(valueInputs()[0]).toHaveValue(null);
    });

    it("shows each measurement's own saved value", () => {
      setup(criteriaOf({ include: [bmi, glucose] }), {
        showRefinement: true,
        refinements: { [getSearchItemKey(glucose)]: refined({ value: 140 }) },
      });

      const [first, second] = valueInputs();
      expect(first).toHaveValue(null);
      expect(second).toHaveValue(140);
    });

    it("reports a change with the edited item and the new value", async () => {
      const { user, onRefinementChange } = setup(
        criteriaOf({ include: [bmi], exclude: [glucose] }),
        { showRefinement: true },
      );

      await user.type(
        within(section("Exclude")).getByRole("spinbutton", { name: "Value" }),
        "5",
      );

      expect(onRefinementChange).toHaveBeenCalledTimes(1);
      expect(onRefinementChange).toHaveBeenCalledWith(
        glucose,
        refined({ value: 5 }),
      );
    });

    it("keeps the other fields of a saved refinement when one changes", async () => {
      const saved = refined({ op: "lte", value: 3, unit: "kg/m2" });
      const { user, onRefinementChange } = setup(
        criteriaOf({ include: [bmi] }),
        {
          showRefinement: true,
          refinements: { [getSearchItemKey(bmi)]: saved },
        },
      );

      await user.clear(valueInputs()[0]);

      expect(onRefinementChange).toHaveBeenLastCalledWith(bmi, {
        ...saved,
        value: null,
      });
    });

    it("clears every field of a measurement's refinement at once", async () => {
      const saved = refined({ op: "between", value: 18, upperValue: 25 });
      const { user, onRefinementChange } = setup(
        criteriaOf({ include: [bmi] }),
        {
          showRefinement: true,
          refinements: { [getSearchItemKey(bmi)]: saved },
        },
      );

      await user.click(
        screen.getByRole("button", {
          name: "Clear values for Body mass index",
        }),
      );

      expect(onRefinementChange).toHaveBeenCalledWith(
        bmi,
        DEFAULT_VALUE_REFINEMENT,
      );
    });
  });
});
