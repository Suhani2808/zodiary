# Zodiary

Everything an astrologer needs to start a practice: a profile, bookings, posts and an honest record.

**Try it:** https://suhani2808.github.io/zodiary/

**Status:** working prototype, no users yet. The sample clients are invented.

![Zodiary](docs/screen.png)

## The problem
A new astrologer has skill but no profile, no clients and no way to prove they can be trusted. The big apps rent them a place in a queue. Zodiary gives them their own front door.

## What it does
- Builds a public profile with services and prices. The whole profile fits inside its link, so there is no server
- Takes booking requests on WhatsApp, and catches clashing times
- Writes a month of posts, and blocks any that frighten people or promise results
- Sends back vague predictions, such as "good changes soon", until a client could answer yes or no
- Seals each prediction with the one before it, so later edits show
- Lists clients who are ready to be asked, with a message to copy
- Scores results against the ordinary odds, and shows whether the astrologer is as sure as they should be
- Refuses predictions about death, health and gambling
- Looks up Moon sign, birth star and current life period

## How it works
Entries form a SHA-256 hash chain. The score compares the Brier score of the astrologer's confidence with the Brier score of the ordinary odds. The Moon position uses a shortened Meeus series and is within 0.02° of his published example.

## The bot and its proof
Clients ask about the astrologer's services. The astrologer asks a short business guide. It finds the right passage (BM25 search, word families, spelling tolerance), answers in that passage's own words and names it. When nothing fits, it says "I don't know". Meaning search (MiniLM embeddings, 23 MB, runs in the visitor's browser) is an optional button.

I wrote the test questions after the bot was finished and did not tune on them.

| Test | Word search | With meaning search |
|---|---|---|
| Found the right answer | 8 of 17 | 10 of 17 |
| Said "I don't know" to trick questions | 7 of 7 | 7 of 7 |
| Answered from the wrong source | 1 | 2 |

Meaning search finds more, and it is also wrong more often. So it is off by default. [Run the test yourself](https://suhani2808.github.io/portfolio/bot/lab/).

## Business in India
- **Who pays:** independent astrologers starting out
- **Price I would test first:** ₹299 a month
- **Market:** Astrotalk, the largest app I found figures for, grew its India revenue 28% in FY26 to ₹1,202 crore ([StartupFeed](https://startupfeed.in/astrotalk-revenue-1823-crore-fy26-profit-222-crore/))

## Product thinking
| | |
|---|---|
| User | An astrologer starting a practice |
| Decision | No fear, no guarantees, no predictions about death, health or gambling, and no verdict before 20 results |
| Left out | Daily horoscopes. Many apps already sell them |
| Success | A booking from a stranger within 30 days |

## Limits
- The seal shows if an entry was edited. It can't stop someone replacing the whole record, which would need an outside timestamp
- The astrologer estimates the ordinary odds, so they could flatter themselves
- Client answers are entered by the astrologer
- This measures predictions. It does not claim that astrology works

## Run it
No install and no build step.
```bash
python3 -m http.server 8000     # open http://localhost:8000
node --test test/*.test.js      # tests
```

## Where it could go
- First proof: 10 astrologers get their first booking from a stranger
- Next: clients answer through their own link, outside timestamps, payments and a calendar

`research/` holds the earlier Python astronomy engine and cited readings, with its own tests.

Built by Suhani Malhotra.
