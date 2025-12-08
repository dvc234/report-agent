import { app } from './agent';

const port = Number(process.env.PORT ?? 3000);

console.log(`Starting report-agent on port ${port}...`);
console.log(`Agent will be available at http://localhost:${port}`);
console.log(`\nAvailable endpoints:`);
console.log(`  - GET  /.well-known/agent-card.json (Agent manifest)`);
console.log(`  - GET  /entrypoints (List all entrypoints)`);
console.log(`  - POST /entrypoints/account-balance/invoke`);
console.log(`  - POST /entrypoints/transaction-count/invoke`);
console.log(`  - POST /entrypoints/block-info/invoke`);

export default {
  port,
  fetch: app.fetch,
};
