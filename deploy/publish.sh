#!/bin/sh
# Build the game and copy it to the web server:
#   sh deploy/publish.sh user@server
# With "-" instead of a server it only prepares the files and prints the folder.
set -eu
target=${1:?Usage: sh deploy/publish.sh user@server}
cd "$(dirname "$0")/.."
# A folder of its own: the local server on port 4173 serves dist while you play.
work=$(mktemp -d)
site=$work/site
npx tsc --noEmit
npx vite build --base ./ --outDir "$site" --emptyOutDir --logLevel error
cp THIRD-PARTY.txt "$site/"
find "$site" -name .DS_Store -delete
node deploy/compress.mjs "$site"
chmod -R u=rwX,go=rX "$site"
if [ "$target" = - ]; then
  echo "$site"
  exit
fi
# New files first and the old ones last, so nobody gets half a release.
rsync -rlt --delete-after "$site/" "$target:/var/www/monsoon/"
rm -r "$work"
echo "Published $(git rev-parse --short HEAD)"
