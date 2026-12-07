# Optional Public Root Files

Place an IndexNow verification key file (`<your-key>.txt`) in this directory if you want it published at the root of `dist/` (`/<your-key>.txt`).

Dotfiles and Markdown files in this folder are ignored by `build-dist.mjs`. If no key file is present, the build proceeds normally without error.
