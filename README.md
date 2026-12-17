# SkillSwap

**Splitwise for skills.** Teach what you know, learn what you need. Every swap is tracked.

Students and developers in Pakistan know some technologies and want to learn others, but mentors and bootcamps cost money. SkillSwap matches two people who can teach each other, writes a session plan for both sides, and keeps a ledger so nobody only takes.

## How it works

1. **Match**: add what you can teach and what you want to learn (or import from GitHub). SkillSwap ranks people who fit both ways and tells you why.
2. **Sign**: send a request. When it's accepted, both of you get a session-by-session plan and sign the swap contract.
3. **Learn**: the teacher logs each session and the learner confirms it. The Skill Ledger shows who owes whom; finishing a swap earns a certificate and raises your Trust Score.

## Try it

Press **Try Demo** on the login page. You get a fresh account with an active swap, an incoming request and a finished swap.

## Tech

React + TypeScript, Redux Toolkit · Node.js + Express · PostgreSQL + TypeORM · Groq for swap plans.

## Run locally

```bash
cd server && cp .env.example .env && npm install && npm run seed && npm run dev
```

Built by team 404Dev for Banao Express, December 2026.
