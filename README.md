# SkillGauge : Instrumenting Interview & Role Readiness with AI 

Built for the **AWS Weekend Productivity Challenge** (`#productivity`).   
 SkillGauge is a rigorous, self-enforcing career readiness web app. It replaces passive study checklists with active, real-time AI verification.

👉 **Live Demo:** [https://main.d1fbzhxd9wd1of.amplifyapp.com](https://main.d1fbzhxd9wd1of.amplifyapp.com)

---

## 💡 Purpose & How It Works

Most job seekers track study progress with simple checkboxes that require zero proof of understanding. Skill Gauge acts as an **Instrument Panel** where self-checking is disabled:

1. **Predefined & Custom AI Roadmaps:** Pick from hardcoded roles (*Google L5*, *Stripe L3*) or enter any custom company and role (*e.g. Netflix — Senior Platform Engineer*) to generate a tailored 5–7 item AI study roadmap.
2. **No Cheating Allowed:** To advance a skill from open  to verified , you must click **"Open Quiz"**.
3. **Active Bedrock Evaluation:** Amazon Bedrock generates a specific, scenario-based interview question. You must articulate your engineering reasoning. The model grades your response and only marks the skill `Verified` if you demonstrate genuine mastery.
4. **100% Client-Side Privacy:** All progress tracking, custom targets, and deadlines live directly in `localStorage`. Zero backend databases or user tracking.

---

## 🛠️ Tech Stack & Architecture

* **Frontend:** [Next.js](https://nextjs.org) (App Router, Static Export), TypeScript, Tailwind CSS .
* **Hosting / CDN:** AWS Amplify (Manual zip static deployment to Amazon S3 / CloudFront edge).
* **API Gateway:** Amazon API Gateway HTTP API v2 (`payload-format-version 2.0`).
* **Compute:** AWS Lambda (`Node.js 20.x`, `x86_64`) stateless router microservice.
* **AI Engine:** Amazon Bedrock (`amazon.nova-lite-v1:0`) invoked using the modern **AWS SDK v3 Converse API**.
* **Security:** AWS IAM least-privilege execution role (`bedrock:InvokeModel`).

---

## 🚀 Quick Start (Local Development)

```bash
# 1. Install dependencies
npm install

# 2. Start local dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

To generate a static production bundle:
```bash
npm run build
```

---

## 📄 License & Compliance

* **MIT-0 License:** All source code and configurations in this repository are licensed under the MIT-0 License (MIT No Attribution). See Section 3 of the AWS Builder Terms.
* **Disclaimer:** Created in an independent personal capacity for the AWS Weekend Productivity Challenge. Not affiliated with or endorsed by Amazon Web Services (AWS).
=======

