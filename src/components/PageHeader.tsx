import type { ReactNode } from 'react';

/** The blue title band (see .title-band in index.css), spanning the full width of the main column. */
export function TitleBand({ children, className = '' }: { children?: ReactNode; className?: string }) {
  return <div className={`title-band ${className}`}>{children}</div>;
}

const column = 'mx-auto w-full px-4 sm:px-6 lg:px-10';

/** Standard page: blue band with the title, then the content column. */
export function Page({
  title,
  children,
  width = 'max-w-3xl',
}: {
  title: string;
  children: ReactNode;
  width?: string;
}) {
  return (
    <>
      <TitleBand>
        <div className={`${column} ${width} pt-8 pb-9 sm:pt-10 sm:pb-11`}>
          <h1 className="text-[2rem] leading-tight font-extrabold tracking-tight sm:text-[2.5rem]">{title}</h1>
        </div>
      </TitleBand>
      <section className={`${column} ${width} space-y-6 py-6 lg:py-8`}>{children}</section>
    </>
  );
}
