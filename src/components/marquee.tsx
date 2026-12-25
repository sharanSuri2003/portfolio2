/**
 * Crisp 8-bit scrolling status strip along the top edge of the viewport.
 * Two identical halves loop seamlessly; pauses on hover.
 */
const ITEMS = [
  "Fullstack engineer",
  "Checkout and payments",
  "Quiz engines",
  "Ranking systems",
  "Remote, India",
];

function MarqueeHalf() {
  return (
    <div className='eyebrow flex shrink-0 items-center whitespace-nowrap'>
      {[0, 1, 2, 3].map((rep) => (
        <span key={rep} className='inline-flex items-center'>
          {ITEMS.map((item) => (
            <span key={`${rep}-${item}`} className='inline-flex items-center'>
              <span className='px-16'>{item}</span>
              <span
                aria-hidden
                className='inline-block size-[6px] flex-none bg-alarm-red'
              />
            </span>
          ))}
        </span>
      ))}
    </div>
  );
}

export default function Marquee() {
  return (
    <div
      aria-hidden
      className='intro-marquee marquee-wrap flex h-[36px] items-center overflow-hidden border-y-2 border-void-black bg-void-black text-bone-cream'
    >
      <div className='marquee-track flex w-max'>
        <MarqueeHalf />
        <MarqueeHalf />
      </div>
    </div>
  );
}
