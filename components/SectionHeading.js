import Reveal from './Reveal';

export default function SectionHeading({ eyebrow, title, accent, sub, align = 'center' }) {
  return (
    <Reveal
      className={`mb-10 w-full max-w-full overflow-visible sm:mb-12 ${
        align === 'center' ? 'text-center' : ''
      }`}
    >
      {eyebrow && (
        <span className="block text-xs font-semibold uppercase tracking-[0.25em] text-flora-leaf">
          {eyebrow}
        </span>
      )}
      <h2 className="mt-2 w-full max-w-full overflow-visible whitespace-normal font-display text-[clamp(30px,3.5vw,54px)] font-semibold leading-[1.15]">
        {title}{' '}
        {accent && (
          <span className="text-bloom italic">{accent}</span>
        )}
      </h2>
      {sub && <p className="mx-auto mt-3 max-w-md text-flora-mute">{sub}</p>}
    </Reveal>
  );
}
