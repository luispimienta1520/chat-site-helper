import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  CalendarClock,
  ChevronDown,
  CircleDashed,
  ClipboardList,
  Code2,
  FileText,
  GraduationCap,
  Layers3,
  LockKeyhole,
  Menu,
  PanelTop,
  Rocket,
  Sparkles,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Home } from "lucide-react";
import mascot from "@/assets/mascot.png";
import { LessonDetails } from "@/components/lesson-details";
import { getPortalOverview, type PortalActivity, type PortalCourse, type PortalPeriodAccess, type PortalUnit } from "@/lib/portal.functions";

export const Route = createFileRoute("/bachillerato")({
  head: () => ({
    meta: [
      { title: "Bachillerato — Mi Aula Virtual de Programación" },
      { name: "description", content: "Actividades y quizzes de Programación y Tecnología para los grados 6.º a 11.º." },
      { property: "og:title", content: "Bachillerato — Mi Aula Virtual de Programación" },
      { property: "og:description", content: "Aprende, practica y crea en cada periodo escolar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AulaHome,
});

const CURRICULUM: PortalUnit[] = [
  { grade: 6, period: 1, topic: "Herramientas Informáticas I: creación y organización de información", tools: ["Word", "Excel", "PowerPoint"] },
  { grade: 6, period: 2, topic: "Pensamiento computacional y resolución de problemas", tools: ["Blocky Games"] },
  { grade: 6, period: 3, topic: "Introducción a la programación de videojuegos", tools: ["Scratch"] },
  { grade: 6, period: 4, topic: "Robótica virtual y programación de robots", tools: ["VEXcode VR"] },
  { grade: 7, period: 1, topic: "Herramientas Informáticas II: productividad y comunicación digital", tools: ["Word", "Excel", "PowerPoint"] },
  { grade: 7, period: 2, topic: "Programación por bloques y resolución de problemas", tools: ["Blocky Games"] },
  { grade: 7, period: 3, topic: "Diseño y programación de videojuegos", tools: ["Scratch"] },
  { grade: 7, period: 4, topic: "Programación y robótica virtual", tools: ["VEXcode VR"] },
  { grade: 8, period: 1, topic: "Herramientas informáticas III: análisis de datos, tablas, funciones y gráficas", tools: ["Word", "Excel", "PowerPoint"] },
  { grade: 8, period: 2, topic: "Lógica de programación y algoritmos", tools: ["PSeInt"] },
  { grade: 8, period: 3, topic: "Algoritmos y diagramas de flujo", tools: ["PSeInt"] },
  { grade: 8, period: 4, topic: "Robótica y programación de sistemas electrónicos", tools: ["Wokwi"] },
  { grade: 9, period: 1, topic: "Introducción al desarrollo de aplicaciones móviles", tools: ["MIT App Inventor"] },
  { grade: 9, period: 2, topic: "Programación de aplicaciones móviles interactivas", tools: ["MIT App Inventor"] },
  { grade: 9, period: 3, topic: "Fundamentos de bases de datos", tools: ["Microsoft Access"] },
  { grade: 9, period: 4, topic: "Bases de datos y lenguaje SQL", tools: ["Microsoft Access"] },
  { grade: 10, period: 1, topic: "Fundamentos de Python", tools: ["Python en Thonny"] },
  { grade: 10, period: 2, topic: "Estructuras de control y funciones en Python", tools: ["Python en Thonny"] },
  { grade: 10, period: 3, topic: "Fundamentos de bases de datos", tools: ["MySQL"] },
  { grade: 10, period: 4, topic: "Conexión Python + MySQL", tools: ["Python en Thonny", "XAMPP"] },
  { grade: 11, period: 1, topic: "Creación de sitios web", tools: ["HTML", "CSS", "VS Code"] },
  { grade: 11, period: 2, topic: "Aplicaciones web interactivas", tools: ["JavaScript", "VS Code"] },
  { grade: 11, period: 3, topic: "Bases de datos para aplicaciones web", tools: ["MySQL"] },
  { grade: 11, period: 4, topic: "Desarrollo de sistemas web con base de datos", tools: ["VS Code", "MySQL"] },
];

const PERIOD_COLORS = ["sky", "violet", "teal", "amber"] as const;
const SLOT_DEFS = [
  { kind: "practice", item: 1, title: "Actividad 1", icon: Code2 },
  { kind: "practice", item: 2, title: "Actividad 2", icon: Code2 },
  { kind: "practice", item: 3, title: "Actividad 3", icon: Code2 },
  { kind: "quiz", item: 1, title: "Quiz del periodo", icon: ClipboardList },
  { kind: "work", item: 1, title: "Trabajo final del periodo", icon: FileText },
] as const;

const TOOL_INFO: Record<string, { mark: string; color: string; description: string }> = {
  Word: { mark: "W", color: "bg-blue-700", description: "Crear y dar formato a documentos escritos." },
  Excel: { mark: "X", color: "bg-emerald-700", description: "Organizar datos, aplicar fórmulas y crear gráficos." },
  PowerPoint: { mark: "P", color: "bg-orange-600", description: "Diseñar presentaciones visuales." },
  "Blocky Games": { mark: "B", color: "bg-sky-700", description: "Resolver retos de lógica con programación por bloques." },
  Scratch: { mark: "S", color: "bg-orange-500", description: "Crear historias y videojuegos con bloques de código." },
  "VEXcode VR": { mark: "V", color: "bg-rose-700", description: "Programar y probar robots en un entorno virtual." },
  PSeInt: { mark: "P", color: "bg-amber-500", description: "Practicar algoritmos mediante pseudocódigo y diagramas." },
  Wokwi: { mark: "W", color: "bg-slate-800", description: "Simular circuitos y sistemas electrónicos." },
  "MIT App Inventor": { mark: "AI", color: "bg-lime-700", description: "Diseñar aplicaciones móviles con componentes visuales." },
  "Microsoft Access": { mark: "A", color: "bg-red-700", description: "Organizar información en bases de datos relacionales." },
  "Python en Thonny": { mark: "Py", color: "bg-sky-800", description: "Escribir y ejecutar programas en Python." },
  MySQL: { mark: "My", color: "bg-blue-800", description: "Consultar y administrar bases de datos relacionales." },
  XAMPP: { mark: "X", color: "bg-orange-700", description: "Preparar un entorno local para probar proyectos web." },
  HTML: { mark: "5", color: "bg-orange-700", description: "Definir la estructura del contenido de una página web." },
  CSS: { mark: "3", color: "bg-blue-700", description: "Definir colores, diseño y presentación de páginas web." },
  "VS Code": { mark: "<>", color: "bg-sky-700", description: "Escribir y organizar el código de los proyectos." },
  JavaScript: { mark: "JS", color: "bg-amber-500", description: "Agregar interacción y lógica a páginas web." },
};

function dateLabel(value: string | null) {
  if (!value) return "Fecha pendiente";
  return new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(new Date(value));
}

function activityState(activity: PortalActivity | undefined, migrationReady: boolean) {
  if (!migrationReady) return { label: "Configuración en preparación", tone: "muted" };
  if (!activity) return { label: "Aún no asignada", tone: "muted" };
  const now = Date.now();
  if (activity.opens_at && Date.parse(activity.opens_at) > now) return { label: "Programada", tone: "sky" };
  if (activity.kind === "quiz" && activity.due_at && Date.parse(activity.due_at) < now) return { label: "Cerrada", tone: "muted" };
  if (activity.kind !== "quiz" && activity.due_at && Date.parse(activity.due_at) < now) {
    const hoursLate = (now - Date.parse(activity.due_at)) / (60 * 60 * 1000);
    return { label: hoursLate <= 48 ? "Entrega tardía · tope 9" : "Entrega tardía · tope 8", tone: "amber" };
  }
  return { label: "Módulo en desarrollo", tone: "amber" };
}

function isPeriodOpen(access: PortalPeriodAccess | undefined) {
  if (!access?.enabled || !access.opens_at || !access.closes_at) return false;
  const now = Date.now();
  return Date.parse(access.opens_at) <= now && Date.parse(access.closes_at) >= now;
}

function periodState(access: PortalPeriodAccess | undefined) {
  if (!access?.enabled) return "Cerrado por docente";
  if (!access.opens_at || !access.closes_at) return "Periodo sin horario";
  const now = Date.now();
  if (Date.parse(access.opens_at) > now) return `Programado · abre ${dateLabel(access.opens_at)}`;
  if (Date.parse(access.closes_at) < now) return "Periodo cerrado";
  return `Abierto hasta ${dateLabel(access.closes_at)}`;
}

function AulaHome() {
  const getOverview = useServerFn(getPortalOverview);
  const [courses, setCourses] = useState<PortalCourse[]>([]);
  const [units, setUnits] = useState<PortalUnit[]>([]);
  const [activities, setActivities] = useState<PortalActivity[]>([]);
  const [periodAccess, setPeriodAccess] = useState<PortalPeriodAccess[]>([]);
  const [migrationReady, setMigrationReady] = useState(false);
  const [selectedGrade, setSelectedGrade] = useState(6);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [period, setPeriod] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let alive = true;
    void getOverview({ data: { courseId: null } }).then((result) => {
      if (!alive) return;
      setCourses(result.courses);
      setUnits(result.units);
      setMigrationReady(result.migrationReady);
      const firstGrade = result.courses[0]?.grade ?? 6;
      setSelectedGrade(firstGrade);
      setSelectedCourseId(result.courses[0]?.id ?? "");
    }).catch((error: unknown) => {
      if (alive) setLoadError(error instanceof Error ? error.message : "No se pudo cargar el aula virtual.");
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    if (!selectedCourseId) return;
    let alive = true;
    setLoading(true);
    void getOverview({ data: { courseId: selectedCourseId } }).then((result) => {
      if (!alive) return;
      setUnits(result.units);
      setActivities(result.activities);
      setPeriodAccess(result.periodAccess);
      setMigrationReady(result.migrationReady);
    }).catch((error: unknown) => {
      if (alive) setLoadError(error instanceof Error ? error.message : "No se pudo cargar el curso.");
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [selectedCourseId]);

  const gradeCourses = useMemo(() => courses.filter((course) => course.grade === selectedGrade), [courses, selectedGrade]);
  const selectedCourse = courses.find((course) => course.id === selectedCourseId) ?? gradeCourses[0];
  const unit = units.find((item) => item.grade === selectedGrade && item.period === period)
    ?? CURRICULUM.find((item) => item.grade === selectedGrade && item.period === period);
  const selectedActivities = activities.filter((activity) => activity.course_id === selectedCourse?.id && activity.period === period);
  const selectedPeriodAccess = periodAccess.find((access) => access.period === period);
  const periodOpen = isPeriodOpen(selectedPeriodAccess);

  useEffect(() => {
    if (!periodAccess.length) return;
    if (!isPeriodOpen(periodAccess.find((access) => access.period === period))) {
      const firstOpen = periodAccess.find((access) => isPeriodOpen(access));
      if (firstOpen) setPeriod(firstOpen.period);
    }
  }, [periodAccess, period]);

  function changeGrade(grade: number) {
    setSelectedGrade(grade);
    const firstCourse = courses.find((course) => course.grade === grade);
    setSelectedCourseId(firstCourse?.id ?? "");
  }

  return (
    <div className="min-h-screen bg-[#f4f7f8] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-7 lg:px-10">
          <Link to="/" className="flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/25">
            <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-teal-50 p-1.5 ring-1 ring-teal-100"><img src={mascot} alt="" className="h-full w-full object-contain" /></div>
            <div className="min-w-0"><p className="truncate font-display text-sm font-extrabold tracking-tight text-slate-950 sm:text-base">Mi Aula Virtual</p><p className="hidden text-xs font-semibold uppercase tracking-[0.14em] text-teal-700 sm:block">Programación · 6.º a 11.º</p></div>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="Navegación principal">
            <a className="rounded-xl bg-teal-50 px-4 py-2.5 text-sm font-bold text-teal-800" href="#inicio" aria-current="page">Bachillerato</a>
            <a className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900" href="#periodos">Periodos</a>
            <a className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900" href="#actividades">Actividades</a>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/auth" className="hidden rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-teal-300 hover:bg-teal-50 md:inline-flex">Acceso docente</Link>
            <a href="#selector-curso" className="hidden min-h-11 items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/30 md:inline-flex">Mi curso <ChevronDown aria-hidden="true" className="size-4" /></a>
            <details className="relative md:hidden">
              <summary aria-label="Abrir menú" className="flex size-11 cursor-pointer list-none items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/25"><Menu aria-hidden="true" className="size-5" /></summary>
              <nav aria-label="Navegación móvil" className="absolute right-0 top-14 z-40 grid w-56 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                <Button asChild variant="ghost"><Link to="/"><Home />Volver al inicio</Link></Button>
                <a className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" href="#selector-curso">Elegir curso</a>
                <a className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" href="#periodos">Periodos</a>
                <a className="rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50" href="#actividades">Actividades</a>
                <Link className="rounded-lg px-3 py-2.5 text-sm font-bold text-teal-800 hover:bg-teal-50" to="/auth">Acceso docente</Link>
              </nav>
            </details>
          </div>
        </div>
      </header>

      <main id="inicio" className="mx-auto max-w-[1440px] px-4 pb-16 pt-6 sm:px-7 sm:pt-9 lg:px-10">
        <Button asChild variant="outline" className="mb-5"><Link to="/"><Home />Volver al inicio</Link></Button>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-500"><span className="flex size-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700"><Sparkles aria-hidden="true" className="size-4" /></span> Programación y Tecnología <span className="text-slate-300">/</span> Aula anual</div>
          <div className="flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800"><span className="size-2 rounded-full bg-emerald-500" /> Periodo académico · 1–4</div>
        </div>

        <section className="relative isolate overflow-hidden rounded-[28px] bg-[#102e3a] px-6 py-8 text-white shadow-[0_25px_60px_-32px_rgba(15,45,58,0.65)] sm:px-10 sm:py-11 lg:px-14 lg:py-14">
          <div aria-hidden="true" className="absolute -right-24 -top-32 -z-10 size-[430px] rounded-full border border-white/10 bg-teal-500/10" />
          <div aria-hidden="true" className="absolute right-[16%] top-[18%] -z-10 size-44 rounded-full border border-amber-300/20" />
          <div aria-hidden="true" className="absolute bottom-0 right-0 -z-10 h-40 w-1/2 bg-gradient-to-t from-teal-900/40 to-transparent" />
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_250px]">
            <div className="max-w-3xl">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-teal-200/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.13em] text-teal-100"><GraduationCap aria-hidden="true" className="size-4" /> Tu espacio para aprender creando</div>
              <h1 className="max-w-3xl font-display text-3xl font-extrabold leading-[1.12] tracking-tight sm:text-4xl lg:text-[3.25rem]">Mi Aula Virtual <span className="text-amber-300">de Programación</span></h1>
              <p className="mt-4 max-w-2xl text-base leading-7 text-slate-200 sm:text-lg">Explora tus actividades, practica con herramientas digitales y avanza paso a paso durante los cuatro periodos.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href="#periodos" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-amber-300 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-md transition hover:bg-amber-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-200/40">Explorar mis periodos <ArrowRight aria-hidden="true" className="size-4" /></a>
                <a href="#selector-curso" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/25 bg-white/5 px-5 py-3 text-sm font-bold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/25"><GraduationCap aria-hidden="true" className="size-4" /> Ver mi curso</a>
              </div>
            </div>
            <div className="hidden justify-center lg:flex"><div className="relative flex size-52 items-center justify-center rounded-[2.5rem] border border-primary-foreground/15 bg-primary-foreground/10 p-5 shadow-xl"><div className="absolute inset-3 rounded-[2rem] border border-dashed border-accent/25" /><img src={mascot} alt="Mascota lápiz de Mi Aula Virtual" className="relative h-40 w-40 object-contain drop-shadow-xl" /></div></div>
          </div>
        </section>

        <section id="selector-curso" className="-mt-5 relative z-10 mx-auto grid max-w-4xl gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_12px_35px_-24px_rgba(15,23,42,0.5)] sm:grid-cols-[1fr_1.3fr_auto] sm:items-end sm:p-5">
          <label className="grid gap-1.5 text-sm font-bold text-slate-700">Grado
            <select value={selectedGrade} onChange={(event) => changeGrade(Number(event.target.value))} className="min-h-12 rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-600/15">
              {[6,7,8,9,10,11].map((grade) => <option key={grade} value={grade}>{grade}.º grado</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-bold text-slate-700">Curso
            <select value={selectedCourse?.id ?? ""} onChange={(event) => setSelectedCourseId(event.target.value)} className="min-h-12 rounded-xl border border-slate-300 bg-white px-3 text-base font-semibold text-slate-900 outline-none transition focus:border-teal-600 focus:ring-4 focus:ring-teal-600/15" disabled={!gradeCourses.length}>
              {gradeCourses.length ? gradeCourses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>) : <option value="">Curso no disponible</option>}
            </select>
          </label>
          <div className="flex min-h-12 items-center gap-2 rounded-xl bg-slate-50 px-3 text-sm font-semibold text-slate-600"><BookOpen aria-hidden="true" className="size-5 text-teal-700" /> Contenido de {selectedGrade}º</div>
        </section>

        <div className="mt-10 grid gap-9 lg:grid-cols-[minmax(0,1fr)_310px]">
          <div className="min-w-0 space-y-10">
            <section id="periodos" aria-labelledby="periods-heading">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-teal-700">Ruta de aprendizaje</p><h2 id="periods-heading" className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Tus cuatro periodos</h2></div>
                <p className="text-sm font-medium text-slate-500">Elige un periodo para ver sus actividades</p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[1,2,3,4].map((item) => {
                  const access = periodAccess.find((row) => row.period === item);
                  const open = isPeriodOpen(access);
                  const active = period === item && open;
                  const color = PERIOD_COLORS[item - 1];
                  const periodUnit = units.find((row) => row.grade === selectedGrade && row.period === item) ?? CURRICULUM.find((row) => row.grade === selectedGrade && row.period === item);
                  return <button key={item} type="button" disabled={!open} onClick={() => setPeriod(item)} aria-pressed={active} aria-label={`Periodo ${item}: ${periodState(access)}`} className={`group relative min-h-[170px] overflow-hidden rounded-2xl border p-5 text-left transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-teal-500/25 disabled:cursor-not-allowed disabled:opacity-75 ${active ? "border-teal-700 bg-white shadow-[0_15px_35px_-24px_rgba(13,148,136,0.65)] ring-1 ring-teal-700" : "border-slate-200 bg-white enabled:hover:-translate-y-0.5 enabled:hover:border-slate-300 enabled:hover:shadow-lg"}`}>
                    <div className={`absolute -right-8 -top-10 size-28 rounded-full ${color === "sky" ? "bg-sky-100" : color === "violet" ? "bg-violet-100" : color === "teal" ? "bg-teal-100" : "bg-amber-100"}`} />
                    <div className="relative flex items-start justify-between gap-3"><span className={`font-display text-4xl font-extrabold leading-none ${active ? "text-teal-800" : "text-slate-400"}`}>0{item}</span><span className={`rounded-full px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wider ${active ? "bg-teal-700 text-white" : open ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-500"}`}>{active ? "Seleccionado" : open ? "Abierto" : "Cerrado"}</span></div>
                    <p className="relative mt-4 line-clamp-2 min-h-11 text-sm font-bold leading-5 text-slate-800">{periodUnit?.topic ?? "Planeación por definir"}</p>
                    <div className="relative mt-3 flex items-center justify-between gap-2"><span className="truncate text-xs font-medium text-slate-500">{open ? periodState(access) : "El docente aún no lo ha abierto"}</span><ArrowDownRight aria-hidden="true" className={`size-4 shrink-0 transition ${active ? "text-teal-700" : "text-slate-400 group-hover:translate-y-0.5 group-hover:translate-x-0.5"}`} /></div>
                  </button>;
                })}
              </div>
            </section>

            <section id="actividades" aria-labelledby="activities-heading">
              <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div><p className="text-xs font-extrabold uppercase tracking-[0.16em] text-teal-700">Periodo {period} · {selectedCourse?.name ?? "Selecciona tu curso"}</p><h2 id="activities-heading" className="mt-1 font-display text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">Ruta del periodo</h2></div>
                <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-xs font-bold text-slate-600 ring-1 ring-slate-200"><Layers3 aria-hidden="true" className="size-4 text-teal-700" /> Lecciones · 3 prácticas · Quiz · Trabajo final</span>
              </div>
              <div className="mb-5 rounded-2xl border border-teal-100 bg-teal-50/70 p-4 sm:p-5">
                <div className="flex items-start gap-3"><div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-teal-800 shadow-sm"><BookOpen aria-hidden="true" className="size-5" /></div><div><h3 className="font-display font-bold text-slate-900">{unit?.topic ?? "Planeación pendiente"}</h3><p className="mt-1 text-sm leading-6 text-slate-600">Herramientas del periodo: <strong>{unit?.tools.join(", ") ?? "por definir"}</strong></p></div></div>
              </div>

              {loadError && <div role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">{loadError}</div>}
              {!migrationReady && !loading && <div className="mb-4 flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"><CalendarClock aria-hidden="true" className="mt-0.5 size-5 shrink-0" /><p><strong>Estamos preparando el aula anual.</strong> Las actividades aparecerán aquí cuando el docente configure la base del periodo y las habilite para este curso.</p></div>}
              <div className="mb-4 flex gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-sky-950"><CircleDashed aria-hidden="true" className="mt-0.5 size-5 shrink-0" /><p><strong>Versión en preparación:</strong> los módulos para entregar trabajos y responder los nuevos quizzes aún se están construyendo. Por ahora, esta página muestra la organización del aula; no la uses para entregar actividades ni registrar calificaciones.</p></div>
              {!periodOpen ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center"><LockKeyhole aria-hidden="true" className="mx-auto size-8 text-slate-400" /><h3 className="mt-3 font-display text-lg font-bold">Periodo cerrado por el docente</h3><p className="mt-2 text-sm text-slate-600">Las lecciones y actividades de este periodo no están disponibles para el curso seleccionado.</p></div>
              ) : (
              <div className="space-y-6">
              <section aria-labelledby="lessons-heading" className="rounded-2xl border border-indigo-100 bg-white p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">Primero: conceptos y recursos</p><h3 id="lessons-heading" className="mt-1 font-display text-lg font-extrabold text-slate-950">Lecciones del periodo</h3></div><span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-800">{unit?.lesson_slots?.length || 6} espacios teóricos</span></div>
                <div className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                  {(unit?.lesson_slots?.length ? unit.lesson_slots : Array.from({ length: 6 }, (_, index) => ({ number: index + 1, title: `Lección ${index + 1}`, status: "draft" as const, content: null }))).map((lesson) => (
                    <details key={lesson.number} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 open:bg-white">
                      <summary className="flex cursor-pointer list-none items-start justify-between gap-3 font-semibold text-slate-800"><span>{lesson.title}</span><span className="shrink-0 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-extrabold uppercase text-slate-600">{lesson.status === "published" ? "Disponible" : "Por definir"}</span></summary>
                      <LessonDetails lesson={lesson} />
                    </details>
                  ))}
                </div>
              </section>
              <div className="grid gap-3 md:grid-cols-2">
                {SLOT_DEFS.map((slot) => {
                  const activity = selectedActivities.find((item) => item.kind === slot.kind && item.item_number === slot.item);
                  const state = activityState(activity, migrationReady);
                  const Icon = slot.icon;
                  const lateEnd = activity?.due_at ? new Date(Date.parse(activity.due_at) + 48 * 60 * 60 * 1000).toISOString() : null;
                  return <article key={`${slot.kind}-${slot.item}`} className={`flex min-h-[190px] flex-col rounded-2xl border bg-white p-5 transition ${activity ? "border-amber-200 shadow-[0_10px_30px_-25px_rgba(245,158,11,0.25)]" : "border-slate-200"}`}>
                    <div className="flex items-start justify-between gap-3"><div className="flex items-start gap-3"><div className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${activity ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-500"}`}><Icon aria-hidden="true" className="size-5" /></div><div><p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">{slot.kind === "practice" ? `Actividad ${slot.item}` : slot.kind === "work" ? "Entrega final" : "Evaluación"}</p><h3 className="mt-0.5 font-display text-base font-bold text-slate-900">{activity?.title ?? slot.title}</h3></div></div><span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${state.tone === "teal" ? "bg-emerald-100 text-emerald-800" : state.tone === "sky" ? "bg-sky-100 text-sky-800" : state.tone === "amber" ? "bg-amber-100 text-amber-800" : "bg-slate-100 text-slate-600"}`}><span className={`size-1.5 rounded-full ${state.tone === "teal" ? "bg-emerald-600" : state.tone === "sky" ? "bg-sky-600" : state.tone === "amber" ? "bg-amber-600" : "bg-slate-400"}`} />{state.label}</span></div>
                    <p className="mt-4 line-clamp-2 text-sm leading-6 text-slate-600">{activity?.instructions ?? (slot.kind === "practice" ? "Espacio para una práctica que se desarrollará en clase." : slot.kind === "work" ? "El docente anunciará el trabajo y sus instrucciones aquí." : "El quiz aparecerá aquí cuando el docente lo programe.")}</p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500"><CalendarClock aria-hidden="true" className="size-4" />{activity?.due_at ? `Cierra ${dateLabel(activity.due_at)}` : "Fecha por anunciar"}</p>
                      {activity && activity.kind !== "quiz" && lateEnd && activity.due_at && Date.parse(activity.due_at) < Date.now() && <span className="text-[11px] font-semibold text-slate-400">Recibo tardío hasta {dateLabel(lateEnd)}</span>}
                      {activity ? <span className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-amber-800"><CircleDashed aria-hidden="true" className="size-4" /> En construcción</span> : <span className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-slate-400"><CircleDashed aria-hidden="true" className="size-4" /> Pendiente</span>}
                    </div>
                  </article>;
                })}
              </div>
              </div>
              )}
            </section>
          </div>

          <aside className="space-y-4">
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-amber-100 text-amber-800"><Rocket aria-hidden="true" className="size-5" /></div><div><h2 className="font-display font-bold text-slate-900">¿Qué encontrarás aquí?</h2><p className="text-xs font-semibold text-slate-500">Organización de cada periodo</p></div></div>
              <ul className="mt-5 space-y-3 text-sm font-medium text-slate-700">
                {["Seis lecciones o temas del periodo", "Actividades 1, 2 y 3 para desarrollar en clase", "Un quiz y un trabajo final con sus fechas"].map((item) => <li className="flex items-start gap-2.5" key={item}><span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-800"><CircleDashed aria-hidden="true" className="size-3.5" /></span>{item}</li>)}
              </ul>
              <p className="mt-4 text-xs leading-5 text-slate-500">Las actividades aparecerán cuando el docente las configure para tu curso.</p>
            </section>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-sky-100 text-sky-800"><Wrench aria-hidden="true" className="size-5" /></div><h2 className="font-display font-bold text-slate-900">Herramientas del periodo</h2></div>
              <div className="mt-4 space-y-2">{(unit?.tools ?? []).map((tool) => {
                const info = TOOL_INFO[tool] ?? { mark: tool.slice(0,2).toUpperCase(), color: "bg-slate-700", description: "Herramienta de apoyo para las actividades del periodo." };
                return <div key={tool} className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3"><span aria-hidden="true" className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${info.color} font-display text-sm font-extrabold text-white shadow-sm`}>{info.mark}</span><div><h3 className="text-sm font-bold text-slate-900">{tool}</h3><p className="mt-0.5 text-xs leading-5 text-slate-600">{info.description}</p></div></div>;
              })}</div>
            </section>

            <section className="rounded-2xl bg-[#e9f2f1] p-5">
              <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-white text-teal-800"><PanelTop aria-hidden="true" className="size-5" /></div><div><h2 className="font-display font-bold text-slate-900">¿Necesitas ayuda?</h2><p className="text-xs font-medium text-slate-600">Consulta con tu docente en clase.</p></div></div>
              <p className="mt-3 text-sm leading-6 text-slate-700">Las actividades se habilitan por curso. Si no ves una entrega o quiz, puede que aún no esté abierto.</p>
            </section>
          </aside>
        </div>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 py-6 text-xs font-medium text-slate-500"><p>Mi Aula Virtual de Programación · Profesor: Luis Pimienta</p><p>{loading ? "Cargando planeación…" : migrationReady ? "Actividades según configuración docente" : "Periodo anual en configuración"}</p></footer>
      </main>
    </div>
  );
}
