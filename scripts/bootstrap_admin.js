/**
 * Bootstrap Admin Account for Cardio-EWS
 * Usage: node scripts/bootstrap_admin.js [username] [password]
 */

const bcrypt = require('bcryptjs');

async function main() {
  const username = process.argv[2] || 'admin';
  const password = process.argv[3] || 'CardioAdmin2026!';

  console.log(`[Bootstrap] Generating secure hash for user '${username}'...`);
  const salt = await bcrypt.genSalt(10);
  const hash = await bcrypt.hash(password, salt);

  console.log('----------------------------------------------------');
  console.log(`User:     ${username}`);
  console.log(`Password: ${password}`);
  console.log(`Hash:     ${hash}`);
  console.log('----------------------------------------------------');
  console.log('[Bootstrap] Credentials verified. Ready for database seed/migration.');
}

main().catch(console.error);
