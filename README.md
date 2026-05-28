# Resume Job Matcher

An NLP project that compares a resume with a job description and produces a match score, matched skills, missing skills, score explanations, and resume improvement suggestions.

The main ML artifact is the Jupyter notebook:

**[Resume_Job_Matcher.ipynb](Resume_Job_Matcher.ipynb)**

GitHub renders `.ipynb` files directly in the browser, so this repository is designed as a notebook-first machine learning project with an interactive web demo.

## Demo

- **ML notebook:** [Resume_Job_Matcher.ipynb](Resume_Job_Matcher.ipynb)
- **Web demo:** `index.html`
- **Live demo:** Coming soon on Vercel

## What It Uses

- TF-IDF vectorization for resume and job description text
- cosine similarity for semantic overlap
- rule-based skill extraction
- weighted final scoring
- score explanations for missing skills, text similarity, education, experience, and resume evidence
- PDF/TXT upload support in the browser demo
- recommendation generation for resume targeting

## Project Structure

```text
.
├── Resume_Job_Matcher.ipynb
├── src/
│   └── job_matcher.py
├── sample_data/
│   ├── sample_resume.txt
│   └── sample_job_description.txt
├── index.html
├── styles.css
├── app.js
├── requirements.txt
└── README.md
```

## Run Locally

Create and activate a virtual environment:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Run the Python matcher:

```bash
python3 -m src.job_matcher
```

Open the notebook:

```bash
jupyter notebook Resume_Job_Matcher.ipynb
```

Run the website demo:

```bash
python3 -m http.server 8000
```

Then open:

```text
http://localhost:8000
```

## Portfolio Notes

This project is intentionally explainable. It does not claim to replace an applicant tracking system or hiring decision. It shows how NLP techniques can rank text similarity, identify missing role signals, and turn the result into actionable resume feedback.

Do not commit real resumes with private details. Use synthetic or anonymized examples.
