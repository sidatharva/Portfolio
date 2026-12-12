import type { ProjectItem } from '../config/portfolio';

const CACHE_KEY = 'sidatharva_github_curated_v2';
const CUSTOM_PROJECTS_KEY = 'sidatharva_custom_projects_v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

/**
 * Only repositories tagged with the GitHub topic "portfolio" OR explicitly listed
 * below are synced automatically, preventing practice/empty repos from cluttering the site.
 */
const CURATED_REPO_ALLOWLIST = new Set([
  'relang',
  'friday',
  'studyhub',
  'upi-digital-payments-analytics',
]);

/**
 * Authoring/debug tools (Upload Project, Sync, Delete, Greybox Spline) are gated
 * so normal visitors never see local-only editor controls.
 */
export function isEditMode(): boolean {
  return import.meta.env.DEV;
}

interface GitHubRepoApi {
  id: number;
  name: string;
  description: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  fork: boolean;
  homepage: string | null;
  html_url: string;
  updated_at: string;
  created_at: string;
}

function formatRepoTitle(name: string): string {
  return name
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function mapGitHubRepoToProject(repo: GitHubRepoApi): ProjectItem {
  const year = new Date(repo.updated_at || repo.created_at).getFullYear().toString();
  const tech = [
    ...(repo.language ? [repo.language] : []),
    ...(repo.topics ?? []).filter((t) => t !== 'portfolio').slice(0, 3),
  ];

  return {
    id: `gh-${repo.name.toLowerCase()}`,
    title: formatRepoTitle(repo.name),
    subtitle: repo.language ? `${repo.language} Project` : 'GitHub Project',
    year,
    category: repo.language || 'GitHub',
    description:
      repo.description?.trim() ||
      `Open-source project ${repo.name} hosted on GitHub.`,
    highlights: [
      repo.stargazers_count > 0 ? `${repo.stargazers_count} GitHub stars` : 'Public GitHub repository',
    ],
    tech: tech.length > 0 ? tech : ['GitHub'],
    metric: repo.homepage ? 'Live + Repo' : 'GitHub',
    githubUrl: repo.html_url,
    liveUrl: repo.homepage ?? '',
    source: 'github',
  };
}

export async function fetchGitHubProjects(
  username: string,
  forceRefresh = false
): Promise<ProjectItem[]> {
  if (!forceRefresh) {
    try {
      const cachedRaw = sessionStorage.getItem(CACHE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as { ts: number; items: ProjectItem[] };
        if (Date.now() - parsed.ts < CACHE_TTL_MS) {
          return parsed.items;
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  const res = await fetch(
    `https://api.github.com/users/${encodeURIComponent(username)}/repos?sort=updated&per_page=100`
  );
  if (!res.ok) {
    throw new Error(`GitHub API returned ${res.status}`);
  }

  const repos = (await res.json()) as GitHubRepoApi[];
  const items = repos
    .filter((r) => {
      if (r.fork) return false;
      const lower = r.name.toLowerCase();
      const hasPortfolioTopic = (r.topics ?? []).some((t) => t.toLowerCase() === 'portfolio');
      return hasPortfolioTopic || CURATED_REPO_ALLOWLIST.has(lower);
    })
    .map(mapGitHubRepoToProject);

  try {
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), items }));
  } catch {
    // ignore storage quota errors
  }

  return items;
}

export function mergeAllProjects(
  featured: ProjectItem[],
  customUploaded: ProjectItem[],
  githubSynced: ProjectItem[]
): ProjectItem[] {
  const seenUrls = new Set<string>();
  const result: ProjectItem[] = [];

  const pushUnique = (list: ProjectItem[]) => {
    for (const item of list) {
      const key = item.githubUrl ? item.githubUrl.toLowerCase().replace(/\/+$/, '') : item.id;
      if (seenUrls.has(key)) continue;
      seenUrls.add(key);
      result.push(item);
    }
  };

  if (isEditMode()) {
    pushUnique(customUploaded);
  }
  pushUnique(featured);
  pushUnique(githubSynced);

  return result;
}

export function loadCustomProjects(): ProjectItem[] {
  if (!isEditMode()) return [];
  try {
    const raw = localStorage.getItem(CUSTOM_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ProjectItem[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomProjects(items: ProjectItem[]): void {
  try {
    localStorage.setItem(CUSTOM_PROJECTS_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}
