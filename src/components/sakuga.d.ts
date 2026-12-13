import type { DetailedHTMLProps, HTMLAttributes } from "react";

type StrikeProps = DetailedHTMLProps<HTMLAttributes<HTMLElement>, HTMLElement> & {
  variant?: "generate" | "save" | "quiet";
  disabled?: boolean;
  busy?: boolean;
  block?: boolean;
};

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "sakuga-strike": StrikeProps;
    }
  }
}
