import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, FileJson, ImagePlus, Plus, Upload, X } from 'lucide-react';
import type { ProjectItem } from '../config/portfolio';

interface ProjectUploadModalProps {
  isOpen: boolean;
  customProjects: ProjectItem[];
  onClose: () => void;
  onAddProject: (project: ProjectItem) => void;
}

export function ProjectUploadModal({
  isOpen,
  customProjects,
  onClose,
  onAddProject,
}: ProjectUploadModalProps) {
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState('Full-Stack');
  const [description, setDescription] = useState('');
  const [techRaw, setTechRaw] = useState('TypeScript, React, Python');
  const [highlightsRaw, setHighlightsRaw] = useState('');
  const [githubUrl, setGithubUrl] = useState('https://github.com/sidatharva/');
  const [liveUrl, setLiveUrl] = useState('');
  const [metric, setMetric] = useState('Featured');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [copiedJson, setCopiedJson] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      prevFocus?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleJsonImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const list = Array.isArray(parsed) ? parsed : [parsed];
        let added = 0;
        for (const item of list) {
          if (item && typeof item.title === 'string') {
            onAddProject({
              id: item.id || `custom-${Date.now()}-${added}`,
              title: item.title,
              subtitle: item.subtitle || 'Uploaded Project',
              year: item.year || String(new Date().getFullYear()),
              category: item.category || 'Project',
              description: item.description || '',
              highlights: Array.isArray(item.highlights) ? item.highlights : [],
              tech: Array.isArray(item.tech) ? item.tech : ['Custom'],
              metric: item.metric || 'Uploaded',
              githubUrl: item.githubUrl || 'https://github.com/sidatharva',
              liveUrl: item.liveUrl || '',
              imageDataUrl: item.imageDataUrl,
              source: 'custom',
            });
            added++;
          }
        }
        if (added === 0) {
          setImportError('JSON must contain an object (or array) with at least a "title" field.');
        } else {
          onClose();
        }
      } catch {
        setImportError('Could not parse JSON file. Please check formatting.');
      }
    };
    reader.readAsText(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const tech = techRaw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const highlights = highlightsRaw
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    onAddProject({
      id: `custom-${Date.now()}`,
      title: title.trim(),
      subtitle: subtitle.trim() || 'Custom Project',
      year: String(new Date().getFullYear()),
      category: category.trim() || 'Project',
      description: description.trim() || 'Custom uploaded project.',
      highlights: highlights.length > 0 ? highlights : ['Uploaded via Portfolio Project Studio'],
      tech: tech.length > 0 ? tech : ['Project'],
      metric: metric.trim() || 'New',
      githubUrl: githubUrl.trim(),
      liveUrl: liveUrl.trim(),
      imageDataUrl,
      source: 'custom',
    });

    setTitle('');
    setSubtitle('');
    setDescription('');
    setHighlightsRaw('');
    setLiveUrl('');
    setImageDataUrl(undefined);
    onClose();
  };

  const handleCopyJson = () => {
    const clean = customProjects.map(({ source: _s, ...rest }) => rest);
    void navigator.clipboard?.writeText(JSON.stringify(clean, null, 2));
    setCopiedJson(true);
    setTimeout(() => setCopiedJson(false), 2000);
  };

  const handleDownloadJson = () => {
    const clean = customProjects.map(({ source: _s, ...rest }) => rest);
    const blob = new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'custom-projects.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#060916]/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Upload Project"
        tabIndex={-1}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-amber-200/25 bg-[#10182d] p-5 sm:p-6 text-amber-50 shadow-2xl outline-none"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between border-b border-amber-100/10 pb-3">
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-amber-300" />
            <div>
              <h3 className="text-base font-bold text-amber-50">Upload / Add Project</h3>
              <p className="text-[11px] text-amber-200/70">
                Saves instantly in your browser, or export JSON into{' '}
                <code className="text-amber-300">src/config/custom-projects.json</code>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close uploader"
            className="rounded-lg p-1.5 text-amber-100/70 hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Quick JSON File Import */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-amber-300/30 bg-amber-400/5 p-3">
          <div className="flex items-center gap-2 text-xs text-amber-100/85">
            <FileJson className="h-4 w-4 text-amber-300" />
            <span>Already have a project JSON?</span>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-400/20 px-3 py-1.5 text-xs font-semibold text-amber-200 hover:bg-amber-400/30">
            <span>Import .json</span>
            <input type="file" accept=".json,application/json" onChange={handleJsonImport} className="hidden" />
          </label>
          {importError && <p className="w-full text-[11px] text-rose-300">{importError}</p>}
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-amber-200/80">
                Project Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Smart CCTV Monitor"
                className="w-full rounded-xl border border-amber-200/20 bg-[#090f1f] px-3 py-2 text-xs text-amber-50 focus:border-amber-300 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-amber-200/80">
                Subtitle
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Real-time motion alerts"
                className="w-full rounded-xl border border-amber-200/20 bg-[#090f1f] px-3 py-2 text-xs text-amber-50 focus:border-amber-300 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-amber-200/80">
                Category
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-amber-200/20 bg-[#090f1f] px-3 py-2 text-xs text-amber-50 focus:border-amber-300 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-amber-200/80">
                Badge / Metric
              </label>
              <input
                type="text"
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
                placeholder="e.g. Live App / 98% Acc"
                className="w-full rounded-xl border border-amber-200/20 bg-[#090f1f] px-3 py-2 text-xs text-amber-50 focus:border-amber-300 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-amber-200/80">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this project do and why did you build it?"
              className="w-full rounded-xl border border-amber-200/20 bg-[#090f1f] px-3 py-2 text-xs text-amber-50 focus:border-amber-300 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-amber-200/80">
              Tech Stack (comma separated)
            </label>
            <input
              type="text"
              value={techRaw}
              onChange={(e) => setTechRaw(e.target.value)}
              className="w-full rounded-xl border border-amber-200/20 bg-[#090f1f] px-3 py-2 text-xs text-amber-50 focus:border-amber-300 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-amber-200/80">
              Key Highlights (one per line)
            </label>
            <textarea
              rows={2}
              value={highlightsRaw}
              onChange={(e) => setHighlightsRaw(e.target.value)}
              placeholder="Built REST API & live alerts&#10;Deployed on Vercel"
              className="w-full rounded-xl border border-amber-200/20 bg-[#090f1f] px-3 py-2 text-xs text-amber-50 focus:border-amber-300 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-amber-200/80">
                GitHub URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="w-full rounded-xl border border-amber-200/20 bg-[#090f1f] px-3 py-2 text-xs text-amber-50 focus:border-amber-300 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-amber-200/80">
                Live Demo URL (optional)
              </label>
              <input
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl border border-amber-200/20 bg-[#090f1f] px-3 py-2 text-xs text-amber-50 focus:border-amber-300 focus:outline-none"
              />
            </div>
          </div>

          {/* Optional Screenshot Preview Upload */}
          <div className="flex items-center justify-between rounded-xl border border-amber-200/15 bg-[#090f1f] px-3 py-2">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-amber-200 hover:text-amber-100">
              <ImagePlus className="h-4 w-4 text-amber-300" />
              <span>{imageDataUrl ? 'Screenshot attached (change)' : 'Upload screenshot (optional)'}</span>
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            {imageDataUrl && (
              <img src={imageDataUrl} alt="Preview" className="h-9 w-14 rounded object-cover" />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-center gap-1.5">
              {customProjects.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200/20 px-2.5 py-1.5 text-[11px] text-amber-200 hover:bg-white/10 cursor-pointer"
                  >
                    {copiedJson ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
                    <span>{copiedJson ? 'Copied JSON' : 'Copy JSON'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-200/20 px-2.5 py-1.5 text-[11px] text-amber-200 hover:bg-white/10 cursor-pointer"
                  >
                    <Download className="h-3 w-3" />
                    <span>Export</span>
                  </button>
                </>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#141b2d] transition hover:bg-amber-300 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add to Portfolio</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
