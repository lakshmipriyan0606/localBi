const { execSync } = require('node:child_process');

// Ensure V8 has sufficient heap space for Next.js internal TypeScript checker child process
process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS || ''} --max-old-space-size=8192`.trim();

console.log('[build] Generating Prisma Client...');
execSync('npx prisma generate', { stdio: 'inherit', env: process.env });

console.log('[build] Compiling Next.js production build...');
execSync('npx next build', { stdio: 'inherit', env: process.env });

console.log('[build] Production build completed successfully.');
