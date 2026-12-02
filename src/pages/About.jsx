import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { TEAMS } from '@/data/mockData';
import SectionReveal from '@/components/SectionReveal';

export default function About() {
  return (
    <div className="py-14 sm:py-24">
      <div className="container-hpl max-w-4xl">
        <SectionReveal>
          <div className="pb-10 mb-12 border-b border-[#e5e4df]">
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#8a8a84] mb-3">
              VIT Bhopal · Hostel Premier League
            </p>
            <motion.h1
              className="text-3xl sm:text-5xl font-semibold tracking-tight text-[#111111]"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
            >
              About HPL Clothing
            </motion.h1>
          </div>
        </SectionReveal>

        <SectionReveal delay={0.08}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-12 mb-16">
            <div className="md:col-span-4">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#8a8a84]">
                The Manifesto
              </p>
            </div>
            <div className="md:col-span-8 space-y-5 text-sm sm:text-base text-[#52524e] leading-relaxed">
              <p className="text-[#111111] font-medium">
                The HPL (Hostel Premier League) is VIT Bhopal's flagship inter-house sports tournament — a celebration of athleticism, team spirit, and campus pride.
              </p>
              <p>
                Seven teams. Seven identities. One league. Each team carries the legacy of its house, competing across multiple sports disciplines throughout the academic year.
              </p>
              <p>
                <strong className="text-[#111111] font-medium">HPL Clothing</strong> is the official merchandise arm of the league. We design and produce made-to-order jerseys across three athletic silhouettes so every student can wear their house colors on and off the field.
              </p>
            </div>
          </div>
        </SectionReveal>

        {/* The 7 Teams */}
        <SectionReveal delay={0.14}>
          <div className="bg-white/90 backdrop-blur-xs border border-[#e5e4df] p-7 sm:p-10 mb-14">
            <div className="flex items-center justify-between pb-6 mb-6 border-b border-[#e5e4df]">
              <h2 className="text-xl sm:text-2xl font-semibold text-[#111111]">
                The 7 Houses
              </h2>
              <span className="text-[10px] uppercase tracking-[0.18em] text-[#8a8a84]">
                Official House Roster
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {TEAMS.map((team) => (
                <Link
                  key={team.id}
                  to={`/teams/${team.slug}`}
                  className="flex items-center justify-between p-4 bg-[#faf9f6] border border-[#e5e4df] hover:border-[#111111] transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className="w-3 h-3 rounded-full flex-shrink-0"
                      style={{ backgroundColor: team.color_hex }}
                    />
                    <span className="text-sm font-medium text-[#111111]">
                      {team.name}
                    </span>
                  </div>
                  <span className="text-xs text-[#8a8a84] group-hover:text-[#111111] transition-colors">
                    →
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </SectionReveal>

        {/* Official HPL Site */}
        <SectionReveal delay={0.2}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-7 bg-white border border-[#e5e4df]">
            <div>
              <p className="text-sm font-medium text-[#111111]">
                Official League Fixtures & Standings
              </p>
              <p className="text-xs text-[#8a8a84] mt-0.5">
                Follow live scores, schedules, and house points on the main HPL portal.
              </p>
            </div>
            <a
              href="https://www.hplvitbhopal.site"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#111111] text-white text-xs uppercase tracking-[0.16em] font-medium hover:bg-[#2c2c2a] transition-colors whitespace-nowrap"
            >
              <span>Visit hplvitbhopal.site</span>
              <span>↗</span>
            </a>
          </div>
        </SectionReveal>
      </div>
    </div>
  );
}
