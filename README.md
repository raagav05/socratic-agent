# ⚖️ Socratic Agent Societies

> Two AI agents take opposing positions and debate. You watch, challenge, and judge. Understanding emerges from witnessed conflict.

Rooted in **Argumentation Theory** and **Vygotsky's Zone of Proximal Development**.

---

## 🚀 Step-by-Step: Build & Deploy to Vercel

### Prerequisites
- Node.js 18+ installed → https://nodejs.org
- Git installed → https://git-scm.com
- GitHub account → https://github.com
- Vercel account (free) → https://vercel.com
- Anthropic API key → https://console.anthropic.com

---

### STEP 1 — Set Up the Project Locally

```bash
# Clone or copy project into a folder
cd socratic-agents

# Install dependencies
npm install

# Test locally first
npm run dev
# → Open http://localhost:3000
```

---

### STEP 2 — Add Your Anthropic API Key

The app calls `api.anthropic.com` directly from the browser.
You need to expose it as an environment variable.

1. Create a file called `.env.local` in the project root:

```
NEXT_PUBLIC_ANTHROPIC_KEY=sk-ant-xxxxxxxxxxxxxxxx
```

2. Update `pages/index.js` — find every `fetch('https://api.anthropic.com/v1/messages', {` call and add the header:

```js
headers: {
  'Content-Type': 'application/json',
  'x-api-key': process.env.NEXT_PUBLIC_ANTHROPIC_KEY,
  'anthropic-version': '2023-06-01',
  'anthropic-dangerous-direct-browser-access': 'true',
},
```

> ⚠️ For a production research paper demo, use a Next.js API route (`pages/api/debate.js`) to keep the key server-side.

---

### STEP 3 — Push to GitHub

```bash
# Initialize git repo
git init
git add .
git commit -m "Initial commit: Socratic Agent Societies"

# Create repo on GitHub (github.com → New repository)
# Then link and push:
git remote add origin https://github.com/YOUR_USERNAME/socratic-agents.git
git branch -M main
git push -u origin main
```

---

### STEP 4 — Deploy to Vercel

#### Option A: Via Vercel Website (Recommended)
1. Go to **https://vercel.com/new**
2. Click **"Import Git Repository"**
3. Select your `socratic-agents` repo
4. Under **Environment Variables**, add:
   - `NEXT_PUBLIC_ANTHROPIC_KEY` = `sk-ant-your-key-here`
5. Click **Deploy** → Wait ~60 seconds
6. 🎉 Your site is live at `https://socratic-agents-xxx.vercel.app`

#### Option B: Via Vercel CLI
```bash
npm install -g vercel
vercel login
vercel --prod
# Follow prompts, add env vars when asked
```

---

### STEP 5 — Set Custom Domain (Optional)
1. In Vercel dashboard → Your project → **Settings → Domains**
2. Add your domain and follow DNS instructions

---

## 🏗 Project Structure

```
socratic-agents/
├── pages/
│   ├── _app.js          # Global styles wrapper
│   └── index.js         # Main app (all logic + UI)
├── styles/
│   └── globals.css      # Full design system
├── package.json
├── next.config.js
└── README.md
```

---

## 🔬 Academic Background

| Concept | Implementation |
|---|---|
| Argumentation Theory | Thesis/Antithesis agents with distinct epistemic roles |
| Vygotsky's ZPD | Student interventions scaffold understanding beyond passive observation |
| Socratic Method | No single agent holds truth; it emerges through dialectic |
| Dialogic Learning | Witnessed conflict as a pedagogical tool |

---

## 📦 Tech Stack

- **Next.js 14** — React framework
- **Anthropic Claude API** — Powers both debate agents
- **Vercel** — Hosting & deployment
- **CSS Custom Properties** — Full design system, no UI library

---

## 🎓 Research Extensions

- Add a **synthesis agent** that finds common ground
- Track **fallacy detection** in arguments
- Store debate transcripts to a database (Supabase/PlanetScale)
- Build a **scoring rubric** based on argumentation theory
- Add **multi-student** collaborative judgment mode
