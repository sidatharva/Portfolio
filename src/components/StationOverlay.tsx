import { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Github,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PORTFOLIO_DATA, type ProjectItem } from '../config/portfolio';
import { WAYPOINTS, type StationWaypoint } from '../config/waypoints';

interface StationOverlayProps {
  station: StationWaypoint;
  stationIndex: number;
  strength: number;
  editMode: boolean;
  projects: ProjectItem[];
  syncingGitHub: boolean;
  onSelectStation: (index: number) => void;
  /** Next/previous station, counted from where the train is heading */
  onStep: (dir: 1 | -1) => void;
  onOpenPlainView: () => void;
  onOpenUploader: () => void;
  onRefreshGitHub: () => void;
  onDeleteCustomProject: (id: string) => void;
}

export function StationOverlay({
  station,
  stationIndex,
  strength,
  editMode,
  projects,
  syncingGitHub,
  onSelectStation,
  onStep,
  onOpenPlainView,
  onOpenUploader,
  onRefreshGitHub,
  onDeleteCustomProject,
}: StationOverlayProps) {
  const [selectedProjectIdx, setSelectedProjectIdx] = useState(0);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedIg, setCopiedIg] = useState(false);
  const [messageInput, setMessageInput] = useState('');
  const [sentFeedback, setSentFeedback] = useState(false);

  const isVisible = strength > 0.08;
  const safeIdx = Math.min(selectedProjectIdx, Math.max(0, projects.length - 1));
  const activeProject = projects[safeIdx] ?? projects[0];

  const alignClasses =
    station.cardAlign === 'left'
      ? 'md:mr-auto md:ml-8 lg:ml-10'
      : station.cardAlign === 'right'
        ? 'md:ml-auto md:mr-8 lg:mr-10'
        : 'mx-auto';

  const handleCopyEmail = () => {
    void navigator.clipboard?.writeText(PORTFOLIO_DATA.owner.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleCopyIg = () => {
    void navigator.clipboard?.writeText('sid_atharva');
    setCopiedIg(true);
    setTimeout(() => setCopiedIg(false), 2000);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!messageInput.trim()) return;
    const subject = encodeURIComponent('Portfolio Inquiry — Atharva Siddhanti');
    const body = encodeURIComponent(messageInput.trim());
    window.open(`mailto:${PORTFOLIO_DATA.owner.email}?subject=${subject}&body=${body}`, '_blank');
    setSentFeedback(true);
    setMessageInput('');
    setTimeout(() => setSentFeedback(false), 3500);
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-end pb-16 px-4 pt-16 sm:px-6 md:justify-center md:py-16"
      style={{
        opacity: isVisible ? strength : 0,
        transform: `translate3d(0, ${(1 - strength) * 12}px, 0)`,
        transition: 'opacity 180ms ease-out, transform 180ms ease-out',
      }}
    >
      <div
        className={`${alignClasses} ${
          isVisible ? 'pointer-events-auto' : 'pointer-events-none'
        } max-h-[60vh] md:max-h-[calc(100vh-8.5rem)] overflow-y-auto w-full max-w-[400px] rounded-2xl border border-white/20 bg-[#0b1326]/92 p-5 sm:p-6 text-slate-50 shadow-[0_24px_60px_rgba(6,12,28,0.55)]`}
      >
        {/* Clean Header */}
        <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
          <span className="font-mono-ticket text-xs font-semibold tracking-wider text-pink-200 uppercase">
            {station.code} • {station.name}
          </span>
          <span className="font-mono-ticket text-xs text-slate-400">
            {stationIndex + 1}/{WAYPOINTS.length}
          </span>
        </div>

        {/* 01 INTRO */}
        {station.id === 'welcome' && (
          <div className="space-y-4">
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {PORTFOLIO_DATA.owner.fullName}
              </h1>
              <p className="mt-1.5 text-sm font-medium text-sky-200">
                {PORTFOLIO_DATA.owner.role}
              </p>
            </div>

            <p className="text-sm leading-relaxed text-slate-200">
              {PORTFOLIO_DATA.owner.tagline}
            </p>

            <div className="rounded-xl border border-sky-300/20 bg-sky-400/10 px-3.5 py-2.5 text-xs text-sky-100">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-200">
                <Sparkles className="h-3.5 w-3.5" />
                Currently building:
              </span>{' '}
              {PORTFOLIO_DATA.owner.currentlyBuilding}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onSelectStation(1)}
                className="inline-flex items-center gap-2 rounded-xl bg-pink-300 px-4 py-2.5 text-sm font-bold text-[#141b2d] transition hover:bg-pink-200 cursor-pointer"
              >
                <span>Start Tour</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              <a
                href={PORTFOLIO_DATA.owner.resumePdfUrl}
                download="Atharva_Siddhanti_Resume.pdf"
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <Download className="h-4 w-4 text-amber-300" />
                <span>PDF</span>
              </a>
              <button
                type="button"
                onClick={onOpenPlainView}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-white/10 cursor-pointer"
              >
                <FileText className="h-4 w-4" />
                <span>Resume</span>
              </button>
            </div>
          </div>
        )}

        {/* 02 ABOUT & EDUCATION */}
        {station.id === 'about' && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-white">About & Education</h2>
              <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-pink-300" />
                {PORTFOLIO_DATA.owner.location}
              </p>
            </div>

            <div className="space-y-2.5">
              {PORTFOLIO_DATA.education.slice(0, 2).map((edu) => (
                <div
                  key={edu.id}
                  className="rounded-xl border border-white/10 bg-white/5 p-3.5"
                >
                  <p className="text-sm font-semibold text-white">{edu.degree}</p>
                  <p className="mt-0.5 text-xs text-slate-300">{edu.institution}</p>
                  <p className="mt-1 text-xs font-medium text-emerald-300">{edu.detail}</p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {PORTFOLIO_DATA.owner.coreSkills.slice(0, 6).map((skill) => (
                <span
                  key={skill}
                  className="rounded-lg border border-white/15 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-100"
                >
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* 03 PROJECTS */}
        {station.id === 'projects' && activeProject && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-2xl font-bold text-white">
                Projects ({projects.length})
              </h2>
              {editMode && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={onRefreshGitHub}
                    disabled={syncingGitHub}
                    title="Sync curated GitHub repositories"
                    className="inline-flex items-center gap-1 rounded-lg border border-white/20 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingGitHub ? 'animate-spin' : ''}`} />
                    <span>Sync</span>
                  </button>
                  <button
                    type="button"
                    onClick={onOpenUploader}
                    className="inline-flex items-center gap-1 rounded-lg bg-pink-300 px-2.5 py-1.5 text-xs font-bold text-[#141b2d] hover:bg-pink-200 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </div>
              )}
            </div>

            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {projects.map((proj, idx) => (
                <button
                  key={proj.id}
                  type="button"
                  onClick={() => setSelectedProjectIdx(idx)}
                  className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    idx === safeIdx
                      ? 'bg-pink-300 text-[#141b2d]'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {proj.title.split('–')[0].split('—')[0].trim().slice(0, 14)}
                </button>
              ))}
            </div>

            <div className="rounded-xl border border-white/15 bg-white/5 p-3.5 space-y-3">
              {activeProject.imageDataUrl && (
                <img
                  src={activeProject.imageDataUrl}
                  alt={`${activeProject.title} preview`}
                  className="h-36 w-full rounded-lg border border-white/10 object-cover"
                />
              )}

              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-white">{activeProject.title}</h3>
                  <p className="mt-0.5 text-xs text-sky-200">{activeProject.subtitle}</p>
                </div>
                {editMode &&
                  activeProject.source === 'custom' &&
                  activeProject.id.startsWith('custom-') && (
                    <button
                      type="button"
                      onClick={() => onDeleteCustomProject(activeProject.id)}
                      title="Remove uploaded project"
                      className="rounded-md p-1 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
              </div>

              <p className="text-sm leading-relaxed text-slate-200">
                {activeProject.description}
              </p>

              <div className="flex flex-wrap gap-1.5">
                {activeProject.tech.slice(0, 4).map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-sky-400/15 px-2.5 py-1 font-mono-ticket text-xs text-sky-200"
                  >
                    {t}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {activeProject.githubUrl && (
                  <a
                    href={activeProject.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/15"
                  >
                    <Github className="h-3.5 w-3.5" />
                    <span>GitHub</span>
                  </a>
                )}
                {activeProject.liveUrl && (
                  <a
                    href={activeProject.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-sky-400/20 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-400/30"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>Live</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        )}

        {/* 04 EXPERIENCE */}
        {station.id === 'experience' && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Experience</h2>

            <div className="space-y-3">
              {PORTFOLIO_DATA.experience.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-xl border border-white/12 bg-white/5 p-4 space-y-1.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{exp.role}</h3>
                    <span className="font-mono-ticket text-xs text-pink-200">{exp.period}</span>
                  </div>
                  <p className="text-xs font-medium text-sky-200">{exp.company}</p>
                  <p className="text-sm leading-relaxed text-slate-200">{exp.summary}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 05 MILESTONES & CERTS */}
        {station.id === 'achievements' && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl font-bold text-white">Milestones & Certs</h2>

            <div className="space-y-2.5">
              {PORTFOLIO_DATA.achievements.map((ach) => (
                <div
                  key={ach.id}
                  className="rounded-xl border border-white/12 bg-white/5 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold text-white">{ach.title}</h3>
                    <span className="shrink-0 rounded-md bg-pink-400/20 px-2 py-0.5 font-mono-ticket text-xs text-pink-200">
                      {ach.badge}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300">{ach.detail}</p>
                </div>
              ))}
            </div>

            <p className="text-xs leading-relaxed text-slate-300">
              <span className="font-semibold text-white">Certifications: </span>
              {PORTFOLIO_DATA.owner.certifications.join(' • ')}
            </p>
          </div>
        )}

        {/* 06 CONTACT */}
        {station.id === 'contact' && (
          <div className="space-y-3.5">
            <h2 className="font-display text-2xl font-bold text-white">Contact</h2>

            <button
              type="button"
              onClick={handleCopyEmail}
              className="flex items-center gap-2 text-sm text-slate-200 hover:text-pink-200 cursor-pointer"
            >
              {copiedEmail ? (
                <Check className="h-4 w-4 text-emerald-300" />
              ) : (
                <Mail className="h-4 w-4 text-amber-300" />
              )}
              <span>{copiedEmail ? 'Email Copied!' : PORTFOLIO_DATA.owner.email}</span>
            </button>

            <div className="grid grid-cols-3 gap-2">
              <a
                href={PORTFOLIO_DATA.owner.github}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 py-2 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Github className="h-4 w-4" />
                <span>GitHub</span>
              </a>
              <a
                href={PORTFOLIO_DATA.owner.linkedin}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/5 py-2 text-xs font-semibold text-white hover:bg-white/15"
              >
                <Linkedin className="h-4 w-4 text-sky-300" />
                <span>LinkedIn</span>
              </a>
              <a
                href={PORTFOLIO_DATA.owner.instagram}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-pink-300/35 bg-pink-500/20 py-2 text-xs font-semibold text-pink-100 hover:bg-pink-500/30"
              >
                <Instagram className="h-4 w-4" />
                <span>Instagram</span>
              </a>
            </div>

            <div className="flex items-center gap-3.5 rounded-xl border border-pink-200/20 bg-white/5 p-3">
              <a
                href={PORTFOLIO_DATA.owner.instagram}
                target="_blank"
                rel="noreferrer"
                className="shrink-0 overflow-hidden rounded-lg bg-white p-1"
              >
                <img
                  src={PORTFOLIO_DATA.owner.instagramQrSrc}
                  alt="Instagram QR code for sid_atharva"
                  className="h-16 w-16 object-contain"
                />
              </a>
              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-pink-200">@sid_atharva</p>
                <div className="flex items-center gap-2">
                  <a
                    href={PORTFOLIO_DATA.owner.instagram}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-md bg-pink-400/20 px-2.5 py-1 font-medium text-pink-100 hover:bg-pink-400/30"
                  >
                    <span>Open</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyIg}
                    className="inline-flex items-center gap-1 rounded-md border border-white/15 px-2.5 py-1 text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    {copiedIg ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedIg ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Write a quick message..."
                aria-label="Message"
                className="w-full rounded-xl border border-white/20 bg-[#080e1d] px-3 py-2 text-xs text-white placeholder:text-slate-400"
              />
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-pink-300 px-3.5 py-2 text-xs font-bold text-[#141b2d] hover:bg-pink-200 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send</span>
              </button>
            </form>
            {sentFeedback && (
              <p className="text-xs text-emerald-300">
                Opening email client to {PORTFOLIO_DATA.owner.email}.
              </p>
            )}
          </div>
        )}

        {/* Prev / Next Navigation */}
        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3">
          <button
            type="button"
            disabled={stationIndex === 0}
            onClick={() => onStep(-1)}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 transition hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-default"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            disabled={stationIndex === WAYPOINTS.length - 1}
            onClick={() => onStep(1)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-pink-200 transition hover:text-pink-100 disabled:opacity-30 cursor-pointer disabled:cursor-default"
          >
            <span>Next</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
