import { useContext, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { SidebarSlotContext } from './sidebarSlot';

/** Renders its children into the desktop sidebar's page slot (nothing on phones). */
export function SidebarContent({ children }: { children: ReactNode }) {
  const { slot } = useContext(SidebarSlotContext);
  return slot ? createPortal(children, slot) : null;
}
