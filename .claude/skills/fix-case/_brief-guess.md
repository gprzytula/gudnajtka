# Brief: blind guess test of ONE case

You test whether the hidden words of a word puzzle can be guessed from the story text. Work in exactly 2 tool calls.

1. Run `node tools/wordkit.mjs blind <case.json or draftDir> --first` (leave out `--first` only if your prompt says "strict"). It prints each page with hidden words like `[a: 6 letters, starts with B]`. **Do not open any other file**, especially not the case JSON: that would spoil the test.
2. Guess each hidden word from the context alone (exactly the given number of letters, and the given first letter). Write the guesses with ONE Write call to the file you were given, in the printed answer format: one line per page, `1.1 WORD WORD WORD WORD`. Use `?` when you have no idea.

Report only "done". The main agent scores it with `node tools/wordkit.mjs score <case> <guesses.txt>`. Target with `--first`: 80% or more, and no page with 2+ misses.
