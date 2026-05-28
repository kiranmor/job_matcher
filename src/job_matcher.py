from __future__ import annotations

import argparse
import json
import re
from dataclasses import asdict, dataclass
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity


SKILLS = [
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
]

SKILL_ALIASES = {
    "javascript": ["js", "typescript"],
    "rest api": ["rest apis", "api integration", "api calls"],
    "git": ["github"],
    "ci/cd": ["ci workflows", "continuous integration", "github actions"],
    "testing": ["tests", "unit tests", "jest"],
    "communication": ["partnered", "collaborated", "stakeholders", "cross-functional"],
}

ACTION_VERBS = [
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
]


@dataclass(frozen=True)
class MatchReport:
    overall_score: float
    semantic_similarity: float
    skill_match_score: float
    education_score: float
    evidence_score: float
    matched_skills: list[str]
    missing_skills: list[str]
    important_job_terms: list[str]
    recommendations: list[str]


def load_text(path: str | Path) -> str:
    return Path(path).read_text(encoding="utf-8").strip()


def _normalize(text: str) -> str:
    return re.sub(r"\s+", " ", text.lower()).strip()


def extract_skills(text: str) -> list[str]:
    normalized = _normalize(text)
    found = []

    for skill in SKILLS:
        phrases = [skill.lower(), *SKILL_ALIASES.get(skill, [])]
        if any(re.search(r"(?<!\w)" + re.escape(phrase) + r"(?!\w)", normalized) for phrase in phrases):
            found.append(skill)

    return found


def tfidf_similarity(resume_text: str, job_text: str) -> tuple[float, TfidfVectorizer]:
    vectorizer = TfidfVectorizer(
        stop_words="english",
        ngram_range=(1, 2),
        min_df=1,
        max_features=700,
    )
    matrix = vectorizer.fit_transform([resume_text, job_text])
    similarity = cosine_similarity(matrix[0:1], matrix[1:2])[0][0]
    return round(float(similarity) * 100, 2), vectorizer


def important_terms(job_text: str, vectorizer: TfidfVectorizer, top_n: int = 15) -> list[str]:
    job_vector = vectorizer.transform([job_text])
    feature_names = vectorizer.get_feature_names_out()
    weights = job_vector.toarray()[0]
    ranked_indices = weights.argsort()[::-1]

    terms = []
    for index in ranked_indices:
        if weights[index] <= 0:
            continue
        term = feature_names[index]
        if len(term) > 2:
            terms.append(term)
        if len(terms) == top_n:
            break

    return terms


def evidence_score(resume_text: str) -> float:
    normalized = _normalize(resume_text)
    has_numbers = bool(
        re.search(
            r"(\d+%|\$\d+|\d+x|\b\d+\s*(users|customers|clients|hours|days|weeks|months|employees)\b)",
            normalized,
        )
    )
    verb_hits = sum(1 for verb in ACTION_VERBS if re.search(rf"\b{verb}\b", normalized))
    score = (45 if has_numbers else 10) + min(40, verb_hits * 8) + 15
    return round(min(score, 100), 2)


def has_education_signal(text: str) -> bool:
    education_text = re.sub(r"[.'’]", "", text.lower())
    education_text = re.sub(r"\s+", " ", education_text)
    return bool(
        re.search(
            r"\b(bachelor|bachelors|basc|bascs|bsc|bs|ba|master|masters|masc|msc|ms|ma|mba|phd|doctorate|computer science|equivalent experience)\b",
            education_text,
        )
    )


def build_recommendations(
    missing_skills: list[str],
    similarity: float,
    evidence: float,
    important_job_terms: list[str],
) -> list[str]:
    recommendations = []

    if missing_skills:
        recommendations.append(
            "Add truthful project or work examples for these missing skills: "
            + ", ".join(missing_skills[:8])
            + "."
        )
    if evidence < 70:
        recommendations.append(
            "Strengthen bullet points with measurable impact, such as percentages, scale, time saved, revenue, or users served."
        )
    if not recommendations:
        recommendations.append(
            "The resume is well aligned. Keep the most relevant skills near the top and tailor the first few bullets to this role."
        )

    return recommendations


def calculate_match_report(resume_text: str, job_text: str) -> MatchReport:
    similarity, vectorizer = tfidf_similarity(resume_text, job_text)

    resume_skills = set(extract_skills(resume_text))
    job_skills = extract_skills(job_text)
    matched_skills = [skill for skill in job_skills if skill in resume_skills]
    missing_skills = [skill for skill in job_skills if skill not in resume_skills]

    skill_match = round((len(matched_skills) / len(job_skills)) * 100, 2) if job_skills else 75.0
    education = 100.0 if has_education_signal(resume_text) else 35.0 if has_education_signal(job_text) else 80.0
    evidence = evidence_score(resume_text)
    terms = important_terms(job_text, vectorizer)

    overall = round((similarity * 0.12) + (skill_match * 0.58) + (education * 0.15) + (evidence * 0.15), 2)

    return MatchReport(
        overall_score=overall,
        semantic_similarity=similarity,
        skill_match_score=skill_match,
        education_score=education,
        evidence_score=evidence,
        matched_skills=matched_skills,
        missing_skills=missing_skills,
        important_job_terms=terms,
        recommendations=build_recommendations(missing_skills, similarity, evidence, terms),
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Score a resume against a job description.")
    parser.add_argument("--resume", default="sample_data/sample_resume.txt", help="Path to resume text file")
    parser.add_argument(
        "--job",
        default="sample_data/sample_job_description.txt",
        help="Path to job description text file",
    )
    args = parser.parse_args()

    report = calculate_match_report(load_text(args.resume), load_text(args.job))
    print(json.dumps(asdict(report), indent=2))


if __name__ == "__main__":
    main()
