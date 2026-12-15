# Alli on Ice

A skating training companion built as a progressive web app with vanilla JavaScript, HTML, and CSS.

## Run locally

Open `index.html` in a browser to preview the app. Service workers and offline support require the site to be served over HTTPS or from `localhost`.

## Deploy with GitHub Pages

The workflow in `.github/workflows/deploy.yml` publishes the site whenever changes are pushed to `main`.

1. In the repository, open **Settings → Pages**.
2. Under **Build and deployment**, choose **GitHub Actions** as the source.
3. After the deployment workflow completes, open the Pages URL shown in the workflow run or repository settings.

The app shell is cached for offline use. Bump `CACHE_NAME` in `service-worker.js` when changing the cached files so installed copies receive the update.
