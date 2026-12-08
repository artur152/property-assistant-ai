# Part A: Requirements Discovery: AI Listing Assistant

## 1. Clarifying questions (★ = most changes the design)

**Leasing**

1. ★ Which costs agents more time: writing descriptions or answering repeat prospect questions? (Decides the pilot
   feature: a drafting tool reviewed by agents, or a Q&A tool facing prospects that needs live listing data and stronger
   safeguards.)
2. Which country and how many agents for the pilot, and how many work in the field vs at a desk? How long does a
   description take today?

**Marketing**

3. Is there a written brand style guide or a set of approved example listings?
4. Must Marketing approve descriptions before publishing, or does the agent own the final text?

**Compliance**

5. ★ What may we send to an external AI vendor: exact address, any personal data? Must data stay in-country or in the
   EU? (Decides the input schema, the vendor and the hosting region.)
6. Which content rules apply (anti-discrimination wording, factual claims), and do you need an audit trail?

**IT**

7. Do we have a cloud contract (AWS/GCP/Azure) we could use to host the model?
8. Do agents publish into a listing system with an API, or is copy-paste acceptable for the pilot?

## 2. Assumptions

- Pilot = listing description drafts only. Prospect Q&A comes later.
- One country, one language, ~10–20 agents (not yet confirmed).
- Only unit facts and the neighbourhood go to the vendor; no exact address, no personal data. Enforced on the server.
- The agent reviews and publishes; no Marketing approval step. Automated checks flag claims not supported by the input,
  and discriminatory wording. No audit log.
- Brand voice = a short written style guide, kept as a version-controlled config.
- Vendor and hosting not decided. The provider sits behind an interface. The prototype calls the Anthropic API directly;
  Bedrock or Vertex in-region is the likely pilot option.
- No listing-system integration: the agent copies the approved text.

## 3. Users and jobs-to-be-done

- **Field agent (phone):** a publishable description in minutes between viewings, with little typing.
- **Office agent (desktop):** many consistent listings quickly, with minimal editing.
- **Marketing (indirect):** every listing sounds like the brand.
- **Compliance (indirect):** no personal data reaches vendors; no risky claims or wording get published.

## 4. Success metrics

- **Primary, time per description:** median minutes from start to approved text, vs a baseline measured in week 1.
  Target: −50% (proposed, confirm with Leasing).
- **Primary, adoption:** % of new pilot listings whose description started as an AI draft. Target: ≥70% (proposed,
  confirm with Leasing).
- **Guardrail, safety:** 0 personal data sent to the vendor; 0 published descriptions with an unresolved flag. Flag rate
  is tracked as a quality signal, not a target.

## 5. Scope decision

**In:** responsive web app built for phone first. Agent enters structured unit facts → draft in the brand voice →
automated flags → agent edits and copies.
**Out (why):**

- Prospect Q&A: higher risk, needs live listing data; phase 2.
- Multiple countries and languages: different legal and brand-voice rules.
- Listing-system integration, Marketing approval workflow, audit log: not needed to prove the value.

**6-week plan**

- Wk 1: confirm answers with stakeholders, get Compliance sign-off on the data rules, choose vendor and hosting, measure
  the baseline time.
- Wk 2–3: build to pilot quality (form, provider, checks); write the style guide with Marketing.
- Wk 4: internal test with Compliance and Marketing; tune the prompt and checks; train the agents.
- Wk 5–6: live pilot; track the metrics weekly; decide whether to continue at the end of wk 6.

## 6. Top 3 risks

1. **Compliance sign-off delays launch:** involve them in week 1 with a design that minimises data, and have vendor
   options already assessed.
2. **AI invents facts or uses discriminatory wording:** server checks flag both; the agent must review before
   publishing.
3. **Low adoption (heavy edits, slow on a phone):** short form built for phones, prompt tuned with Marketing in week 4,
   track how much agents edit the drafts.

---

Things I decided myself, so check them:

- The two ★ questions: I starred Q1 (descriptions vs Q&A) and Q5 (what data may go to the vendor), because each one
  changes the architecture, not just the content.
- New question: Q8 on listing-system integration wasn't in our interview. You didn't answer it, so the assumption that
  agents copy and paste the text is mine.
- Targets: −50% time and ≥70% adoption are my placeholder numbers.

