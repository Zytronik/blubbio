/** The colors a board is drawn in, as CSS color strings */
export interface Palette {
  /** Indexed by the engine's colors */
  bubbles: string[];
  board: string;
  line: string;
  aim: string;
  danger: string;
  text: string;
  font: string;
}
