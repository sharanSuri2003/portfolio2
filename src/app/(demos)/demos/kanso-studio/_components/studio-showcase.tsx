"use client";

import { useState } from "react";

type Mood = "mist" | "dusk" | "candlelight";

const MOODS: { id: Mood; label: string; kelvin: string; note: string }[] = [
  {
    id: "mist",
    label: "Morning Mist",
    kelvin: "4800K",
    note: "Cool cedar, raw lime plaster, quiet north light.",
  },
  {
    id: "dusk",
    label: "Kyoto Dusk",
    kelvin: "3400K",
    note: "Blue-hour twilight balanced with recessed floor washes.",
  },
  {
    id: "candlelight",
    label: "Candlelight",
    kelvin: "2400K",
    note: "Warm smoked oak, brushed brass, low ambient pools.",
  },
];

const PROJECTS = [
  {
    id: "arashiyama-house",
    index: "01",
    name: "Arashiyama Courtyard House",
    location: "Kyoto · 340 m²",
    year: "2026",
    summary:
      "A single-story timber pavilion organized around a moss courtyard, sliding charred-cedar screens, and acoustic plaster ceilings.",
    materials: ["Shou Sugi Ban", "Honed Basalt", "Lime Wash", "Washi Linen"],
    gradient:
      "linear-gradient(135deg, rgba(126,168,149,0.32) 0%, rgba(19,24,22,0.94) 65%)",
  },
  {
    id: "aoyama-atelier",
    index: "02",
    name: "Aoyama Listening Atelier",
    location: "Tokyo · 195 m²",
    year: "2026",
    summary:
      "Private acoustic gallery and tea bar sculpted from monolithic cast travertine and cantilevered smoked-oak shelving.",
    materials: ["Cast Travertine", "Smoked Oak", "Patinated Brass", "Wool Felt"],
    gradient:
      "linear-gradient(135deg, rgba(212,163,115,0.30) 0%, rgba(20,16,13,0.94) 65%)",
  },
  {
    id: "karuizawa-retreat",
    index: "03",
    name: "Karuizawa Forest Bathhouse",
    location: "Nagano · 420 m²",
    year: "2025",
    summary:
      "Thermal stone bath and cantilevered reading deck suspended over birch groves with uninterrupted valley sightlines.",
    materials: ["Hinoki Cypress", "River Granite", "Raw Bronze", "Triple Glazing"],
    gradient:
      "linear-gradient(135deg, rgba(166,153,196,0.30) 0%, rgba(15,16,22,0.94) 65%)",
  },
] as const;

export default function StudioShowcase() {
  const [mood, setMood] = useState<Mood>("mist");
  const [selectedId, setSelectedId] = useState<string>(PROJECTS[0].id);
  const [areaSqm, setAreaSqm] = useState<number>(280);
  const [submitted, setSubmitted] = useState(false);

  const activeMood = MOODS.find((item) => item.id === mood) ?? MOODS[0];
  const activeProject =
    PROJECTS.find((item) => item.id === selectedId) ?? PROJECTS[0];

  const conceptWeeks = Math.max(4, Math.round(areaSqm / 55));
  const detailWeeks = Math.max(6, Math.round(areaSqm / 36));
  const totalWeeks = conceptWeeks + detailWeeks;

  return (
    <div
      data-mood={mood}
      className='kanso-root kanso-ambient relative overflow-hidden'
    >
      {/* Navigation */}
      <header className='mx-auto flex max-w-6xl items-center justify-between border-b border-[var(--kanso-border)] px-6 py-6'>
        <div className='flex items-center gap-3'>
          <span className='inline-block h-2.5 w-2.5 rounded-full bg-[var(--kanso-accent)]' />
          <span className='kanso-serif text-xl tracking-[0.14em] uppercase'>
            Kanso Studio
          </span>
        </div>

        <nav
          aria-label='Demo navigation'
          className='hidden items-center gap-8 text-xs tracking-[0.18em] text-[var(--kanso-muted)] uppercase md:flex'
        >
          <a href='#works' className='transition hover:text-[var(--kanso-ink)]'>
            Selected Works
          </a>
          <a
            href='#atmosphere'
            className='transition hover:text-[var(--kanso-ink)]'
          >
            Atmosphere
          </a>
          <a
            href='#schedule'
            className='transition hover:text-[var(--kanso-ink)]'
          >
            Scope Planner
          </a>
        </nav>

        <a
          href='#schedule'
          className='rounded-full border border-[var(--kanso-border)] px-4 py-2 text-xs tracking-[0.12em] uppercase transition hover:border-[var(--kanso-accent)] hover:text-[var(--kanso-accent)]'
        >
          Private Inquiry
        </a>
      </header>

      {/* Hero */}
      <section className='mx-auto max-w-6xl px-6 pt-20 pb-16 md:pt-28 md:pb-24'>
        <p className='text-xs tracking-[0.24em] text-[var(--kanso-accent)] uppercase'>
          Architectural Interiors · Tokyo &amp; Kyoto
        </p>
        <h1 className='kanso-serif mt-6 max-w-4xl text-5xl leading-[1.02] font-normal tracking-tight sm:text-7xl'>
          Quiet geometry shaped by natural stone, timber, and changing light.
        </h1>
        <p className='mt-6 max-w-xl text-base leading-relaxed text-[var(--kanso-muted)]'>
          We design residences, galleries, and hospitality sanctuaries rooted in
          tactile restraint. Toggle the lighting presets below to test how the
          palette responds across the day.
        </p>

        {/* Lighting Mood Controls */}
        <div
          id='atmosphere'
          className='mt-10 flex flex-wrap items-center gap-3'
          role='group'
          aria-label='Lighting atmosphere preset'
        >
          {MOODS.map((item) => {
            const active = item.id === mood;
            return (
              <button
                key={item.id}
                type='button'
                onClick={() => setMood(item.id)}
                aria-pressed={active}
                className='cursor-pointer rounded-full border px-4 py-2 text-xs font-medium tracking-[0.08em] transition'
                style={{
                  borderColor: active
                    ? "var(--kanso-accent)"
                    : "var(--kanso-border)",
                  backgroundColor: active
                    ? "var(--kanso-surface)"
                    : "transparent",
                  color: active ? "var(--kanso-ink)" : "var(--kanso-muted)",
                }}
              >
                {item.label} · {item.kelvin}
              </button>
            );
          })}
          <span className='ml-1 text-xs text-[var(--kanso-muted)]'>
            {activeMood.note}
          </span>
        </div>
      </section>

      {/* Interactive Works Showcase */}
      <section
        id='works'
        className='mx-auto max-w-6xl border-t border-[var(--kanso-border)] px-6 py-16'
      >
        <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
          <div>
            <p className='text-xs tracking-[0.2em] text-[var(--kanso-muted)] uppercase'>
              Portfolio Study
            </p>
            <h2 className='kanso-serif mt-2 text-3xl sm:text-4xl'>
              Selected Commissions
            </h2>
          </div>
          <p className='text-xs tracking-[0.14em] text-[var(--kanso-muted)] uppercase'>
            Select a residence to inspect material palette
          </p>
        </div>

        <div className='mt-10 grid gap-8 lg:grid-cols-12'>
          <div className='flex flex-col gap-3 lg:col-span-5'>
            {PROJECTS.map((project) => {
              const selected = project.id === activeProject.id;
              return (
                <button
                  key={project.id}
                  type='button'
                  onClick={() => setSelectedId(project.id)}
                  className='cursor-pointer rounded-2xl border p-5 text-left transition'
                  style={{
                    borderColor: selected
                      ? "var(--kanso-accent)"
                      : "var(--kanso-border)",
                    backgroundColor: selected
                      ? "var(--kanso-surface)"
                      : "transparent",
                  }}
                >
                  <div className='flex items-center justify-between text-xs text-[var(--kanso-muted)]'>
                    <span>{project.index}</span>
                    <span>{project.year}</span>
                  </div>
                  <p className='kanso-serif mt-2 text-2xl text-[var(--kanso-ink)]'>
                    {project.name}
                  </p>
                  <p className='mt-1 text-xs tracking-[0.12em] text-[var(--kanso-muted)] uppercase'>
                    {project.location}
                  </p>
                </button>
              );
            })}
          </div>

          <div
            className='flex flex-col justify-between rounded-3xl border border-[var(--kanso-border)] p-8 shadow-2xl lg:col-span-7'
            style={{ background: activeProject.gradient }}
          >
            <div>
              <span className='inline-block rounded-full border border-[var(--kanso-border)] px-3 py-1 text-[11px] tracking-[0.16em] text-[var(--kanso-accent)] uppercase'>
                {activeProject.location}
              </span>
              <h3 className='kanso-serif mt-5 text-4xl font-normal'>
                {activeProject.name}
              </h3>
              <p className='mt-4 max-w-lg text-sm leading-relaxed text-[var(--kanso-ink)]/80'>
                {activeProject.summary}
              </p>
            </div>

            <div className='mt-10 border-t border-[var(--kanso-border)] pt-6'>
              <p className='text-[11px] tracking-[0.18em] text-[var(--kanso-muted)] uppercase'>
                Material Specification
              </p>
              <ul className='mt-3 flex flex-wrap gap-2'>
                {activeProject.materials.map((material) => (
                  <li
                    key={material}
                    className='rounded-full border border-[var(--kanso-border)] bg-black/25 px-3.5 py-1.5 text-xs text-[var(--kanso-ink)]'
                  >
                    {material}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Scope Planner */}
      <section
        id='schedule'
        className='mx-auto max-w-6xl border-t border-[var(--kanso-border)] px-6 py-16 pb-24'
      >
        <div className='grid gap-10 rounded-3xl border border-[var(--kanso-border)] bg-[var(--kanso-surface)] p-8 md:grid-cols-2 md:p-10'>
          <div>
            <p className='text-xs tracking-[0.2em] text-[var(--kanso-accent)] uppercase'>
              Commission Timeline Estimator
            </p>
            <h2 className='kanso-serif mt-3 text-3xl sm:text-4xl'>
              Plan your spatial brief
            </h2>
            <p className='mt-3 text-sm leading-relaxed text-[var(--kanso-muted)]'>
              Adjust the approximate floor area to estimate concept design and
              technical millwork documentation phases.
            </p>

            <label className='mt-8 block'>
              <div className='flex items-center justify-between text-xs tracking-[0.14em] uppercase'>
                <span className='text-[var(--kanso-muted)]'>Floor Area</span>
                <span className='font-semibold text-[var(--kanso-ink)]'>
                  {areaSqm} m²
                </span>
              </div>
              <input
                type='range'
                min={100}
                max={650}
                step={10}
                value={areaSqm}
                onChange={(event) => {
                  setAreaSqm(Number(event.target.value));
                  setSubmitted(false);
                }}
                className='mt-3 w-full accent-[var(--kanso-accent)]'
              />
            </label>
          </div>

          <div className='flex flex-col justify-between rounded-2xl border border-[var(--kanso-border)] bg-black/25 p-6'>
            <dl className='grid grid-cols-3 gap-4'>
              <div>
                <dt className='text-[11px] tracking-[0.14em] text-[var(--kanso-muted)] uppercase'>
                  Concept
                </dt>
                <dd className='kanso-serif mt-1 text-3xl'>{conceptWeeks}w</dd>
              </div>
              <div>
                <dt className='text-[11px] tracking-[0.14em] text-[var(--kanso-muted)] uppercase'>
                  Detailing
                </dt>
                <dd className='kanso-serif mt-1 text-3xl'>{detailWeeks}w</dd>
              </div>
              <div>
                <dt className='text-[11px] tracking-[0.14em] text-[var(--kanso-muted)] uppercase'>
                  Total
                </dt>
                <dd className='kanso-serif mt-1 text-3xl text-[var(--kanso-accent)]'>
                  {totalWeeks}w
                </dd>
              </div>
            </dl>

            <div className='mt-8'>
              <button
                type='button'
                onClick={() => setSubmitted(true)}
                className='w-full cursor-pointer rounded-full bg-[var(--kanso-ink)] px-5 py-3 text-xs font-semibold tracking-[0.14em] text-[#0c0f0e] uppercase transition hover:opacity-90'
              >
                {submitted
                  ? `Draft Brief Saved (${areaSqm} m² · ${totalWeeks} weeks)`
                  : "Request Private Dossier"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <footer className='mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 border-t border-[var(--kanso-border)] px-6 py-8 text-xs text-[var(--kanso-muted)]'>
        <span>Kanso Architectural Studio · Concept Preview</span>
        <span>Built as an isolated React/Next.js client demo</span>
      </footer>
    </div>
  );
}
