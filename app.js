const resumeText = document.querySelector("#resumeText");
const jobText = document.querySelector("#jobText");
const resumeFile = document.querySelector("#resumeFile");
const jobFile = document.querySelector("#jobFile");
const resumeMeta = document.querySelector("#resumeMeta");
const jobMeta = document.querySelector("#jobMeta");
const analyzeButton = document.querySelector("#analyzeButton");
const sampleButton = document.querySelector("#sampleButton");
const clearButton = document.querySelector("#clearButton");
const analysisState = document.querySelector("#analysisState");
const scoreValue = document.querySelector("#scoreValue");
const verdictTitle = document.querySelector("#verdictTitle");
const verdictText = document.querySelector("#verdictText");
const metricList = document.querySelector("#metricList");
const matchesPanel = document.querySelector("#matchesPanel");
const gapsPanel = document.querySelector("#gapsPanel");
const suggestionsPanel = document.querySelector("#suggestionsPanel");
const scoreCanvas = document.querySelector("#scoreCanvas");

if (window.pdfjsLib) {
  window.pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
}

const STOP_WORDS = new Set([
  "a",
  "about",
  "above",
  "after",
  "all",
  "also",
  "an",
  "and",
  "any",
  "are",
  "as",
  "at",
  "be",
  "been",
  "but",
  "by",
  "can",
  "candidate",
  "candidates",
  "company",
  "drive",
  "engineer",
  "engineering",
  "extensive",
  "for",
  "from",
  "has",
  "have",
  "hiring",
  "including",
  "in",
  "into",
  "is",
  "it",
  "its",
  "join",
  "leading",
  "more",
  "of",
  "on",
  "or",
  "our",
  "that",
  "the",
  "their",
  "this",
  "to",
  "team",
  "teams",
  "with",
  "will",
  "you",
  "your",
]);

const GENERIC_KEYWORDS = new Set([
  "ability",
  "across",
  "amd",
  "applicant",
  "applicants",
  "best",
  "business",
  "career",
  "collaborative",
  "continuous",
  "development",
  "environment",
  "execution",
  "experience",
  "experiences",
  "expected",
  "fast",
  "global",
  "great",
  "group",
  "high",
  "impact",
  "innovation",
  "innovative",
  "internal",
  "looking",
  "mission",
  "opportunity",
  "organization",
  "passion",
  "preferred",
  "required",
  "requirements",
  "responsibilities",
  "responsible",
  "role",
  "seeking",
  "silicon",
  "solutions",
  "strong",
  "successful",
  "support",
  "work",
  "working",
  "world",
]);

const RELEVANT_KEYWORD_HINTS = [
  "accessibility",
  "analytics",
  "api",
  "architecture",
  "automation",
  "backend",
  "cloud",
  "compliance",
  "data",
  "database",
  "debugging",
  "design",
  "distributed",
  "frontend",
  "infrastructure",
  "integration",
  "latency",
  "machine",
  "metrics",
  "mobile",
  "model",
  "performance",
  "pipeline",
  "platform",
  "product",
  "programming",
  "quality",
  "reliability",
  "reporting",
  "research",
  "scalability",
  "security",
  "software",
  "systems",
  "testing",
  "ui",
  "ux",
  "workflow",
];

const SKILLS = [
  "javascript",
  "typescript",
  "react",
  "next.js",
  "node.js",
  "express",
  "python",
  "django",
  "flask",
  "fastapi",
  "java",
  "spring",
  "c++",
  "c#",
  "go",
  "rust",
  "sql",
  "postgresql",
  "mysql",
  "mongodb",
  "redis",
  "aws",
  "azure",
  "gcp",
  "docker",
  "kubernetes",
  "terraform",
  "graphql",
  "rest api",
  "html",
  "css",
  "tailwind",
  "figma",
  "machine learning",
  "data analysis",
  "pandas",
  "numpy",
  "tensorflow",
  "pytorch",
  "excel",
  "tableau",
  "power bi",
  "salesforce",
  "hubspot",
  "seo",
  "analytics",
  "project management",
  "agile",
  "scrum",
  "leadership",
  "communication",
  "customer support",
  "crm",
  "git",
  "github",
  "ci/cd",
  "testing",
  "jest",
  "playwright",
];

const ACTION_VERBS = [
  "achieved",
  "automated",
  "built",
  "created",
  "delivered",
  "designed",
  "drove",
  "improved",
  "increased",
  "launched",
  "led",
  "managed",
  "optimized",
  "reduced",
  "shipped",
  "scaled",
];

const sampleResume = `Alex Morgan
Frontend Developer

Built React and TypeScript dashboards used by sales teams to track pipeline health.
Improved page load time by 38% by optimizing bundle size, image delivery, and API calls.
Created reusable component libraries with HTML, CSS, Jest tests, and GitHub CI workflows.
Partnered with product managers, designers in Figma, and backend engineers using REST APIs.
Experience with Node.js, PostgreSQL, analytics instrumentation, Agile delivery, and customer-facing product work.

Education
B.S. Computer Science`;

const sampleJob = `We are hiring a Frontend Engineer to build customer-facing SaaS workflows.
Required skills: React, TypeScript, JavaScript, HTML, CSS, REST API integration, Git, testing, and strong communication.
Nice to have: Next.js, analytics, Figma, PostgreSQL, and CI/CD experience.
The role involves improving performance, partnering with product and design, and shipping polished UI experiences.
Bachelor's degree in Computer Science or equivalent experience preferred.`;

function normalize(text) {
  return text.toLowerCase().replace(/[^\w+#./% -]+/g, " ");
}

function words(text) {
  return normalize(text)
    .split(/\s+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 2 && !STOP_WORDS.has(word));
}

function keywordFrequency(text) {
  const counts = new Map();
  for (const word of words(text)) {
    counts.set(word, (counts.get(word) || 0) + 1);
  }
  return counts;
}

function isRelevantKeyword(word) {
  if (/^\d+$/.test(word) || GENERIC_KEYWORDS.has(word)) {
    return false;
  }
  if (SKILLS.some((skill) => skill.includes(word) || word.includes(skill))) {
    return true;
  }
  if (RELEVANT_KEYWORD_HINTS.some((hint) => word.includes(hint) || hint.includes(word))) {
    return true;
  }
  return word.length >= 5 && !/(ing|ive|ful|ous|able)$/.test(word);
}

function topKeywords(text, limit = 34) {
  return [...keywordFrequency(text).entries()]
    .filter(([word]) => isRelevantKeyword(word))
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([word]) => word);
}

function hasPhrase(text, phrase) {
  return normalize(text).includes(phrase.toLowerCase());
}

function extractSkills(text) {
  return SKILLS.filter((skill) => hasPhrase(text, skill));
}

function extractYears(text) {
  const matches = [...normalize(text).matchAll(/(\d+)\+?\s*(?:years|yrs)/g)];
  return matches.length ? Math.max(...matches.map((match) => Number(match[1]))) : 0;
}

function hasEducationSignal(text) {
  const educationText = text
    .toLowerCase()
    .replace(/[.'’]/g, "")
    .replace(/\s+/g, " ");

  return /\b(bachelor|bachelors|basc|bascs|bsc|bs|ba|master|masters|masc|msc|ms|ma|mba|phd|doctorate|computer science|equivalent experience)\b/i.test(
    educationText,
  );
}

function hasMeasurableImpact(text) {
  return /(\d+%|\$\d+|\d+x|\b\d+\s*(users|customers|clients|hours|days|weeks|months|employees)\b)/i.test(text);
}

function overlap(required, actual) {
  const actualSet = new Set(actual);
  return required.filter((item) => actualSet.has(item));
}

function unique(items) {
  return [...new Set(items)];
}

function scoreMatch(resume, job) {
  const resumeSkills = extractSkills(resume);
  const jobSkills = extractSkills(job);
  const matchedSkills = overlap(jobSkills, resumeSkills);
  const missingSkills = jobSkills.filter((skill) => !matchedSkills.includes(skill));

  const jobKeywords = topKeywords(job);
  const resumeKeywordSet = new Set(topKeywords(resume, 80));
  const matchedKeywords = jobKeywords.filter((keyword) => resumeKeywordSet.has(keyword));
  const missingKeywords = jobKeywords.filter((keyword) => !resumeKeywordSet.has(keyword)).slice(0, 16);

  const jobYears = extractYears(job);
  const resumeYears = extractYears(resume);
  const jobHasEducationRequirement = hasEducationSignal(job);
  const resumeHasEducation = hasEducationSignal(resume);
  const measurableImpact = hasMeasurableImpact(resume);
  const actionVerbCount = ACTION_VERBS.filter((verb) => hasPhrase(resume, verb)).length;
  const hasWorkEvidence = /\b(project|experience|work|built|managed|led)\b/i.test(resume);
  const experienceScore = jobYears === 0 ? 100 : Math.min(100, Math.round((resumeYears / jobYears) * 100));
  const skillsScore = jobSkills.length ? Math.round((matchedSkills.length / jobSkills.length) * 100) : 100;
  const keywordScore = jobKeywords.length ? Math.round((matchedKeywords.length / jobKeywords.length) * 100) : 100;
  const educationScore = jobHasEducationRequirement ? (resumeHasEducation ? 100 : 35) : 100;
  const evidenceScore = Math.min(
    100,
    (measurableImpact ? 45 : 10) +
      Math.min(40, actionVerbCount * 8) +
      (hasWorkEvidence ? 15 : 0),
  );

  const score = Math.round(
    skillsScore * 0.5 +
      keywordScore * 0.08 +
      experienceScore * 0.14 +
      educationScore * 0.13 +
      evidenceScore * 0.15,
  );

  return {
    score,
    matchedSkills,
    missingSkills,
    matchedKeywords,
    missingKeywords,
    textSimilarity: {
      matched: matchedKeywords,
      missing: missingKeywords,
      total: jobKeywords.length,
    },
    skillSummary: {
      matched: matchedSkills.length,
      missing: missingSkills.length,
      total: jobSkills.length,
      score: skillsScore,
      required: jobSkills,
    },
    metrics: [
      ["Skill match", skillsScore, `${matchedSkills.length} of ${jobSkills.length || 0} detected job skills matched.`],
      ["Text similarity", keywordScore, `${matchedKeywords.length} of ${jobKeywords.length || 0} filtered job terms also appeared in the resume. This has a small effect on the score.`],
      ["Experience estimate", experienceScore, jobYears ? `${resumeYears || 0} of ${jobYears} requested years detected.` : "No exact years requirement detected."],
      ["Education match", educationScore, jobHasEducationRequirement ? (resumeHasEducation ? "Degree requirement detected in the resume." : "The job appears to ask for a degree, but the resume degree was not clearly detected.") : "No clear degree requirement detected in the job post."],
      ["Resume proof", evidenceScore, `${actionVerbCount} strong action verbs found. ${measurableImpact ? "Measurable impact found." : "No measurable impact like %, $, users, or time saved was detected."}`],
    ],
  };
}

function verdictFor(score) {
  if (score >= 82) {
    return ["Strong match", "Your resume already mirrors the role well. Focus on tightening bullets around the highest-priority responsibilities."];
  }
  if (score >= 65) {
    return ["Good base", "You have meaningful overlap, but a few missing skills or weaker keyword signals may keep the resume from ranking higher."];
  }
  if (score >= 45) {
    return ["Needs targeting", "The resume needs more role-specific language and stronger evidence for the job's required capabilities."];
  }
  return ["Low match", "This resume is not currently aligned with the posting. Start by adding truthful evidence for the core requirements."];
}

function renderScore(score) {
  const context = scoreCanvas.getContext("2d");
  const size = scoreCanvas.width;
  const center = size / 2;
  const radius = 102;
  const start = -Math.PI / 2;
  const end = start + Math.PI * 2 * (score / 100);

  context.clearRect(0, 0, size, size);
  context.lineWidth = 18;
  context.lineCap = "round";
  context.strokeStyle = "#e5ecef";
  context.beginPath();
  context.arc(center, center, radius, 0, Math.PI * 2);
  context.stroke();

  context.strokeStyle = score >= 80 ? "#15803d" : score >= 60 ? "#0f766e" : score >= 42 ? "#b45309" : "#be123c";
  context.beginPath();
  context.arc(center, center, radius, start, end);
  context.stroke();

  context.lineWidth = 2;
  context.strokeStyle = "rgba(23, 32, 38, 0.08)";
  for (let index = 0; index < 32; index += 1) {
    const angle = (Math.PI * 2 * index) / 32;
    const inner = radius - 32;
    const outer = radius - 24;
    context.beginPath();
    context.moveTo(center + Math.cos(angle) * inner, center + Math.sin(angle) * inner);
    context.lineTo(center + Math.cos(angle) * outer, center + Math.sin(angle) * outer);
    context.stroke();
  }
}

function renderMetrics(metrics) {
  metricList.innerHTML = metrics
    .map(
      ([label, value, note]) => `
        <div class="metric">
          <div class="metric-row">
            <span>${label}</span>
            <span>${value}%</span>
          </div>
          <div class="bar"><span style="width: ${value}%"></span></div>
          <p class="metric-note">${note}</p>
        </div>
      `,
    )
    .join("");
}

function tags(items, tone = "") {
  if (!items.length) {
    return `<p class="empty-state">Nothing to show yet.</p>`;
  }
  return `<div class="tag-cloud">${items.map((item) => `<span class="tag ${tone}">${item}</span>`).join("")}</div>`;
}

function renderSuggestions(result) {
  const suggestions = [];
  if (result.missingSkills.length) {
    suggestions.push(`Add truthful examples for: ${result.missingSkills.slice(0, 6).join(", ")}.`);
  }
  if (result.metrics.find(([label]) => label === "Resume proof")[1] < 70) {
    suggestions.push("Rewrite bullets to include action, scope, and measurable impact, such as percentage improvement, users served, revenue, time saved, or volume handled.");
  }
  if (result.metrics.find(([label]) => label === "Skill match")[1] < 75) {
    suggestions.push("Put the most relevant skills in a visible skills section and repeat them in work bullets with concrete context.");
  }
  if (!suggestions.length) {
    suggestions.push("Lead with the role title, keep the top third of the resume focused on this job, and remove low-relevance details.");
  }

  suggestionsPanel.innerHTML = `<ul class="suggestion-list">${suggestions.map((item) => `<li>${item}</li>`).join("")}</ul>`;
}

function renderScoreReasons(result) {
  const belowFullScore = result.metrics.filter(([, value]) => value < 100);

  if (!belowFullScore.length) {
    return `<p class="empty-state">No score gaps detected. Every breakdown category is currently at 100%.</p>`;
  }

  return `
    <ul class="score-reason-list">
      ${belowFullScore
        .map(
          ([label, value, note]) => `
            <li>
              <strong>${label}: ${value}%</strong>
              <span>${note}</span>
            </li>
          `,
        )
        .join("")}
    </ul>
  `;
}

function renderTextSimilarityDetails(result) {
  if (!result.textSimilarity.total) {
    return "";
  }

  const matched = result.textSimilarity.matched.slice(0, 18);
  const missing = result.textSimilarity.missing.slice(0, 18);

  return `
    <h2 style="margin-top: 18px;">Text Similarity Terms</h2>
    <p class="gap-summary">
      These are filtered job terms, not required skills. They have only a small effect on the score.
    </p>
    <h2 style="margin-top: 14px;">Terms Found In Resume</h2>
    ${tags(matched, "")}
    <h2 style="margin-top: 14px;">Terms Not Found In Resume</h2>
    ${tags(missing, "warn")}
  `;
}

function analyze() {
  const resume = resumeText.value.trim();
  const job = jobText.value.trim();

  if (!resume || !job) {
    analysisState.textContent = "Add resume and job";
    verdictTitle.textContent = "Ready when you are";
    verdictText.textContent = "Paste text or upload PDF/TXT files, then run the analysis.";
    scoreValue.textContent = "0";
    renderScore(0);
    renderMetrics([
      ["Skill match", 0, "No job skills detected yet."],
      ["Text similarity", 0, "No role text detected yet."],
      ["Experience estimate", 0, "No experience requirement detected yet."],
      ["Education match", 0, "No education requirement detected yet."],
      ["Resume proof", 0, "No resume evidence detected yet."],
    ]);
    matchesPanel.innerHTML = `<p class="empty-state">Matched skills and keywords will appear here.</p>`;
    gapsPanel.innerHTML = `<p class="empty-state">Missing skills will appear here.</p>`;
    suggestionsPanel.innerHTML = `<p class="empty-state">Targeting suggestions will appear here.</p>`;
    return;
  }

  const result = scoreMatch(resume, job);
  const [title, description] = verdictFor(result.score);

  analysisState.textContent = "Analyzed";
  scoreValue.textContent = result.score;
  verdictTitle.textContent = title;
  verdictText.textContent = description;
  renderScore(result.score);
  renderMetrics(result.metrics);
  matchesPanel.innerHTML = `
    <h2>Matched Skills</h2>
    ${tags(result.matchedSkills, "")}
    <h2 style="margin-top: 18px;">Relevant Keyword Matches</h2>
    ${tags(result.matchedKeywords.slice(0, 18), "")}
  `;
  gapsPanel.innerHTML = `
    <h2>Skill Gap Summary</h2>
    <p class="gap-summary">
      Matched ${result.skillSummary.matched} of ${result.skillSummary.total || 0} detected job skills.
      Skill match is ${result.skillSummary.score}% because it is calculated as matched skills divided by detected job skills.
    </p>
    ${
      result.skillSummary.required.length
        ? `<p class="gap-summary"><strong>Detected job skills:</strong> ${result.skillSummary.required.join(", ")}.</p>`
        : `<p class="gap-summary">No tracked skills were detected in the job description.</p>`
    }
    <h2 style="margin-top: 18px;">Missing Skills</h2>
    ${
      result.missingSkills.length
        ? tags(result.missingSkills, "danger")
        : `<p class="empty-state">No missing skills detected from the tracked skills list.</p>`
    }
    <h2 style="margin-top: 18px;">Why Scores Are Below 100</h2>
    ${renderScoreReasons(result)}
    ${renderTextSimilarityDetails(result)}
  `;
  renderSuggestions(result);
}

function describeText(text) {
  const wordCount = words(text).length;
  return `${wordCount.toLocaleString()} useful words`;
}

async function extractPdfText(file) {
  if (!window.pdfjsLib) {
    throw new Error("PDF reader did not load. Check your internet connection and try again.");
  }

  const buffer = await file.arrayBuffer();
  const pdf = await window.pdfjsLib.getDocument({ data: buffer }).promise;
  const pageTexts = [];

  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber += 1) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(" ");
    pageTexts.push(pageText);
  }

  return pageTexts.join("\n\n").trim();
}

async function readFile(file, target, meta) {
  if (!file) return;
  const isPdf = file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  try {
    analysisState.textContent = "Reading file";
    meta.textContent = `Reading ${file.name}...`;

    const text = isPdf ? await extractPdfText(file) : await file.text();

    if (!text) {
      throw new Error("No readable text was found in this file.");
    }

    target.value = text;
    meta.textContent = `${file.name} · ${describeText(text)}`;
    analysisState.textContent = resumeText.value.trim() && jobText.value.trim() ? "Ready to analyze" : "Add resume and job";
  } catch (error) {
    meta.textContent = error.message;
    analysisState.textContent = "Upload issue";
  }
}

resumeFile.addEventListener("change", (event) => readFile(event.target.files[0], resumeText, resumeMeta));
jobFile.addEventListener("change", (event) => readFile(event.target.files[0], jobText, jobMeta));
analyzeButton.addEventListener("click", analyze);
sampleButton.addEventListener("click", () => {
  resumeText.value = sampleResume;
  jobText.value = sampleJob;
  resumeMeta.textContent = describeText(sampleResume);
  jobMeta.textContent = describeText(sampleJob);
  analyze();
});
clearButton.addEventListener("click", () => {
  resumeText.value = "";
  jobText.value = "";
  resumeMeta.textContent = "Paste text or upload a PDF/TXT resume.";
  jobMeta.textContent = "Paste text or upload a PDF/TXT job description.";
  analyze();
});

document.querySelectorAll(".tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach((item) => item.classList.remove("active"));
    document.querySelectorAll(".tab-panel").forEach((panel) => panel.classList.remove("active"));
    tab.classList.add("active");
    document.querySelector(`#${tab.dataset.tab}Panel`).classList.add("active");
  });
});

[resumeText, jobText].forEach((field) => {
  field.addEventListener("input", () => {
    analysisState.textContent = resumeText.value.trim() && jobText.value.trim() ? "Ready to analyze" : "Add resume and job";
  });
});

analyze();
