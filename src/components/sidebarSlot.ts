import { createContext, useContext } from 'react';

/**
 * The desktop sidebar has a slot at the top that the current page can fill (the calculator
 * puts the program and its years there). Layout provides the slot element and whether the
 * sidebar is collapsed to its icon rail; pages render into the slot with <SidebarContent>
 * from ./shell, and can fall back to inline navigation while it's collapsed.
 */
export interface SidebarState {
  slot: HTMLElement | null;
  collapsed: boolean;
}

export const SidebarSlotContext = createContext<SidebarState>({ slot: null, collapsed: false });

/** Whether the desktop sidebar is collapsed to its icon rail. */
export function useSidebarCollapsed(): boolean {
  return useContext(SidebarSlotContext).collapsed;
}
