import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name: string;
  avatarUrl?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-7 w-7",
  md: "h-10 w-10",
  lg: "h-12 w-12",
};

const PALETTES = [
  { bg1: "#7c2d12", bg2: "#ea580c", accent: "#fde68a", line: "rgba(255,237,213,0.34)" },
  { bg1: "#9a3412", bg2: "#f59e0b", accent: "#fff7ed", line: "rgba(254,243,199,0.35)" },
  { bg1: "#431407", bg2: "#c2410c", accent: "#fbbf24", line: "rgba(254,215,170,0.32)" },
  { bg1: "#78350f", bg2: "#ea580c", accent: "#fef3c7", line: "rgba(255,237,213,0.32)" },
  { bg1: "#292524", bg2: "#b45309", accent: "#fdba74", line: "rgba(254,215,170,0.3)" },
];

export function UserAvatar({ name, avatarUrl, size = "md", className }: UserAvatarProps) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className={cn(
          "shrink-0 rounded-full object-cover ring-1 ring-orange-200",
          SIZE_CLASSES[size],
          className
        )}
      />
    );
  }

  const trimmed = name.trim();
  const initial = (trimmed.charAt(0) || "U").toUpperCase();
  const code = initial.charCodeAt(0);
  const palette = PALETTES[code % PALETTES.length]!;
  const gradId = `ua-grad-${code}`;
  const hexRotate = (code % 4) * 15;

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full shadow-sm ring-1 ring-orange-200/80",
        SIZE_CLASSES[size],
        className
      )}
      aria-label={`${name} avatar`}
    >
      <svg viewBox="0 0 64 64" className="h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={palette.bg1} />
            <stop offset="100%" stopColor={palette.bg2} />
          </linearGradient>
        </defs>

        {/* Warm gradient base */}
        <rect width="64" height="64" fill={`url(#${gradId})`} />

        {/* Subtle geometric folded facet background */}
        <polygon points="0,44 64,20 64,64 0,64" fill="#ffffff" opacity="0.09" />
        <polygon
          points="32,8 53,20 53,44 32,56 11,44 11,20"
          fill="none"
          stroke={palette.line}
          strokeWidth="1.4"
          transform={`rotate(${hexRotate} 32 32)`}
        />

        {/* Delicate orbital ring & corner drafting node */}
        <circle
          cx="32"
          cy="32"
          r="24"
          fill="none"
          stroke={palette.accent}
          strokeWidth="1"
          strokeDasharray="3 5"
          opacity="0.55"
        />
        <circle cx="51" cy="17" r="2.6" fill={palette.accent} opacity="0.9" />

        {/* Architectural monogram letter structure */}
        <text
          x="32"
          y="33.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill="none"
          stroke={palette.accent}
          strokeWidth="3.2"
          opacity="0.32"
          style={{
            fontFamily:
              'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
            fontSize: "29px",
            fontWeight: 800,
          }}
        >
          {initial}
        </text>
        <text
          x="32"
          y="33.5"
          textAnchor="middle"
          dominantBaseline="central"
          fill="#fffdf9"
          style={{
            fontFamily:
              'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
            fontSize: "29px",
            fontWeight: 800,
          }}
        >
          {initial}
        </text>
      </svg>
    </span>
  );
}
