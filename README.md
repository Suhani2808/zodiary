# Zodiary

A prediction record that astrologers can stand behind.

**Try it:** https://suhani2808.github.io/zodiary/

**Status:** working prototype, no users yet. The sample clients are invented.

![Zodiary](docs/screen.png)

## The problem
Clients remember the hits and forget the misses, so an honest astrologer has no way to stand out. Astrology apps sell readings. None that I found keeps a fair record of what was said and what happened.

## What it does
- Sends back vague predictions, such as "good changes soon", until a client could answer yes or no
- Seals each prediction with the one before it, so later edits show
- Lists clients who are ready to be asked, with a message to copy
- Scores results against the ordinary odds, and shows whether the astrologer is as sure as they should be
- Refuses predictions about death, health and gambling
- Looks up Moon sign, birth star and current life period

## How it works
Entries form a SHA-256 hash chain. The score compares the Brier score of the astrologer's confidence with the Brier score of the ordinary odds. The Moon position uses a shortened Meeus series and is within 0.02° of his published example.

## Product thinking
| | |
|---|---|
| User | An astrologer who wants to be trusted |
| Decision | No predictions about death, health or gambling, and no verdict before 20 results |
| Left out | Daily horoscopes. Many apps already sell them |
| Success | Predictions that get a client's answer |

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
- First proof: 10 astrologers log 20 predictions each
- Next: clients answer through their own link, outside timestamps, a public profile page

`research/` holds the earlier Python astronomy engine and cited readings, with its own tests.

Built by Suhani Malhotra.
