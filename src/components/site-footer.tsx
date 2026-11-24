import CropMarks from "@/components/crop-marks";
import EmailDialog from "@/components/email-dialog";
import { site } from "@/lib/content";

/**
 * The last sheet of the album. An ash band, the name in the UI face (the
 * display face belongs to the posters), contact pills on the right, and the
 * same registration marks and folio that open every band.
 */
export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className='bg-ash-taupe text-void-black'>
      <div className='page-frame py-48 md:py-80'>
        <div className='relative'>
          <CropMarks className='-inset-8' />

          <div className='flex flex-col gap-32 lg:flex-row lg:items-end lg:justify-between'>
            <div>
              <p className='eyebrow'>Say hello</p>
              <p className='mt-16 text-heading font-bold tracking-[-0.01em]'>
                {site.name}
              </p>
              <p className='mt-8 text-subheading'>
                {site.role} · {site.location}
              </p>
            </div>

            <div className='flex flex-wrap gap-8'>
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

          <div className='mt-48 flex flex-wrap items-center justify-between gap-16 border-t border-void-black pt-24'>
            <p className='text-caption'>© {year} · Sharan Suri · Vol. 01</p>
            <a href='#' className='link-underline text-caption'>
              Back to top ↑
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
