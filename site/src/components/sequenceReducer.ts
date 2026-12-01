// Pure step reducer for the specimen diagram sequence.
// Steps: 0 bug-found, 1 measured, 2 fixed, 3 verified.

export type SpecimenStep = 0 | 1 | 2 | 3;

export type SpecimenEvent =
  | { readonly type: "advance" }
  | { readonly type: "reduced-motion" };

export function sequenceReducer(
  step: SpecimenStep,
  event: SpecimenEvent,
): SpecimenStep {
  switch (event.type) {
    case "advance":
      switch (step) {
        case 0:
          return 1;
        case 1:
          return 2;
        case 2:
        case 3:
          return 3;
      }
      return 3;
    case "reduced-motion":
      return 3;
  }
}
