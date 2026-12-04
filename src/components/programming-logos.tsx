import { Braces } from "lucide-react";
import { siHtml5, siPython, siScratch } from "simple-icons";

type BrandIcon = { title: string; path: string; hex: string };

function BrandMark({ icon }: { icon: BrandIcon }) {
  return (
    <svg viewBox="0 0 24 24" className="size-10" role="img" aria-label={`Logo de ${icon.title}`}>
      <path d={icon.path} fill={`#${icon.hex}`} />
    </svg>
  );
}

export function ProgrammingLogos() {
  return (
    <div className="relative hidden w-full max-w-[290px] justify-center lg:flex" aria-label="Lenguajes y herramientas de programación">
      <div aria-hidden="true" className="absolute inset-4 rounded-[2.5rem] border border-dashed border-accent/30" />
      <div className="relative grid grid-cols-2 gap-3 rounded-[2.5rem] border border-primary-foreground/15 bg-primary-foreground/10 p-5 shadow-2xl backdrop-blur-sm">
        <div className="flex min-h-28 -rotate-3 flex-col items-center justify-center gap-2 rounded-2xl bg-card p-4 text-card-foreground shadow-lg">
          <BrandMark icon={siScratch} />
          <span className="text-xs font-extrabold">Scratch</span>
        </div>
        <div className="flex min-h-28 translate-y-3 rotate-2 flex-col items-center justify-center gap-2 rounded-2xl bg-card p-4 text-card-foreground shadow-lg">
          <BrandMark icon={siPython} />
          <span className="text-xs font-extrabold">Python</span>
        </div>
        <div className="flex min-h-28 -translate-y-1 rotate-2 flex-col items-center justify-center gap-2 rounded-2xl bg-card p-4 text-card-foreground shadow-lg">
          <div className="relative flex size-10 items-center justify-center text-primary">
            <Braces aria-hidden="true" className="size-10" strokeWidth={1.8} />
            <span aria-hidden="true" className="absolute font-mono text-[9px] font-bold">IF</span>
          </div>
          <span className="text-xs font-extrabold">Pseudocódigo</span>
        </div>
        <div className="flex min-h-28 -rotate-2 flex-col items-center justify-center gap-2 rounded-2xl bg-card p-4 text-card-foreground shadow-lg">
          <BrandMark icon={siHtml5} />
          <span className="text-xs font-extrabold">HTML</span>
        </div>
        <p className="col-span-2 pt-1 text-center text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground/80">Imagina · programa · crea</p>
      </div>
    </div>
  );
}
