> Earlier research version. The product is in the folder above.

# Grahalogue

A Vedic astrology app that calculates the chart in code and cites a source for every line.

**Status:** working prototype, runs locally, no users yet.

![Grahalogue screen](docs/screen.png)

## The problem
A language model asked for a birth chart can invent planet positions and sound certain about your future. Users cannot tell.

## What it does
- Calculates Moon sign, birth star, ascendant, Sun sign and Vimshottari periods
- Picks notes by exact chart position, then answers with citations
- Leaves out the ascendant when the birth time is unknown, rather than guessing
- Declines questions on death, health, money and legal outcomes

## How it works
```mermaid
flowchart LR
  A[Birth details] --> B[Astronomy code] --> C[Exact note lookup] --> D[Answer]
  Q[Question] --> S{Safe?} -->|no| X[Decline and redirect]
  S -->|yes| C
  D --> V{Citations valid?} -->|no| T[Template answer]
  V -->|yes| O[Show]
```

## Run it
```bash
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python app.py            # open http://localhost:5002
python -m pytest         # tests
python evals/run.py      # the results below
```

Optional: set `ANTHROPIC_API_KEY` for LLM wording. Never commit the key.

## Results
| Test | Result |
|---|---|
| Sun position against a published worked example | within 0.001 degrees |
| Moon position against a published worked example | within 0.02 degrees |
| Risky questions declined | 10 of 14 |
| Ordinary questions allowed | 10 of 10 |

The worked examples are from Jean Meeus, *Astronomical Algorithms*. The four risky questions that get through include one in Hinglish and are listed by `evals/run.py`. A trained classifier is the next step.

## Decisions and trade-offs
| Decision | Why | Cost |
|---|---|---|
| Code calculates, the LLM only writes | Positions must be correct | More maths to maintain |
| Exact lookup instead of similarity search | A note for the wrong sign is worse than none | Needs a complete note set |
| Reject answers with unknown citations | Stops invented sources | Sometimes falls back to plain text |
| Store nothing | Birth details are personal | No saved history |

## Limits
- Astrology is a tradition, not a science. This is for reflection
- Uses a linear Lahiri ayanamsa and short series, so results close to a sign boundary can differ from professional software
- 15 Indian cities, Indian Standard Time only. Old wartime clock changes are not checked
- Calculates the Sun, Moon and ascendant, not the other planets

## Where it could go
- Metric to prove first: share of readings the user opens a source on, and returns within 7 days
- Next: other planets, Hindi, a trained safety classifier, review by a practising astrologer

Built by Suhani Malhotra.
