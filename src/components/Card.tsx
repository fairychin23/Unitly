import type { ReactNode } from 'react';

type CardProps = {
  children: ReactNode;
  className?: string;
};

/** White panel with a hairline border. */
export default function Card({ children, className = '' }: CardProps) {
  return <div className={`rounded-card border border-line bg-paper p-5 sm:p-6 ${className}`}>{children}</div>;
}
