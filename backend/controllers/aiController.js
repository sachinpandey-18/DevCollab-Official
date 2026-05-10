
const ADVICE_DATABASE = {
  'react': 'For React, stick to functional components and hooks. Use React Query for data fetching and Tailwind for styling to build faster.',
  'node': 'Node.js is powerful. Use Express for simplicity, handle all errors in middleware, and keep your business logic in controllers.',
  'python': 'Python is great for AI/ML. Use FastAPI for high-performance APIs and keep your requirements.txt updated.',
  'database': 'PostgreSQL is generally better for relational data, while MongoDB is excellent for flexible JSON schemas.',
  'debug': 'Check your console logs and network tab first. 90% of issues are visible there. Use a debugger instead of console.log for complex logic.',
  'auth': 'Clerk is a great choice for auth. It handles all the edge cases like MFA and session management for you.',
  'career': 'Focus on building real projects and contributing to open source. Your GitHub profile is your best resume.'
};

exports.enhanceDescription = async (req, res) => {
  const { title, description } = req.body;
  // Simple local enhancement: add a professional tag and capitalize properly
  const enhanced = `🚀 PROJECT: ${title.toUpperCase()}\n\n${description}\n\nThis project is built for collaboration. Looking for passionate developers to join!`;
  res.json({ result: enhanced });
};

exports.generateBio = async (req, res) => {
  const { name, skills, role } = req.body;
  const bio = `${name} is a ${role || 'Developer'} skilled in ${(skills || []).join(', ')}. Passionate about building impactful software and collaborating with other developers.`;
  res.json({ result: bio });
};

exports.matchScore = async (req, res) => {
  const { userSkills, projectTechStack } = req.body;
  const userSet = new Set((userSkills || []).map(s => s.toLowerCase()));
  const projectSet = new Set((projectTechStack || []).map(s => s.toLowerCase()));
  const overlap = [...userSet].filter(s => projectSet.has(s)).length;
  const score = projectSet.size > 0 ? Math.round((overlap / projectSet.size) * 100) : 50;
  res.json({ score, overlap });
};

exports.devBot = async (req, res) => {
  try {
    const { messages } = req.body;
    const lastMsg = messages[messages.length - 1].text.toLowerCase();
    
    let response = "I'm DevBot v2 (Free Rule-based Assistant). Ask me about React, Node, Python, Databases, or Career tips!";
    
    for (const [key, val] of Object.entries(ADVICE_DATABASE)) {
      if (lastMsg.includes(key)) {
        response = val;
        break;
      }
    }
    
    // Simulate slight delay for "bot-like" feel
    setTimeout(() => {
      res.write(response);
      res.end();
    }, 300);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
};

exports.generateReadme = async (req, res) => {
  const { title, description, techStack } = req.body;
  const readme = `# ${title}\n\n${description}\n\n## Tech Stack\n${(techStack || []).map(s => `- ${s}`).join('\n')}\n\n## Installation\n\`\`\`bash\nnpm install\nnpm start\n\`\`\`\n\n## Contributing\nPull requests are welcome!`;
  res.json({ result: readme });
};
