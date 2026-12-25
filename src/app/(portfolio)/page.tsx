import Link from "next/link";
import Image from "next/image";

import Hero from "@/components/hero";
import SectionBand from "@/components/section-band";
import Sticker from "@/components/sticker";
import StatLedger from "@/components/stat-ledger";
import EmailDialog from "@/components/email-dialog";
import { Button } from "@/components/ui/button";
import { projects, roles, site, stats } from "@/lib/content";

/**
 * Sheet 01. Four cartridge sheets in rotation: the name on Bone Cream, the
 * record on Ash Taupe, the numbers on Void Black, the lab back on Bone Cream —
 * then the Ash Taupe footer. Each band opens with a 1-bit Bayer dither seam
 * and a pixel folio rail.
 */
export default function Home() {
  return (
    <main>
      <Hero eyebrow='Sheet 01 / Index' lines={["Sharan", "Suri"]}>
        <p className='text-subheading'>
          Fullstack engineer. I build checkout and payment infrastructure, quiz
          engines and ranking systems: the parts that break first when traffic
          arrives, and the parts nobody notices when they hold.
        </p>
        <div className='mt-24 flex flex-wrap gap-12'>
          <Button asChild>
            <a href={site.resume} target='_blank' rel='noopener noreferrer'>
              Read the resume
            </a>
          </Button>
          <EmailDialog>Get in touch</EmailDialog>
        </div>
      </Hero>

      <SectionBand
        tone='taupe'
        sheet='01 / RECORD'
        meta='WebVeda · IGC · 1M1B'
      >
        <div className='relative'>
          <Sticker
            kind='check'
            fill='red'
            rotate={-8}
            className='top-0 right-0 hidden md:flex'
          />
          <h2 className='display-type relative z-10 text-display'>Record</h2>

          <div className='mt-24 grid gap-24 text-body lg:grid-cols-2 lg:gap-32'>
            <p className='lg:border-r-2 lg:border-current lg:pr-32'>
              At{" "}
              <Link href='/work' className='link-underline'>
                WebVeda
              </Link>{" "}
              I own checkout and payments, Razorpay and Stripe moving 10,000+
              transactions a month, and I shipped the 2.0 relaunch, migrating
              500,000+ user records with virtually zero downtime. Promoted to
              Tech Lead inside twelve months, then rebuilt the entire checkout
              flow over a single weekend when a 3x surge in initiations against
              flat conversion exposed a broken funnel.
            </p>
            <p>
              At IGC I was the founding engineer: zero to 40,000 users in four
              months, a dynamic quiz engine over a 10,000-question bank, and an
              ELO ladder for the whole user base that cut database load ~60% by
              computing daily instead of{" "}
              <span className='link-strike'>in real time</span> pretending to be
              live.
            </p>
          </div>
        </div>

        <ol className='mt-48 grid grid-cols-1 gap-16 lg:grid-cols-3'>
          {roles.map((role, index) => (
            <li key={role.id} className='sticker-card flex flex-col'>
              <div className='flex items-center justify-between gap-8'>
                <p className='eyebrow'>{role.period}</p>
                <p className='eyebrow border-2 border-void-black px-8 py-4'>
                  {String(index + 1).padStart(2, "0")}
                </p>
              </div>
              <div aria-hidden className='pixel-rule my-12 w-full' />
              <h3 className='card-display text-[38px]'>
                {role.company}
              </h3>
              <p className='eyebrow mt-8'>{role.title}</p>
              <p className='mt-16 text-body'>{role.summary}</p>
            </li>
          ))}
        </ol>
      </SectionBand>

      <SectionBand tone='black' sheet='02 / READOUT'>
        <div className='relative flex flex-col items-start gap-24 md:flex-row md:items-end md:justify-between'>
          <Sticker
            kind='coin'
            fill='taupe'
            rotate={6}
            className='top-0 right-[34%] hidden md:flex'
          />
          <div className='relative z-10'>
            <h2 className='display-type text-display'>Moved</h2>
            <p className='mt-16 max-w-[36rem] text-subheading'>
              Measured in production, not in slides.
            </p>
          </div>
          <a
            href={site.resume}
            target='_blank'
            rel='noopener noreferrer'
            className='sticker-card sticker-card-ink sticker-card-link sticker-card-link-ink flex w-[220px] overflow-hidden p-0'
          >
            <span className='flex w-1/2 items-center justify-center border-r-2 border-void-black bg-bone-cream p-12 text-void-black'>
              <ResumeMark />
            </span>
            <span className='eyebrow flex w-1/2 items-center justify-center text-center'>
              Resume
            </span>
          </a>
        </div>

        <div className='mt-32'>
          <StatLedger stats={stats} />
        </div>

        <p className='mt-28'>
          <Link href='/work' className='eyebrow link-underline'>
            The long version →
          </Link>
        </p>
      </SectionBand>

      <SectionBand tone='cream' sheet='03 / LAB' meta='Siggy · Traffix'>
        <div className='relative'>
          <Sticker
            kind='rocket'
            fill='red'
            rotate={10}
            className='top-0 right-[8%] hidden md:flex'
          />
          <Sticker
            kind='check'
            fill='black'
            rotate={-8}
            className='top-[96px] right-[16%] hidden lg:flex'
          />
          <h2 className='display-type text-display-lg'>Lab</h2>
          <p className='mt-16 max-w-[36rem] text-subheading'>
            Built to answer a question.
          </p>
        </div>

        <ol className='mt-48 grid grid-cols-1 gap-20 lg:grid-cols-2'>
          {projects.map((project) => (
            <li key={project.id} className='lg:h-full'>
              <Link
                href='/projects'
                className='sticker-card sticker-card-link sticker-card-elevated flex h-full flex-col overflow-hidden p-0'
              >
                <div className='flex items-center gap-12 border-b-2 border-current px-16 py-8'>
                  <span className='eyebrow shrink-0'>
                    {project.id} / {project.title}
                  </span>
                  <span
                    aria-hidden
                    className='pixel-titlebar-stripes flex-1'
                  />
                  <span className='eyebrow shrink-0 leading-none' aria-hidden>
                    ↗
                  </span>
                </div>
                <div className='p-24'>
                  <p className='eyebrow'>
                    {project.discipline} · {project.year}
                  </p>
                  <h3 className='card-display mt-12 text-[38px]'>
                    {project.title}
                  </h3>
                  <p className='mt-12 text-body'>{project.description}</p>
                </div>
                <div className='relative mt-auto min-h-[280px] flex-1 border-t-2 border-current'>
                  <Image
                    src={project.image}
                    alt={`${project.title}, ${project.discipline}`}
                    fill
                    loading='eager'
                    sizes='(min-width: 1024px) 640px, 100vw'
                    className='object-cover'
                  />
                </div>
              </Link>
            </li>
          ))}
        </ol>

        <p className='mt-28'>
          <Link href='/projects' className='eyebrow link-underline'>
            All projects →
          </Link>
        </p>
      </SectionBand>
    </main>
  );
}

/** 16x16 hand-pixelated folded document icon for the Resume card. */
function ResumeMark() {
  return (
    <svg
      viewBox='0 0 16 16'
      className='pixel-crisp size-[36px]'
      shapeRendering='crispEdges'
      fill='currentColor'
      aria-hidden
    >
      {/* Outer document frame with dog-eared top-right pixel fold */}
      <rect x='2' y='1' width='8' height='1' />
      <rect x='10' y='2' width='1' height='1' />
      <rect x='11' y='3' width='1' height='1' />
      <rect x='12' y='4' width='1' height='1' />
      <rect x='10' y='2' width='1' height='3' />
      <rect x='10' y='4' width='3' height='1' />
      <rect x='2' y='2' width='1' height='13' />
      <rect x='13' y='5' width='1' height='10' />
      <rect x='2' y='14' width='12' height='1' />
      {/* Pixel text lines */}
      <rect x='5' y='6' width='6' height='1' />
      <rect x='5' y='9' width='6' height='1' />
      <rect x='5' y='11' width='4' height='1' />
    </svg>
  );
}
