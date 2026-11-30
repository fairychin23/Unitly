import type { ReactNode } from 'react';

type PageHeaderProps = {
  title: string;
  children?: ReactNode;
};

/** Page title on a full-width logo-blue block (see .title-band in index.css). */
export default function PageHeader({ title, children }: PageHeaderProps) {
  return (
    <div className="title-band space-y-2 pt-8 pb-9 text-white sm:pt-12 sm:pb-12">
      <h1 className="font-serif text-4xl leading-tight font-bold tracking-[0.01em] sm:text-5xl">{title}</h1>
      {children && <p className="max-w-prose text-sm text-ice sm:text-base">{children}</p>}
    </div>
  );
}
