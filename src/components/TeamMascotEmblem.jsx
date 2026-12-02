/**
 * Stylized vector mascot emblems for all 7 HPL teams.
 */
export default function TeamMascotEmblem({ teamSlug, color = '#D4AF37', className = 'w-28 h-28' }) {
  switch (teamSlug) {
    case 'arkavati-lions':
      // Roaring Lion Crown & Mane Emblem
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M60 12L72 26L88 18L84 36L102 42L90 58L98 74L80 80L76 98L60 108L44 98L40 80L22 74L30 58L18 42L36 36L32 18L48 26L60 12Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={color}
            fillOpacity="0.12"
          />
          <path
            d="M44 50L52 46L56 54M76 50L68 46L64 54M50 72Q60 84 70 72M54 64H66L60 70Z"
            stroke={color}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M46 34L54 40L60 30L66 40L74 34" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'kabini-lynx':
      // Sharp Tufted-Ear Lynx Silhouette
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M28 16L44 38H76L92 16L88 54L98 68L82 84L60 104L38 84L22 68L32 54L28 16Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={color}
            fillOpacity="0.12"
          />
          <path d="M28 16L24 8M92 16L96 8" stroke={color} strokeWidth="2.6" strokeLinecap="round" />
          <path
            d="M40 56L52 60L44 66ZM80 56L68 60L76 66Z"
            fill={color}
          />
          <path d="M54 76L60 82L66 76M48 88L60 94L72 88" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'ken-cheetahs':
      // High-Speed Cheetah Profile Emblem
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M24 70L40 40L58 32L76 20L82 36L98 46L90 62L74 70L68 88L48 96L30 86L24 70Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={color}
            fillOpacity="0.12"
          />
          {/* Characteristic tear streaks */}
          <path
            d="M68 48L58 68M78 48L70 68"
            stroke={color}
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path d="M14 54H34M10 64H28" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="72" cy="44" r="3" fill={color} />
        </svg>
      );

    case 'shimsha-panthers':
      // Stealth Panther Head Emblem
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M32 28L46 40H74L88 28L94 56L84 82L60 102L36 82L26 56L32 28Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={color}
            fillOpacity="0.1"
          />
          {/* Piercing stealth eyes */}
          <path d="M38 56L52 62L42 66Z" fill={color} />
          <path d="M82 56L68 62L78 66Z" fill={color} />
          <path d="M52 76H68L60 84Z" stroke={color} strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M44 90H76" stroke={color} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </svg>
      );

    case 'tons-tigers':
      // Striped Fierce Tiger Emblem
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M30 26L46 36H74L90 26L96 58L82 88L60 102L38 88L24 58L30 26Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={color}
            fillOpacity="0.12"
          />
          {/* Forehead & cheek stripes */}
          <path
            d="M60 36V48M48 40L52 48M72 40L68 48M28 62H40M80 62H92M32 72H42M78 72H88"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path d="M42 56L52 60M78 56L68 60M52 76L60 82L68 76" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );

    case 'orsang-leopards':
      // Pouncing Leopard Crest Emblem
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M30 28L48 38H72L90 28L92 58L78 86L60 102L42 86L28 58L30 28Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={color}
            fillOpacity="0.12"
          />
          {/* Rosette spots */}
          <circle cx="46" cy="46" r="2.8" stroke={color} strokeWidth="1.8" />
          <circle cx="74" cy="46" r="2.8" stroke={color} strokeWidth="1.8" />
          <circle cx="60" cy="42" r="2.5" stroke={color} strokeWidth="1.8" />
          <path d="M40 60L52 62L44 67ZM80 60L68 62L76 67Z" fill={color} />
          <path d="M52 78L60 84L68 78" stroke={color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'harangi-jaguars':
    default:
      // Emerald Jaguar Crest Emblem
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <path
            d="M28 30L46 38H74L92 30L96 60L80 88L60 104L40 88L24 60L28 30Z"
            stroke={color}
            strokeWidth="2.4"
            strokeLinejoin="round"
            fill={color}
            fillOpacity="0.12"
          />
          <path d="M40 56L54 62L44 68Z" fill={color} />
          <path d="M80 56L66 62L76 68Z" fill={color} />
          <path
            d="M46 78L54 84H66L74 78M52 92H68"
            stroke={color}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
