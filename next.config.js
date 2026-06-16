/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export', // Outputs static HTML/CSS/JS
  // Emit each route as a directory with its own index.html
  // (out/history/index.html instead of out/history.html) so static hosts
  // resolve deep links / refreshes to the correct page instead of falling
  // back to the root index.html (which rendered the Dashboard regardless of URL).
  trailingSlash: true,
};

module.exports = nextConfig;