# Contributing

Thanks for helping keep this list useful. A good entry is a **real demo someone posted**, with a link back to the original.

## Add a demo (easiest)
Open an issue with the **Add a demo** form. Paste the link and say what the AI was given and what it did.

## Add a demo (pull request)
1. Add one row to `data/demos.csv`. Only `title`, `topic` and `post_url` are required. Copy an existing row for the format.
2. Run `python3 tools/build_lists.py` to rebuild `README.md` and `lists/`.
3. Open a pull request with the changed files.

## What gets in
- The demo must use **GPT-6.3 Astra, GPT-6.2 Astra, Claude Fable 5.2 or Claude Opus 5.5**, and the creator must say so.
- Link the creator's original post, not a repost or a summary site, when you can.
- Describe what happened, not how amazing it is. Plain words, no hype.
- If the result is disputed or unchecked, say so in `note`.
- No demos that expose private people, break the law, or help someone cause harm.

## Takedowns
Creators can ask for a demo to be changed or removed with the **Takedown or correction** form. It is handled quickly.
