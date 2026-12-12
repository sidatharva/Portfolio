import {
  Award,
  Briefcase,
  Code2,
  Download,
  ExternalLink,
  Github,
  GraduationCap,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  TrainFront,
} from 'lucide-react';
import { PORTFOLIO_DATA, type ProjectItem } from '../config/portfolio';

interface PlainResumeViewProps {
  projects: ProjectItem[];
  editMode: boolean;
  syncingGitHub: boolean;
  onExitPlainView: () => void;
  onOpenUploader: () => void;
  onRefreshGitHub: () => void;
}

export function PlainResumeView({
  projects,
  editMode,
  syncingGitHub,
  onExitPlainView,
  onOpenUploader,
  onRefreshGitHub,
}: PlainResumeViewProps) {
  const { owner, education, experience } = PORTFOLIO_DATA;

  return (
    <div className="min-h-screen bg-[#0c1222] px-4 pt-20 pb-16 text-amber-50 sm:px-8 print:bg-white print:p-0 print:text-slate-900">
      <div className="mx-auto max-w-4xl rounded-2xl border border-amber-200/15 bg-[#121a30] p-6 sm:p-10 shadow-2xl print:border-none print:bg-white print:p-6 print:shadow-none">
        {/* Resume Header */}
        <div className="mb-7 flex flex-wrap items-start justify-between gap-4 border-b border-white/15 pb-6 print:border-slate-300">
          <div>
            <p className="font-mono-ticket text-xs tracking-wider text-pink-200 uppercase print:hidden">
              Resume & Portfolio Overview
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold text-amber-50 print:text-slate-900">
              {owner.fullName}
            </h1>
            <p className="mt-1 text-sm font-medium text-sky-200 print:text-slate-700">
              {owner.role}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-amber-100/80 print:text-slate-700">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-pink-300 print:text-slate-600" />
                {owner.location}
              </span>
              <a
                href={`mailto:${owner.email}`}
                className="inline-flex items-center gap-1 hover:text-amber-200"
              >
                <Mail className="h-3.5 w-3.5 text-amber-300 print:text-slate-600" />
                {owner.email}
              </a>
              <a
                href={owner.github}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-amber-200"
              >
                <Github className="h-3.5 w-3.5" />
                github.com/sidatharva
              </a>
              <a
                href={owner.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-amber-200"
              >
                <Linkedin className="h-3.5 w-3.5 text-sky-300 print:text-slate-600" />
                LinkedIn
              </a>
              <a
                href={owner.instagram}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 hover:text-pink-200"
              >
                <Instagram className="h-3.5 w-3.5 text-pink-300 print:text-slate-600" />
                {owner.instagramHandle}
              </a>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <a
              href={owner.resumePdfUrl}
              download="Atharva_Siddhanti_Resume.pdf"
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300/35 bg-amber-400/15 px-3.5 py-2 text-xs font-semibold text-amber-200 transition hover:bg-amber-400/25"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download PDF</span>
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/5 px-3.5 py-2 text-xs font-medium text-amber-100 transition hover:bg-white/10 cursor-pointer"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>
            <button
              type="button"
              onClick={onExitPlainView}
              className="inline-flex items-center gap-1.5 rounded-xl bg-pink-300 px-3.5 py-2 text-xs font-bold text-[#141b2d] transition hover:bg-pink-200 cursor-pointer"
            >
              <TrainFront className="h-3.5 w-3.5" />
              <span>Back to 3D</span>
            </button>
          </div>
        </div>

        {/* Personal Summary + Instagram QR */}
        <section className="mb-7 flex flex-col justify-between gap-6 sm:flex-row sm:items-start">
          <div className="space-y-2.5">
            <h2 className="font-mono-ticket text-xs tracking-widest text-pink-200 uppercase print:text-slate-800">
              Personal Summary
            </h2>
            <p className="text-sm leading-relaxed text-amber-100/85 print:text-slate-700">
              {owner.bio}
            </p>
          </div>

          <a
            href={owner.instagram}
            target="_blank"
            rel="noreferrer"
            className="shrink-0 self-start rounded-xl border border-pink-200/20 bg-[#0d1426] p-2.5 text-center transition hover:border-pink-300/40 print:hidden"
          >
            <div className="rounded-lg bg-white p-1">
              <img
                src={owner.instagramQrSrc}
                alt="Instagram QR sid_atharva"
                className="h-20 w-20 object-contain"
              />
            </div>
            <p className="mt-1.5 font-mono-ticket text-[10px] text-pink-200">IG: SID_ATHARVA</p>
          </a>
        </section>

        {/* Education */}
        <section className="mb-7 space-y-3">
          <h2 className="flex items-center gap-2 font-mono-ticket text-xs tracking-widest text-pink-200 uppercase print:text-slate-800">
            <GraduationCap className="h-4 w-4" />
            <span>Education</span>
          </h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {education.map((edu) => (
              <div
                key={edu.id}
                className="rounded-xl border border-white/10 bg-[#0d1426] p-3.5 print:border-slate-300 print:bg-slate-50"
              >
                <p className="font-mono-ticket text-[10px] text-pink-200 print:text-slate-600">
                  {edu.period}
                </p>
                <h3 className="mt-1 text-sm font-bold text-amber-50 print:text-slate-900">
                  {edu.degree}
                </h3>
                <p className="mt-0.5 text-xs text-amber-100/75 print:text-slate-700">
                  {edu.institution}
                </p>
                <p className="mt-1 text-xs font-semibold text-emerald-300 print:text-slate-900">
                  {edu.detail}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Technical Skills */}
        <section className="mb-7 space-y-3">
          <h2 className="font-mono-ticket text-xs tracking-widest text-pink-200 uppercase print:text-slate-800">
            Technical Skills
          </h2>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {owner.skillGroups.map((group) => (
              <div
                key={group.label}
                className="rounded-xl border border-white/10 bg-[#0d1426] p-3 print:border-slate-300 print:bg-slate-50"
              >
                <p className="text-xs font-bold text-amber-200 print:text-slate-900">
                  {group.label}
                </p>
                <p className="mt-1 text-xs text-amber-100/80 print:text-slate-700">
                  {group.items.join(' • ')}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Projects */}
        <section className="mb-7 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-mono-ticket text-xs tracking-widest text-pink-200 uppercase print:text-slate-800">
              <Code2 className="h-4 w-4" />
              <span>Projects ({projects.length})</span>
            </h2>
            {editMode && (
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={onRefreshGitHub}
                  disabled={syncingGitHub}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/5 px-2.5 py-1 text-xs text-amber-100 hover:bg-white/10 cursor-pointer"
                >
                  <RefreshCw className={`h-3 w-3 ${syncingGitHub ? 'animate-spin' : ''}`} />
                  <span>Sync GitHub</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenUploader}
                  className="inline-flex items-center gap-1 rounded-lg bg-pink-300 px-2.5 py-1 text-xs font-bold text-[#141b2d] hover:bg-pink-200 cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>Upload Project</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {projects.map((proj) => (
              <div
                key={proj.id}
                className="flex flex-col justify-between rounded-xl border border-white/10 bg-[#0d1426] p-4 print:border-slate-300 print:bg-slate-50"
              >
                <div>
                  {proj.imageDataUrl && (
                    <img
                      src={proj.imageDataUrl}
                      alt={proj.title}
                      className="mb-3 h-36 w-full rounded-lg object-cover print:hidden"
                    />
                  )}
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-amber-50 print:text-slate-900">
                      {proj.title}
                    </h3>
                    <span className="shrink-0 rounded bg-emerald-400/15 px-2 py-0.5 font-mono-ticket text-[10px] text-emerald-300 print:bg-slate-200 print:text-slate-800">
                      {proj.metric}
                    </span>
                  </div>
                  <p className="text-xs text-sky-200/85 print:text-slate-600">{proj.subtitle}</p>
                  <p className="mt-2 text-xs leading-relaxed text-amber-100/80 print:text-slate-700">
                    {proj.description}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {proj.tech.map((t) => (
                      <span
                        key={t}
                        className="rounded bg-sky-400/10 px-2 py-0.5 font-mono-ticket text-[10px] text-sky-200 print:bg-slate-200 print:text-slate-800"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="mt-3 flex items-center gap-3 border-t border-white/10 pt-2.5 text-xs print:border-slate-200">
                  {proj.githubUrl && (
                    <a
                      href={proj.githubUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-pink-200 hover:underline print:text-slate-800"
                    >
                      <Github className="h-3.5 w-3.5" />
                      GitHub
                    </a>
                  )}
                  {proj.liveUrl && (
                    <a
                      href={proj.liveUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sky-300 hover:underline print:text-slate-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Live
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Experience */}
        <section className="mb-7 space-y-3">
          <h2 className="flex items-center gap-2 font-mono-ticket text-xs tracking-widest text-pink-200 uppercase print:text-slate-800">
            <Briefcase className="h-4 w-4" />
            <span>Experience</span>
          </h2>
          <div className="space-y-3">
            {experience.map((exp) => (
              <div
                key={exp.id}
                className="rounded-xl border border-white/10 bg-[#0d1426] p-4 print:border-slate-300 print:bg-slate-50"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-bold text-amber-50 print:text-slate-900">
                    {exp.role}
                  </h3>
                  <span className="font-mono-ticket text-xs text-pink-200 print:text-slate-600">
                    {exp.period}
                  </span>
                </div>
                <p className="text-xs font-medium text-sky-200/80 print:text-slate-600">
                  {exp.company} • {exp.location}
                </p>
                <ul className="mt-2 space-y-1 text-xs text-amber-100/85 print:text-slate-700">
                  {exp.highlights.map((h) => (
                    <li key={h}>• {h}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* Certifications & More */}
        <section className="space-y-3">
          <h2 className="flex items-center gap-2 font-mono-ticket text-xs tracking-widest text-pink-200 uppercase print:text-slate-800">
            <Award className="h-4 w-4" />
            <span>Certifications & More</span>
          </h2>
          <div className="rounded-xl border border-white/10 bg-[#0d1426] p-4 text-xs space-y-1.5 text-amber-100/85 print:border-slate-300 print:bg-slate-50 print:text-slate-700">
            <p>
              <span className="font-semibold text-amber-50 print:text-slate-900">
                Certifications:{' '}
              </span>
              {owner.certifications.join('; ')}
            </p>
            <p>
              <span className="font-semibold text-amber-50 print:text-slate-900">Soft Skills: </span>
              {owner.softSkills.join(', ')}
            </p>
            <p>
              <span className="font-semibold text-amber-50 print:text-slate-900">
                Languages Spoken:{' '}
              </span>
              {owner.languagesSpoken.join(', ')}
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}
