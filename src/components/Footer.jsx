import { Link } from 'react-router-dom';

/**
 * Footer — minimal editorial footer with automatic dark-mode adaptation on jersey pages.
 */
export default function Footer({ darkTheme = null }) {
  const isDark = Boolean(darkTheme);

  return (
    <footer
      className={`relative z-10 border-t backdrop-blur-xs mt-auto transition-colors duration-300 ${
        isDark
          ? 'border-white/10 bg-[#09090b]/82 text-white'
          : 'border-[#e5e4df] bg-[#faf9f6]/90 text-[#111111]'
      }`}
    >
      <div className="container-hpl py-12 md:py-16 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Branding */}
        <div className="md:col-span-5 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src="/images/hpl_logo.png"
              alt="HPL Logo"
              className="h-9 w-auto object-contain"
            />
            <span
              className={`font-heading text-xs font-semibold uppercase tracking-[0.2em] ${
                isDark ? 'text-white' : 'text-[#111111]'
              }`}
            >
              HPL Clothing
            </span>
          </div>
          <p
            className={`text-xs max-w-xs leading-relaxed ${
              isDark ? 'text-white/65' : 'text-[#52524e]'
            }`}
          >
            Official merchandise archive of the Hostel Premier League at VIT Bhopal. Custom matchday jerseys across all seven houses.
          </p>
        </div>

        {/* Navigation */}
        <div className="md:col-span-3 space-y-3">
          <p
            className={`text-[10px] uppercase tracking-[0.18em] font-medium ${
              isDark ? 'text-white/45' : 'text-[#8a8a84]'
            }`}
          >
            Navigation
          </p>
          <ul
            className={`space-y-2 text-xs ${
              isDark ? 'text-white/70' : 'text-[#52524e]'
            }`}
          >
            <li>
              <Link
                to="/"
                className={isDark ? 'hover:text-white transition-colors' : 'hover:text-[#111111] transition-colors'}
              >
                Home
              </Link>
            </li>
            <li>
              <Link
                to="/shop"
                className={isDark ? 'hover:text-white transition-colors' : 'hover:text-[#111111] transition-colors'}
              >
                Shop All Kits
              </Link>
            </li>
            <li>
              <Link
                to="/track-order"
                className={isDark ? 'hover:text-white transition-colors' : 'hover:text-[#111111] transition-colors'}
              >
                Track Order
              </Link>
            </li>
            <li>
              <Link
                to="/about"
                className={isDark ? 'hover:text-white transition-colors' : 'hover:text-[#111111] transition-colors'}
              >
                About HPL
              </Link>
            </li>
          </ul>
        </div>

        {/* Social + League Links */}
        <div className="md:col-span-4 space-y-3">
          <p
            className={`text-[10px] uppercase tracking-[0.18em] font-medium ${
              isDark ? 'text-white/45' : 'text-[#8a8a84]'
            }`}
          >
            Connect
          </p>
          <div
            className={`flex flex-col gap-2.5 text-xs ${
              isDark ? 'text-white/70' : 'text-[#52524e]'
            }`}
          >
            <a
              href="https://www.instagram.com/hpl.vitbhopal?igsh=ZDVoNmoybnc2ajQy"
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 transition-colors w-fit ${
                isDark ? 'hover:text-white' : 'hover:text-[#111111]'
              }`}
              aria-label="Follow HPL on Instagram"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
              </svg>
              <span>Instagram — @hpl.vitbhopal ↗</span>
            </a>

            <a
              href="https://www.hplvitbhopal.site"
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 transition-colors w-fit ${
                isDark ? 'hover:text-white' : 'hover:text-[#111111]'
              }`}
              aria-label="Official HPL League Website"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
                <circle cx="12" cy="12" r="10" />
                <line x1="2" y1="12" x2="22" y2="12" />
                <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
              </svg>
              <span>Official League Site — hplvitbhopal.site ↗</span>
            </a>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className={isDark ? 'border-t border-white/10' : 'border-t border-[#e5e4df]'}>
        <div
          className={`container-hpl py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] ${
            isDark ? 'text-white/50' : 'text-[#8a8a84]'
          }`}
        >
          <p>
            © {new Date().getFullYear()} HPL Clothing · VIT Bhopal Official Merchandise
          </p>
          <p className="uppercase tracking-[0.16em] text-[10px]">
            7 Houses · 3 Silhouettes · VIT Bhopal
          </p>
        </div>
      </div>
    </footer>
  );
}
