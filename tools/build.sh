#!/bin/sh
set -eu
mkdir -p _site/data
cp index.html style.css app.mjs audio.mjs model.mjs _site/
cp data/*.wav data/subjects.json data/iems.json data/CIPIC.txt data/GPL.txt _site/data/
touch _site/.nojekyll
