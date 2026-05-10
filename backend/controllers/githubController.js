const GITHUB_TOKEN = process.env.GITHUB_TOKEN || '';
const ghHeaders = {
  'Accept': 'application/vnd.github+json',
  'User-Agent': 'DevCollab-App',
  ...(GITHUB_TOKEN ? { 'Authorization': `token ${GITHUB_TOKEN}` } : {})
};

exports.getGitHubUser = async (req, res) => {
  try {
    const r = await fetch(`https://api.github.com/users/${req.params.username}`, { headers: ghHeaders });
    if (!r.ok) return res.status(r.status).json({ error: 'GitHub user not found' });
    res.json(await r.json());
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getGitHubRepos = async (req, res) => {
  try {
    const r = await fetch(
      `https://api.github.com/users/${req.params.username}/repos?sort=updated&per_page=6`,
      { headers: ghHeaders }
    );
    if (!r.ok) return res.status(r.status).json({ error: 'Could not fetch repos' });
    res.json(await r.json());
  } catch (e) { res.status(500).json({ error: e.message }); }
};

exports.getGitHubRepo = async (req, res) => {
  try {
    const url = req.query.url || '';
    const match = url.match(/github\.com\/([^/]+)\/([^/?\s]+)/);
    if (!match) return res.status(400).json({ error: 'Invalid GitHub URL' });
    const [, owner, repo] = match;
    const [repoRes, topicsRes, langsRes] = await Promise.all([
      fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers: ghHeaders }),
      fetch(`https://api.github.com/repos/${owner}/${repo}/topics`, {
        headers: { ...ghHeaders, 'Accept': 'application/vnd.github.mercy-preview+json' }
      }),
      fetch(`https://api.github.com/repos/${owner}/${repo}/languages`, { headers: ghHeaders })
    ]);
    const repoData   = await repoRes.json();
    const topicsData = topicsRes.ok ? await topicsRes.json() : { names: [] };
    const langsData  = langsRes.ok  ? await langsRes.json()  : {};
    res.json({
      name:        repoData.name,
      description: repoData.description || '',
      stars:       repoData.stargazers_count,
      forks:       repoData.forks_count,
      language:    repoData.language,
      topics:      topicsData.names || [],
      languages:   Object.keys(langsData),
      homepage:    repoData.homepage,
      htmlUrl:     repoData.html_url
    });
  } catch (e) { res.status(500).json({ error: e.message }); }
};
