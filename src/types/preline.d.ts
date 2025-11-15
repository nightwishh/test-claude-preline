declare module "preline" {
  export function initComponents(): void;

  // If you're also using named exports like HSCopyMarkup, you can add them too:
  export const HSCopyMarkup: any;
  export const HSAccordion: any;
  // ... add other exports as needed
}
