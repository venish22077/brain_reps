interface BrandItem {
  id: string;
  name: string;
  render: () => React.ReactNode;
}

const BRANDS: BrandItem[] = [
  {
    id: "google",
    name: "Google",
    render: () => (
      <span className="inline-flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
          <path
            fill="#4285F4"
            d="M21.8 12.23c0-.68-.06-1.36-.18-2.02H12v3.83h5.5a4.7 4.7 0 0 1-2.04 3.09v2.56h3.3c1.93-1.78 3.04-4.4 3.04-7.46Z"
          />
          <path
            fill="#34A853"
            d="M12 22c2.76 0 5.08-.91 6.77-2.47l-3.3-2.56c-.92.62-2.09.98-3.47.98-2.67 0-4.93-1.8-5.74-4.22H2.85v2.64A10.02 10.02 0 0 0 12 22Z"
          />
          <path
            fill="#FBBC05"
            d="M6.26 13.73a6.01 6.01 0 0 1 0-3.82V7.27H2.85a10.01 10.01 0 0 0 0 9.1l3.41-2.64Z"
          />
          <path
            fill="#EA4335"
            d="M12 5.69c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 2.65 14.76 1.64 12 1.64A10.02 10.02 0 0 0 2.85 7.27l3.41 2.64C7.07 7.49 9.33 5.69 12 5.69Z"
          />
        </svg>
        <span className="text-[19px] font-semibold tracking-tight text-stone-700">
          Google
        </span>
      </span>
    ),
  },
  {
    id: "microsoft",
    name: "Microsoft",
    render: () => (
      <span className="inline-flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
          <rect x="2" y="2" width="9" height="9" fill="#F25022" />
          <rect x="13" y="2" width="9" height="9" fill="#7FBA00" />
          <rect x="2" y="13" width="9" height="9" fill="#00A4EF" />
          <rect x="13" y="13" width="9" height="9" fill="#FFB900" />
        </svg>
        <span className="text-[18px] font-semibold tracking-tight text-[#5E5E5E]">
          Microsoft
        </span>
      </span>
    ),
  },
  {
    id: "amazon",
    name: "Amazon",
    render: () => (
      <span className="relative inline-flex flex-col items-start leading-none">
        <span className="text-[19px] font-bold tracking-tight text-[#232F3E]">amazon</span>
        <svg
          viewBox="0 0 64 12"
          className="-mt-0.5 h-2.5 w-16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M5 3c14 8 34 8 50 1"
            stroke="#FF9900"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M51 1.5l5 2.3-2.4 5"
            stroke="#FF9900"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    ),
  },
  {
    id: "meta",
    name: "Meta",
    render: () => (
      <span className="inline-flex items-center gap-2">
        <svg
          viewBox="0 0 28 18"
          className="h-[17px] w-7"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6.9 3.5c-2.6 0-4.4 2.7-4.4 6.1 0 3 1.4 4.9 3.4 4.9 2.2 0 3.7-2.4 5.4-5.4 1.7-3 3.4-5.6 6.3-5.6 3.1 0 5.1 2.7 5.1 6.1 0 3.1-1.5 4.9-3.7 4.9-2.1 0-3.6-2-5.1-4.8"
            stroke="#0081FB"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span className="text-[19px] font-semibold tracking-tight text-[#1C2B33]">Meta</span>
      </span>
    ),
  },
  {
    id: "stripe",
    name: "Stripe",
    render: () => (
      <span className="text-[22px] font-extrabold tracking-[-0.04em] text-[#635BFF]">
        stripe
      </span>
    ),
  },
  {
    id: "adobe",
    name: "Adobe",
    render: () => (
      <span className="inline-flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-[19px] w-[19px] fill-[#FF0000]" aria-hidden="true">
          <path d="M14.7 3H22v18L14.7 3ZM9.3 3H2v18L9.3 3ZM12 9.6 16.9 21h-3.2l-1.4-3.6H9.2L12 9.6Z" />
        </svg>
        <span className="text-[18px] font-bold tracking-tight text-[#2C2C2C]">Adobe</span>
      </span>
    ),
  },
  {
    id: "nvidia",
    name: "NVIDIA",
    render: () => (
      <span className="inline-flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none" aria-hidden="true">
          <path
            d="M3 12c2.8-4.5 6.4-6.5 10.5-6.5 3.1 0 5.7 1.3 7.5 3.5-1.9 3.6-5.2 6.5-9.5 6.5-2.6 0-4.9-1-6.5-2.8"
            stroke="#76B900"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="12.5" cy="11.2" r="2.2" fill="#76B900" />
        </svg>
        <span className="text-[17px] font-extrabold tracking-[0.06em] text-[#1A1A1A]">
          NVIDIA
        </span>
      </span>
    ),
  },
  {
    id: "ibm",
    name: "IBM",
    render: () => (
      <span
        className="text-[21px] font-black tracking-[0.12em] text-[#054ADA]"
        style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}
      >
        IBM
      </span>
    ),
  },
  {
    id: "atlassian",
    name: "Atlassian",
    render: () => (
      <span className="inline-flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" aria-hidden="true">
          <path
            fill="#2684FF"
            d="M7.6 11.4c-.3-.4-.9-.3-1.1.2L2.1 20.4c-.2.4.1.9.6.9h6.1c.3 0 .6-.2.7-.5 1.1-2.5.4-6.5-1.9-9.4Z"
          />
          <path
            fill="#0052CC"
            d="M12.8 3.2c-.3-.4-.9-.4-1.1 0-1.6 3-1.8 6.4-.5 9.8l3.7 7.8c.1.3.4.5.7.5h5.7c.5 0 .8-.5.6-.9L12.8 3.2Z"
          />
        </svg>
        <span className="text-[17px] font-bold tracking-[0.02em] text-[#172B4D]">
          Atlassian
        </span>
      </span>
    ),
  },
  {
    id: "shopify",
    name: "Shopify",
    render: () => (
      <span className="inline-flex items-center gap-2">
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[#95BF47]" aria-hidden="true">
          <path d="M18.6 6.8a.6.6 0 0 0-.5-.5h-1.8a3.8 3.8 0 0 0-3.7-3.3 3.7 3.7 0 0 0-3.6 3.3H6.9a.6.6 0 0 0-.6.5L5 20.2a.6.6 0 0 0 .6.6h13.7a.6.6 0 0 0 .6-.7L18.6 6.8Zm-6-2.2a2.2 2.2 0 0 1 2.1 1.7h-4.2a2.2 2.2 0 0 1 2.1-1.7Zm1.6 12.1c-.4 1.1-1.4 1.7-2.6 1.7-1.1 0-2-.5-2.5-1.2l.8-1c.4.5 1 .9 1.7.9.6 0 1-.2 1.1-.6.2-.5-.2-.8-1-1.1-1.1-.4-2-.9-1.7-2.2.2-1 1.2-1.7 2.4-1.7 1 0 1.8.4 2.3 1l-.8 1c-.4-.4-.9-.7-1.5-.7-.5 0-.9.2-1 .6-.1.4.2.7 1 1 1.2.4 2.1 1 1.8 2.3Z" />
        </svg>
        <span className="text-[19px] font-bold tracking-tight text-[#1A1A1A] italic">
          shopify
        </span>
      </span>
    ),
  },
];

function BrandTrack({ ariaHidden = false }: { ariaHidden?: boolean }) {
  return (
    <ul
      aria-hidden={ariaHidden}
      className={
        ariaHidden
          ? "flex shrink-0 items-center gap-12 pr-12 motion-reduce:hidden sm:gap-16 sm:pr-16"
          : "flex shrink-0 items-center gap-12 pr-12 motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-x-10 motion-reduce:gap-y-6 motion-reduce:px-6 motion-reduce:pr-6 sm:gap-16 sm:pr-16"
      }
    >
      {BRANDS.map((brand) => (
        <li
          key={ariaHidden ? `${brand.id}-clone` : brand.id}
          aria-label={ariaHidden ? undefined : brand.name}
          className="shrink-0 select-none opacity-90 transition-all duration-200 hover:scale-105 hover:opacity-100"
        >
          {brand.render()}
        </li>
      ))}
    </ul>
  );
}

export function TrustedBrandsBanner() {
  return (
    <section
      aria-label="Global brands that trust BrainReps"
      className="w-full border-y border-stone-200/80 bg-white/90 py-8 sm:py-10"
    >
      <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-stone-500 sm:text-[13px]">
          <span className="text-orange-600">BrainReps</span> is trusted by global brands
        </p>
      </div>

      <div
        className="br-brand-marquee-container relative mt-6 w-full overflow-hidden"
        style={{
          maskImage:
            "linear-gradient(to right, transparent 0%, #000 10%, #000 90%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, #000 10%, #000 90%, transparent 100%)",
        }}
      >
        <div className="br-brand-marquee flex w-max items-center will-change-transform motion-reduce:w-full">
          <BrandTrack />
          <BrandTrack ariaHidden />
        </div>
      </div>
    </section>
  );
}
