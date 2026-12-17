export const contactStates = { NEW: "Nuevo", IN_PROGRESS: "En seguimiento", CLOSED: "Cerrado" } as const;
export type ContactState = keyof typeof contactStates;
