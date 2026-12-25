import CropMarks from "@/components/crop-marks";
import EmailDialog from "@/components/email-dialog";
import { site } from "@/lib/content";

/**
 * The closing cartridge sheet. Ash Taupe ground opening with a 1-bit Bayer
 * dither seam, monumental pixel colophon, contact actions, and registration
 * brackets.
 */
export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className='relative bg-ash-taupe text-void-black'>
      <div aria-hidden className='dither-seam dither-seam-taupe' />
      <div className='page-frame py-48 md:py-80'>
        <div className='relative'>
          <CropMarks className='-inset-8' />

          <div className='flex flex-col gap-32 lg:flex-row lg:items-end lg:justify-between'>
            <div>
              <p className='eyebrow flex items-center gap-8'>
                <span
                  aria-hidden
                  className='inline-block size-[8px] flex-none bg-alarm-red'
                />
                Say hello
              </p>
              <p className='display-type mt-16 text-[clamp(48px,6vw,88px)] leading-[0.86]'>
                {site.name}
              </p>
              <p className='mt-12 text-subheading'>
                {site.role} · {site.location}
              </p>
            </div>

            <div className='flex flex-wrap gap-12'>
              <a
                className='pill pill-outline'
                href={site.github}
                target='_blank'
                rel='noopener noreferrer'
              >
                GitHub
              </a>
              <a
                className='pill pill-outline'
                href={site.linkedin}
                target='_blank'
                rel='noopener noreferrer'
              >
                LinkedIn
              </a>
              <EmailDialog>Email</EmailDialog>
              <a
                className='pill pill-outline'
                href={site.resume}
                target='_blank'
                rel='noopener noreferrer'
              >
                Resume
              </a>
            </div>
          </div>

          <div className='mt-48'>
            <div aria-hidden className='pixel-rule w-full' />
            <div className='flex flex-wrap items-center justify-between gap-16 pt-20'>
              <p className='eyebrow'>© {year} · Sharan Suri · Vol. 01</p>
              <a href='#' className='eyebrow link-underline'>
                Back to top ↑
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
