'use client';

// Palette: #D6336C #FFB627 #FFF9F4 #2A1620 #FAD1DE
const GOLD = '#FFB627'; // buttons
const INK = '#2A1620';  // deep purple text on gold

export default function PrintButton({ label = 'Print / Save as PDF' }) {
  return (
    <div className="text-center mt-6 print:hidden">
      <button
        onClick={() => window.print()}
        className="rounded-full px-7 py-2.5 text-sm font-semibold tracking-wide transition hover:brightness-95"
        style={{ background: GOLD, color: INK }}
      >
        {label}
      </button>
    </div>
  );
}