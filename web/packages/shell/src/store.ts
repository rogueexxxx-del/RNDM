import { createStore } from "zustand/vanilla";
import type { ShellAction95, ShellState95 } from "./state";
import { shellReducer95 } from "./state";

export type ShellStoreState95 = ShellState95 & {
  dispatch: (action: ShellAction95) => void;
};
export function createShellStore95(initialState: ShellState95) {
  return createStore<ShellStoreState95>()((set) => ({
    ...initialState,
    dispatch: (action) => set((state) => shellReducer95(state, action)),
  }));
}
