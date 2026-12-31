# Looking at the 3D scenes by eye

Run from the repository. `OUT` is any temporary folder outside git.

    export OUT=/tmp/review NODE_PATH=$(npm root -g)
    npx tsx scripts/review/preview.mts $OUT/player                     # one player with the questions (the years are in the script)
    US=0.05,0.55,0.97 PO=3560 node scripts/review/shoot.cjs 0 4 2012-q1 2013-q5   # share 0 of 4: run the shares side by side, each on its own port
    python3 scripts/review/sheet.py SHEET.png 02 2012-q1 2013-q5       # moments 0 and 2 of every part on one picture

`VW=375` phone width, `TH=dark` dark page, `DIR=name` another picture folder (`sheet.py` reads `img3`, the default).
