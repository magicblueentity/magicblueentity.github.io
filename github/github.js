(() => {
  'use strict';

  const githubStats = document.querySelector('.github-stats-grid');
  const githubStatsStatus = document.getElementById('github-stats-status');
  const repositoryList = document.getElementById('github-repository-list');

  if (!githubStats || !githubStatsStatus || !repositoryList) return;

  const githubApi = 'https://api.github.com';
  const username = 'magicblueentity';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const number = new Intl.NumberFormat();
  const date = new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric' });

  const getNextPage = (linkHeader) =>
    linkHeader?.match(/<([^>]+)>;\s*rel="next"/)?.[1] || null;

  const animateNumber = (element, target, delay) => {
    if (reducedMotion.matches) {
      element.textContent = number.format(target);
      return;
    }

    const stiffness = 210;
    const damping = 26;
    const startsAt = performance.now() + delay;
    let value = 0;
    let velocity = 0;
    let previousTime = startsAt;

    const frame = (time) => {
      if (time < startsAt) {
        requestAnimationFrame(frame);
        return;
      }

      const delta = Math.min((time - previousTime) / 1000, 0.032);
      previousTime = time;
      const acceleration = stiffness * (target - value) - damping * velocity;
      velocity += acceleration * delta;
      value += velocity * delta;

      if (Math.abs(target - value) < 0.5 && Math.abs(velocity) < 1) {
        element.textContent = number.format(target);
        return;
      }

      element.textContent = number.format(Math.max(0, Math.round(value)));
      requestAnimationFrame(frame);
    };

    requestAnimationFrame(frame);
  };

  const request = async (url) => {
    const response = await fetch(url, {
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });

    if (!response.ok) {
      throw new Error(`GitHub API request failed (${response.status}).`);
    }

    return response;
  };

  const updateProfile = (user) => {
    const title = document.getElementById('github-title');
    const handle = document.getElementById('github-handle');
    const bio = document.getElementById('github-bio');
    const avatar = document.getElementById('github-avatar');
    const avatarFallback = document.getElementById('github-avatar-fallback');
    const profileLink = document.querySelector('.github-profile-link');
    const repositoriesLink = document.querySelector('.github-repositories-heading > a');

    title.textContent = user.name || user.login;
    handle.textContent = `@${user.login}`;
    handle.href = user.html_url;
    profileLink.href = user.html_url;
    repositoriesLink.href = `${user.html_url}?tab=repositories`;

    if (user.bio) {
      bio.textContent = user.bio;
      bio.hidden = false;
    }

    avatar.addEventListener(
      'error',
      () => {
        avatar.hidden = true;
        avatarFallback.hidden = false;
      },
      { once: true },
    );
    avatar.alt = `${user.login} profile picture`;
    avatarFallback.hidden = true;
    avatar.hidden = false;
    avatar.src = user.avatar_url;
  };

  const createRepositoryRow = (repo) => {
    const row = document.createElement('a');
    row.className = 'github-repository-row';
    row.href = repo.html_url;
    row.target = '_blank';
    row.rel = 'noopener noreferrer';

    const main = document.createElement('div');
    main.className = 'github-repository-main';

    const name = document.createElement('h3');
    name.className = 'github-repository-name';
    name.textContent = repo.name;
    main.append(name);

    if (repo.description) {
      const description = document.createElement('p');
      description.className = 'github-repository-description';
      description.textContent = repo.description;
      main.append(description);
    }

    const meta = document.createElement('div');
    meta.className = 'github-repository-meta';

    if (repo.language) {
      const language = document.createElement('span');
      language.className = 'github-repository-language';
      language.textContent = repo.language;
      meta.append(language);
    }

    const stars = document.createElement('span');
    stars.className = 'github-repository-stars';
    stars.textContent = `${number.format(repo.stargazers_count)} ${
      repo.stargazers_count === 1 ? 'star' : 'stars'
    }`;
    meta.append(stars);

    const updated = document.createElement('time');
    updated.dateTime = repo.updated_at;
    updated.textContent = `Updated ${date.format(new Date(repo.updated_at))}`;
    meta.append(updated);

    row.append(main, meta);
    return row;
  };

  const renderRepositories = (repos) => {
    const recentRepos = repos.slice(0, 6);

    if (recentRepos.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'github-repository-empty';
      empty.textContent = 'No public repositories found.';
      repositoryList.replaceChildren(empty);
      return;
    }

    repositoryList.replaceChildren(...recentRepos.map(createRepositoryRow));
  };

  const loadGithubStats = async () => {
    githubStats.setAttribute('aria-busy', 'true');
    repositoryList.setAttribute('aria-busy', 'true');

    try {
      const [userResponse, reposResponse] = await Promise.all([
        request(`${githubApi}/users/${username}`),
        request(`${githubApi}/users/${username}/repos?per_page=100&sort=updated`),
      ]);
      const [user, firstPage] = await Promise.all([
        userResponse.json(),
        reposResponse.json(),
      ]);
      const repos = [...firstPage];
      let nextPage = getNextPage(reposResponse.headers.get('Link'));

      while (nextPage) {
        const response = await request(nextPage);
        repos.push(...(await response.json()));
        nextPage = getNextPage(response.headers.get('Link'));
      }

      updateProfile(user);
      renderRepositories(repos);

      const values = {
        'github-followers': user.followers,
        'github-repos': user.public_repos,
        'github-stars': repos.reduce((sum, repo) => sum + repo.stargazers_count, 0),
        'github-forks': repos.reduce((sum, repo) => sum + repo.forks_count, 0),
      };

      Object.entries(values).forEach(([id, value], index) => {
        const output = document.getElementById(id);
        if (output) animateNumber(output, value, index * 65);
      });
      githubStatsStatus.textContent = '';
    } catch (error) {
      console.error('Unable to load public GitHub stats:', error);
      const link = document.createElement('a');
      link.href = `https://github.com/${username}`;
      link.textContent = 'View the profile on GitHub.';
      githubStatsStatus.replaceChildren('Stats are temporarily unavailable. ', link);

      const unavailable = document.createElement('p');
      unavailable.className = 'github-repository-empty';
      unavailable.textContent = 'Repositories are temporarily unavailable.';
      repositoryList.replaceChildren(unavailable);
    } finally {
      githubStats.setAttribute('aria-busy', 'false');
      repositoryList.setAttribute('aria-busy', 'false');
    }
  };

  loadGithubStats();
})();
