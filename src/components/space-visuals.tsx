import { Link } from "@tanstack/react-router";
import { ArrowRight, BookOpen, Blocks, ClipboardList, Code2, FileText, GraduationCap, Sparkles } from "lucide-react";
import { SiPython, SiCplusplus, SiHtml5, SiJavascript } from "react-icons/si";
import { FaCss3Alt } from "react-icons/fa";
import { Button } from "@/components/ui/button";
import mascot from "@/assets/mascot.png";
import primaryImage from "@/assets/primary-classroom.webp.asset.json";
import technicalImage from "@/assets/technical-lab.webp.asset.json";
import secondaryImage from "@/assets/secondary-classroom.webp.asset.json";

export const spaceImages = { primary: primaryImage.url, secondary: secondaryImage.url, technical: technicalImage.url };

export function SpaceHero({ title, description, technical = false, home = false }: { title: string; description: string; technical?: boolean; home?: boolean }) {
  return <section className="relative isolate -mx-5 overflow-hidden bg-hero px-5 py-9 text-hero-foreground sm:-mx-8 sm:px-10 sm:py-12">
    {!home && <><img src={technical ? spaceImages.technical : spaceImages.primary} alt={technical ? "Estudiantes colaborando en un laboratorio de programación" : "Niños aprendiendo tecnología con un computador y un robot educativo"} className="absolute inset-0 -z-20 h-full w-full object-cover object-right" /><div className="absolute inset-0 -z-10 bg-hero/70 sm:bg-hero/35" /></>}
    <div className={home ? "relative min-h-56 sm:min-h-60" : "min-h-56 max-w-xl sm:min-h-60 sm:max-w-[48%]"}>
      <p className="mb-4 flex items-center gap-2 text-xs font-bold uppercase text-accent"><Sparkles className="size-4" />{home ? "Tecnología · Sistemas · Programación" : technical ? "Sistemas y programación" : "Explorar y descubrir"}</p>
      <h1 className={`font-display text-3xl font-extrabold leading-tight sm:text-4xl ${home ? "max-w-[65%] sm:text-5xl" : "max-w-xl"}`}>{title}</h1>
      <p className={`mt-4 text-base leading-7 text-hero-muted ${home ? "max-w-[65%] sm:max-w-xl" : "max-w-md"}`}>{description}</p>
      {home ? <><p className="mt-5 text-sm font-bold text-accent">Profesor Luis Pimienta</p><img src={mascot} alt="Mascota original del lápiz de Mi Aula Virtual" className="absolute right-0 top-12 h-36 w-24 object-contain sm:right-8 sm:top-0 sm:h-64 sm:w-44" /></> : <p className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-accent">{technical ? <Code2 className="size-4" /> : <Blocks className="size-4" />}{technical ? "5 cursos de formación técnica" : "Preescolar · Grados 1.º a 5.º"}</p>}
    </div>
  </section>;
}

export function CourseLogo({ name, large = false }: { name: string; large?: boolean }) {
  const size = large ? "size-12" : "size-6";
  const common = `${size} shrink-0`;
  if (name === "Python") return <SiPython aria-label="Python" className={`${common} text-brand-blue`} />;
  if (name === "C++") return <SiCplusplus aria-label="C++" className={`${common} text-brand-blue`} />;
  if (name === "HTML") return <SiHtml5 aria-label="HTML" className={`${common} text-brand-coral`} />;
  if (name === "CSS") return <FaCss3Alt aria-label="CSS" className={`${common} text-brand-blue`} />;
  if (name === "JavaScript") return <SiJavascript aria-label="JavaScript" className={`${common} text-warning-foreground`} />;
  if (["Word", "Excel", "PowerPoint"].includes(name)) return <span aria-label={name} className={`flex ${size} items-center justify-center rounded-md font-display font-extrabold text-hero-foreground ${name === "Excel" ? "bg-brand-green" : name === "PowerPoint" ? "bg-brand-coral" : "bg-brand-blue"}`}>{name.slice(0,1)}</span>;
  return <Code2 aria-label={name} className={`${common} text-primary`} />;
}

export function SpaceCards() {
  return <div className="grid gap-5 md:grid-cols-3">
    {([{ to: "/primaria", title: "Preescolar y básica primaria", description: "Preescolar y grados 1.º a 5.º.", tag: "Explorar y descubrir", image: spaceImages.primary, icon: Blocks, action: "Entrar al espacio" }, { to: "/bachillerato", title: "Bachillerato", description: "Grados 6.º a 11.º · Lecciones y actividades por periodo.", tag: "Aprender y crear", image: spaceImages.secondary, icon: GraduationCap, action: "Entrar al aula" }, { to: "/tecnico", title: "Formación técnica", description: "Ofimática, bases de datos, C++, Python y desarrollo web.", tag: "Desarrollar y construir", image: spaceImages.technical, icon: Code2, action: "Ver cursos" }] as const).map((space) => <article key={space.to} className="space-item flex overflow-hidden rounded-lg border border-border bg-card flex-col">
      <div className="relative flex h-44 items-center justify-center overflow-hidden bg-hero">{space.image ? <img src={space.image} alt="" className="h-full w-full object-cover object-right" /> : <img src={mascot} alt="" className="h-36 w-28 object-contain" />}<span className="absolute bottom-3 left-4 flex size-10 items-center justify-center rounded-lg bg-card text-primary"><space.icon className="size-5" /></span></div>
      <div className="flex flex-1 flex-col p-5"><p className="text-xs font-bold uppercase text-primary">{space.tag}</p><h3 className="mt-2 font-display text-xl font-bold">{space.title}</h3><p className="mb-6 mt-3 text-sm leading-6 text-muted-foreground">{space.description}</p><Button asChild className="mt-auto w-full"><Link to={space.to}>{space.action}<ArrowRight /></Link></Button></div>
    </article>)}
  </div>;
}

export function CurriculumStatus({ title }: { title: string }) {
  return <section className="mt-9 py-4"><p className="text-xs font-bold uppercase text-primary">Ruta de aprendizaje</p><h2 className="mt-2 font-display text-2xl font-bold">Contenido de {title}</h2><div className="mt-6 grid gap-4 sm:grid-cols-3">{[{ title: "Lecciones", icon: BookOpen }, { title: "Actividades prácticas", icon: FileText }, { title: "Evaluaciones", icon: ClipboardList }].map((item,index) => <article key={item.title} className="rounded-lg border border-border bg-card p-5"><div className="flex items-center justify-between"><item.icon className="size-7 text-primary" /><span className="font-display text-3xl font-bold text-muted-foreground/40">0{index+1}</span></div><h3 className="mt-5 font-display font-bold">{item.title}</h3><p className="mt-3 text-sm text-muted-foreground">Pendientes de programación docente.</p></article>)}</div></section>;
}