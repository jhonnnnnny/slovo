# Slovo

Wordle bez reklám. Slovenčina, východniarčina a angličtina, slová od 4 do 8 písmen
alebo náhodne, módy história, geografia, príroda, jedlo, šport a veda.

Celá hra je jeden statický súbor. Zdroj je `app.html`, `python3 build.py` z neho vyrobí
`index.html` pre hosting (dolepí doctype, charset a viewport, ktoré si Claude artifact
dopĺňa sám). Upravuje sa `app.html`, `index.html` je výstup.

Vedľa stránky ležia slovníky na overovanie tipov, ktoré si stránka dotiahne na pozadí:

- `sk.txt` — 195 850 slovenských tvarov (hunspell sk_SK z LibreOffice + frekvenčný zoznam OpenSubtitles)
- `en.txt` — 146 613 anglických slov (Webster's 2nd + dwyl/english-words)

Hádané slová sú priamo v `index.html` v objekte `PACKS`: bez diakritiky, len a-z, dĺžka 4 až 8.
