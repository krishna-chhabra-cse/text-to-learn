# Red Mind API cost guide

[Project](../README.md) · [Downloadable calculator source](cost-calculator.html)

## Recommendation

Keep Gemini 3.1 Flash-Lite for the demo. It already handles the app's structured responses and there is no second provider integration to maintain. Benchmark Claude Haiku 5.5 and GPT-6 Luna first if paid usage grows. They tie for the lowest standard token cost in this comparison. No model quality ranking follows from prices alone.

## One sample study session

A synthetic JavaScript course on the configured Gemini 3.1 Flash-Lite produced these usage counts. Output is total tokens less prompt tokens, including reasoning. This is one observation, not a latency guarantee. The first four timings include local handler overhead and network time.

| Action | Input | Output | Observed seconds |
| --- | ---: | ---: | ---: |
| Nine-lesson course | 133 | 2,506 | 10.53 |
| One four-question quiz | 299 | 450 | 2.06 |
| One nine-question mock exam | 1,194 | 1,314 | 5.29 |
| One tutor response | 378 | 94 | 0.99 |
| One narration script | 301 | 1,446 | 55.46 including a failed audio request |
| **Total** | **2,305** | **5,810** | |

The script contained 391 characters. This standalone measurement used an emulated serverless environment. A separate live browser test using the project speech key produced playable audio. No charge is assumed for a failed audio request.

## Text model comparison

USD estimates for uncached, standard short prompts. The last three columns reuse the same token counts across providers for comparison. Actual tokenization, reasoning, retries, rate limits, model availability and quality vary. Google numbers use the global Vertex list price as a reference for the Gemini Developer API integration. Confirm rates in the project billing dashboard. Model names link to provider pricing.

| Model | Input / 1M | Output / 1M | Course only | 1,000 sessions | 10,000 sessions |
| --- | ---: | ---: | ---: | ---: | ---: |
| [Google Gemini 3.1 Flash-Lite](https://cloud.google.com/model-garden/pricing) | $0.25 | $1.50 | $0.00379 | $9.29 | $92.91 |
| [Google Gemini 3.5 Flash-Lite](https://cloud.google.com/model-garden/pricing) | $0.30 | $2.50 | $0.00630 | $15.22 | $152.16 |
| [Claude Haiku 5.5](https://platform.claude.com/docs/en/about-claude/pricing) | $0.10 | $0.50 | $0.00127 | $3.14 | $31.36 |
| [Claude Haiku 4.5](https://platform.claude.com/docs/en/about-claude/pricing) | $1.00 | $5.00 | $0.01266 | $31.36 | $313.55 |
| [Claude Sonnet 5.6](https://platform.claude.com/docs/en/about-claude/pricing) | $2.00 | $10.00 | $0.02533 | $62.71 | $627.10 |
| [Claude Opus 5.6](https://platform.claude.com/docs/en/about-claude/pricing) | $4.00 | $20.00 | $0.05065 | $125.42 | $1254.20 |
| [OpenAI GPT-6 Luna](https://developers.openai.com/api/docs/pricing/) | $0.10 | $0.50 | $0.00127 | $3.14 | $31.36 |
| [OpenAI GPT-6.1 Terra](https://developers.openai.com/api/docs/pricing/) | $1.00 | $5.00 | $0.01266 | $31.36 | $313.55 |
| [OpenAI GPT-6.2 Sol](https://developers.openai.com/api/docs/pricing/) | $2.00 | $10.00 | $0.02533 | $62.71 | $627.10 |
| [OpenAI GPT-6.3 Astra](https://developers.openai.com/api/docs/pricing/) | $8.00 | $40.00 | $0.10130 | $250.84 | $2508.40 |
| [DeepSeek Flash off-peak](https://api-docs.deepseek.com/quick_start/pricing) | $0.15 | $0.60 | $0.00152 | $3.83 | $38.32 |
| [DeepSeek Flash peak](https://api-docs.deepseek.com/quick_start/pricing) | $0.30 | $1.20 | $0.00305 | $7.66 | $76.64 |

“Astra” above means the OpenAI model. [Google Project Astra](https://deepmind.google/models/project-astra/) is a research project with capabilities in Gemini Live. It is not a separate per-token text API in this comparison.

## Where the budget goes

- Text cost = (input tokens × input rate + output tokens × output rate) / 1,000,000. Gemini text alone in this example costs about $0.00929 per session. Each extra 10,000 input tokens from a PDF costs about $0.0025 at the reference rate. PDF chat resends the extracted pages on every question.
- [ElevenLabs](https://elevenlabs.io/pricing/api) lists Multilingual v2 at $0.08 per 1,000 characters and Flash/Turbo at $0.04. One new 391-character clip adds about $0.03128 or $0.01564 respectively. Replaying the saved clip avoids another generation. With one new Multilingual v2 clip per session, 1,000 sessions would be $40.57 at list rates. With a 75% replay rate the same workload would be about $17.11. Browser speech skips the ElevenLabs call when used on its own.
- These are volume scenarios, not forecasts. Red Mind currently allows 60 new clips per day across the app (it was ten when this was estimated), or at most 1,800 in 30 days. For 1,000 text sessions spread evenly across that period and 300 new clips, the modelled total is **$18.68**. Account-level caps, credit balances and provider quotas can reduce actual usage.
- Prices exclude taxes, infrastructure, identity, storage, network traffic, video search, retries and subscriptions. Check [Vercel](https://vercel.com/pricing), [Atlas](https://www.mongodb.com/pricing), [Auth0](https://auth0.com/pricing) and [YouTube quota](https://developers.google.com/youtube/v3/determine_quota_cost) separately. No hosting plan or API provider changed with this comparison.

## Free options and accuracy checks

[Groq's free plan](https://console.groq.com/docs/rate-limits) lists GPT-OSS 20B and 120B under request and token limits. [OpenRouter's free router](https://openrouter.ai/openrouter/free/) selects from available free models. The selected model can change, so test structured output before using it. Self-hosting removes per-request vendor charges but requires compute and maintenance. Check the [Google AI Studio pricing page](https://ai.google.dev/gemini-api/docs/pricing) for project-specific free access and data handling before uploading student material.

Before switching, run the same anonymized prompts for at least 20 lessons across programming, factual subjects, PDF citations and bilingual tutoring. Compare factual and answer-key errors, unsupported citations, schema failures, median and 95th-percentile latency, retry rate and total cost per accepted output. Choose the cheapest model that meets the quality bar. The current server uses Gemini-specific schemas and would need an adapter for a different vendor.
