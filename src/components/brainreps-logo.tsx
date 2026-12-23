import { cn } from "@/lib/utils";

interface BrainRepsLogoProps {
  className?: string;
  size?: "sm" | "md" | "lg";
}

const SIZE_MAP = {
  sm: "h-7 w-7 rounded-lg",
  md: "h-9 w-9 rounded-xl",
  lg: "h-12 w-12 rounded-2xl",
};

export function BrainRepsLogo({ className, size = "md" }: BrainRepsLogoProps) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-orange-700 via-orange-600 to-amber-500 text-white shadow-sm ring-1 ring-white/20",
        SIZE_MAP[size],
        className
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 36 36" className="h-[68%] w-[68%]" fill="none">
        {/* Left brain hemisphere */}
        <path
          d="M16.2 8.2c-2.6 0-4.7 1.7-5 4.1-2 .6-3.4 2.4-3.4 4.6 0 1.4.6 2.6 1.5 3.5-.3.8-.5 1.7-.5 2.6 0 2.7 2.2 4.8 4.9 4.8h2.5V8.2Z"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Right brain hemisphere */}
        <path
          d="M19.8 8.2c2.6 0 4.7 1.7 5 4.1 2 .6 3.4 2.4 3.4 4.6 0 1.4-.6 2.6-1.5 3.5.3.8.5 1.7.5 2.6 0 2.7-2.2 4.8-4.9 4.8h-2.5V8.2Z"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Repetition / fold curves inside the lobes */}
        <path
          d="M12.3 15.8c1 .1 1.9.7 2.3 1.7M23.7 15.8c-1 .1-1.9.7-2.3 1.7"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M12.5 22.1h3.2M20.3 22.1h3.2"
          stroke="#fef3c7"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        {/* Central crest dot */}
        <circle cx="18" cy="5.1" r="1.7" fill="#fef3c7" />
      </svg>
    </span>
  );
}
