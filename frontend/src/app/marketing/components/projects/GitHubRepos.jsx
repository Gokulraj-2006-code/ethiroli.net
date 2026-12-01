import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './GitHubRepos.css';

const configuredUsername = import.meta.env.VITE_GITHUB_USERNAME?.trim();
const DEFAULT_USERNAME = configuredUsername || 'Gokulraj-2006-code';
const CACHE_PREFIX = 'ethiroli:github-repos:';
const CACHE_TTL = 10 * 60 * 1000;

const LANGUAGE_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572a5',
  HTML: '#e34c26',
  CSS: '#563d7c',
  SCSS: '#c6538c',
  Java: '#b07219',
  PHP: '#4f5d95',
  'C#': '#178600',
  'C++': '#f34b7d',
  C: '#555555',
  Shell: '#89e051',
  Dart: '#00b4ab',
  Vue: '#41b883',
  Go: '#00add8',
  Ruby: '#701516',
  Kotlin: '#a97bff',
  Swift: '#f05138',
  Rust: '#dea584',
};

const formatCount = (value) => {
  const count = Number(value) || 0;
  if (count < 1000) return String(count);
  return new Intl.NumberFormat('en-IN', {
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(count);
};

const formatRelativeDate = (value) => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Recently updated';
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / 86400000);
  if (diffDays <= 0) return 'Updated today';
  if (diffDays === 1) return 'Updated yesterday';
  if (diffDays < 30) return `Updated ${diffDays} days ago`;
  return `Updated ${date.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`;
};

const readCache = (key) => {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.savedAt || Date.now() - parsed.savedAt > CACHE_TTL) return null;
    return parsed;
  } catch {
    return null;
  }
};

const writeCache = (key, value) => {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage can be unavailable in private browsing; the section still works.
  }
};

const normalizeRepo = (repo) => ({
  id: repo.id || repo.full_name,
  name: repo.name || repo.full_name || 'Untitled repository',
  url: repo.html_url,
  description: repo.description || 'No description added yet.',
  language: repo.language,
  stars: repo.stargazers_count || 0,
  forks: repo.forks_count || 0,
  updatedAt: repo.updated_at,
  topics: Array.isArray(repo.topics) ? repo.topics.slice(0, 3) : [],
});

export default function GitHubRepos({
  username = DEFAULT_USERNAME,
  limit = 6,
  className = '',
}) {
  const cacheKey = useMemo(() => `${CACHE_PREFIX}${username}`, [username]);
  const [repos, setRepos] = useState([]);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncedAt, setSyncedAt] = useState(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const cached = readCache(cacheKey);
    if (cached && reloadToken === 0) {
      setRepos(cached.repos || []);
      setProfile(cached.profile || null);
      setSyncedAt(cached.savedAt || null);
      setLoading(false);
      setError('');
      return undefined;
    }

    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError('');
      const headers = { Accept: 'application/vnd.github+json' };
      const reposUrl = `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&type=owner`;
      const profileUrl = `https://api.github.com/users/${encodeURIComponent(username)}`;

      try {
        const [reposResponse, profileResponse] = await Promise.all([
          fetch(reposUrl, { headers, signal: controller.signal }),
          fetch(profileUrl, { headers, signal: controller.signal }).catch(() => null),
        ]);

        if (!reposResponse.ok) {
          const rateLimited = reposResponse.status === 403 || reposResponse.status === 429;
          throw new Error(rateLimited ? 'rate-limit' : 'request-failed');
        }

        const repoPayload = await reposResponse.json();
        const profilePayload = profileResponse?.ok ? await profileResponse.json() : null;
        if (cancelled) return;

        const normalized = Array.isArray(repoPayload)
          ? repoPayload.filter((repo) => !repo.fork).map(normalizeRepo)
          : [];
        const savedAt = Date.now();
        setRepos(normalized);
        setProfile(profilePayload);
        setSyncedAt(savedAt);
        setLoading(false);
        writeCache(cacheKey, { repos: normalized, profile: profilePayload, savedAt });
      } catch (err) {
        if (cancelled || err.name === 'AbortError') return;
        const stale = readCache(cacheKey);
        if (stale?.repos?.length) {
          setRepos(stale.repos);
          setProfile(stale.profile || null);
          setSyncedAt(stale.savedAt || null);
        }
        setLoading(false);
        setError(
          err.message === 'rate-limit'
            ? 'GitHub’s public API limit has been reached. Please try again in a few minutes.'
            : 'GitHub repositories could not be loaded right now.'
        );
      }
    };

    load();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [cacheKey, reloadToken, username]);

  const retry = useCallback(() => {
    try {
      window.sessionStorage.removeItem(cacheKey);
    } catch {
      // Ignore storage failures and retry the request anyway.
    }
    setReloadToken((value) => value + 1);
  }, [cacheKey]);

  const visibleRepos = repos.slice(0, limit);
  const profileUrl = `https://github.com/${encodeURIComponent(username)}`;
  const repositoriesUrl = `${profileUrl}?tab=repositories`;

  return (
    <section className={`gh-repos ${className}`.trim()} aria-labelledby="gh-repos-title">
      <div className="gh-repos__shell">
        <div className="gh-repos__head">
          <div className="gh-repos__intro">
            <p className="gh-repos__eyebrow">
              <i className="fa-brands fa-github" aria-hidden="true" />
              Open source
            </p>
            <h2 id="gh-repos-title">Live from our GitHub</h2>
            <p className="gh-repos__subtitle">
              Public repositories we are building, shipping, and maintaining in the open.
            </p>
          </div>
          <a
            className="gh-repos__profile"
            href={profileUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <i className="fa-brands fa-github" aria-hidden="true" />
            @{username}
            <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
          </a>
        </div>

        {profile ? (
          <dl className="gh-repos__stats">
            <div>
              <dt>Public repos</dt>
              <dd>{formatCount(profile.public_repos)}</dd>
            </div>
            <div>
              <dt>Followers</dt>
              <dd>{formatCount(profile.followers)}</dd>
            </div>
            <div>
              <dt>Following</dt>
              <dd>{formatCount(profile.following)}</dd>
            </div>
          </dl>
        ) : null}

        {loading ? (
          <div className="gh-repos__grid" aria-busy="true" aria-label="Loading GitHub repositories">
            {Array.from({ length: Math.min(limit, 3) }).map((_, index) => (
              <div className="gh-repos__card gh-repos__card--skeleton" key={`github-skeleton-${index}`}>
                <span className="gh-repos__skeleton-line gh-repos__skeleton-line--title" />
                <span className="gh-repos__skeleton-line" />
                <span className="gh-repos__skeleton-line gh-repos__skeleton-line--short" />
              </div>
            ))}
          </div>
        ) : visibleRepos.length > 0 ? (
          <div className="gh-repos__grid">
            {visibleRepos.map((repo) => (
              <article className="gh-repos__card" key={repo.id}>
                <div className="gh-repos__card-head">
                  <a
                    className="gh-repos__name"
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <i className="fa-brands fa-github" aria-hidden="true" />
                    {repo.name}
                  </a>
                  <a
                    className="gh-repos__open"
                    href={repo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Open ${repo.name} on GitHub`}
                  >
                    <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
                  </a>
                </div>

                <p className="gh-repos__description">{repo.description}</p>

                {repo.topics.length > 0 ? (
                  <ul className="gh-repos__topics" aria-label="Repository topics">
                    {repo.topics.map((topic) => (
                      <li key={`${repo.id}-${topic}`}>{topic}</li>
                    ))}
                  </ul>
                ) : null}

                <div className="gh-repos__meta">
                  {repo.language ? (
                    <span className="gh-repos__language">
                      <span
                        className="gh-repos__language-dot"
                        style={{ background: LANGUAGE_COLORS[repo.language] || '#8a9a97' }}
                        aria-hidden="true"
                      />
                      {repo.language}
                    </span>
                  ) : null}
                  <span title={`${repo.stars} stars`}>
                    <i className="fa-solid fa-star" aria-hidden="true" />
                    {formatCount(repo.stars)}
                  </span>
                  <span title={`${repo.forks} forks`}>
                    <i className="fa-solid fa-code-branch" aria-hidden="true" />
                    {formatCount(repo.forks)}
                  </span>
                  <span className="gh-repos__updated">{formatRelativeDate(repo.updatedAt)}</span>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="gh-repos__empty" role="status">
            <i className="fa-brands fa-github" aria-hidden="true" />
            <h3>No public repositories yet</h3>
            <p>The public work will appear here as soon as repositories are published.</p>
            <a href={repositoriesUrl} target="_blank" rel="noopener noreferrer">
              View GitHub account
            </a>
          </div>
        )}

        {error && visibleRepos.length === 0 ? (
          <div className="gh-repos__error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={retry}>Try again</button>
          </div>
        ) : null}

        <div className="gh-repos__footer">
          <span>
            {syncedAt
              ? `Synced from GitHub ${formatRelativeDate(new Date(syncedAt).toISOString()).replace('Updated', '').trim().toLowerCase()}`
              : 'Fetched from the public GitHub API'}
          </span>
          <a href={repositoriesUrl} target="_blank" rel="noopener noreferrer">
            View all repositories
            <i className="fa-solid fa-arrow-right" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
