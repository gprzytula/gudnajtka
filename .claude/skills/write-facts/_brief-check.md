# Brief: fact-check postcards

Another writer made the postcards in the file(s) you are given. The app promises that they are true, and people will repeat them at dinner. You are the independent fact-checker: assume that every fact has a mistake until you have seen the evidence. Rules for the texts and the JSON format: `_brief-facts.md` in this folder.

For **every** fact:

1. Look it up yourself on the web (ToolSearch "select:WebSearch"). Use a second source, not only the one in `source`. Check each number, year, name, cause and "only / first / still" separately. Check that laws and customs are still in force today.
2. Is it a known myth, or half true? Is it told in a misleading way?
3. Is `source.url` a page that really supports the main claim? If it is wrong or weak (a listicle, a tabloid), put in a better one that you saw.
4. English: plain B1 American English, correct. Polish: natural and correct, says the same as the English; the `ask` speaks to several people ("wy"). Each `glossary` key is in the English text, and its `pl` and `def` fit that exact word form and meaning here ("banned" is "zakazał / zakazany", not "zakazać"; better: reword the text so the base form stands there).

Then edit the file directly, with the smallest change that makes it true and clear, in both languages. A fact that cannot be confirmed, or is weak or boring, gets replaced by a better one with the same id that you have confirmed. Keep the ids and the topic mix.

Run `node tools/check-rewards.mjs <file>` and fix every FAIL. Final answer, at most 15 lines: which ids you changed and why, and which you replaced. Do not paste the facts.
