/** Carries files dropped on the home page over to the chosen tool, in memory only. */
let pending: File[] = [];
export const setHandoff = (files: File[]) => { pending = files; };
export const peekHandoff = () => pending;
export const clearHandoff = () => { pending = []; };
