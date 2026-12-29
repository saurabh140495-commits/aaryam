# Welcome to your Lovable project

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Open your project in the [Lovable editor](https://lovable.dev) and keep building.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: connect the project to GitHub and every change made in Lovable is committed straight to your repository.
- **Full ownership**: this code is yours. Push to your repository and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Deploy to Cloudflare

This project builds as a Cloudflare Worker with static assets. Authenticate Wrangler, then run:

```sh
npm run deploy
```

This runs the production build and deploys the generated Worker with Wrangler. Do not use a Docker/Nginx static-site build for this project; the app requires its Worker runtime.

For Google Cloud Build, create a Secret Manager secret named `CLOUDFLARE_API_TOKEN` and grant the build service account access to it. Configure the build trigger to use the repository's `cloudbuild.yaml` instead of Dockerfile build mode. The token must have permission to deploy the Worker and update its configured routes.

## Built with

- TanStack Start
- TypeScript
- React
- Tailwind CSS
