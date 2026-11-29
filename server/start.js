// Cross-platform production entry point (works on Windows without cross-env).
process.env.NODE_ENV = 'production';
await import('./index.js');
