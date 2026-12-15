set -eu
mkdir -p _site/icons
cp index.html styles.css app.js storage.js media.js assets.js service-worker.js manifest.webmanifest icon.svg skate.svg training.json _site/
cp icons/{180,192,512,mask}.png _site/icons/
