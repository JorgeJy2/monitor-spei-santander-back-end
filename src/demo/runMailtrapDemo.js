/**
 * Ejecutar: npm run mailtrap:demo
 * Requiere KEY_EMAIL en .env (token Mailtrap).
 */

const { MailtrapDemo } = require('../services/MailtrapDemo');

async function main() {
  const demo = new MailtrapDemo();
  const result = await demo.sendSampleEmail();
  console.log('Respuesta Mailtrap:', result);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
