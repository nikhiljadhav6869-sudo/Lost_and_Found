import fs from 'node:fs';
import path from 'node:path';

// Vite copies the whole public directory, even files ignored by Git. Fail
// before copying and again after bundling. Never include matched data in logs.
const sensitiveFile = /(?:^\.(?:env|dev\.vars|git|npmrc)(?:\.|$)|^(?:credentials|secrets)\.json$|\.(?:env|pem|key|pfx|p12|keystore|jks|sqlite\d*(?:-\w+)?|db|log|har|clixml|dpapi|lfbackup)$)/i;
const credential = /(?:-----BEGIN [A-Z ]*PRIVATE KEY-----|\bxkeysib-[\w-]{20,}|\bsb_secret_[\w-]{16,}|\beyJ[\w-]{12,}\.[\w-]{12,}\.[\w-]{12,}|\b(?:ghp_|github_pat_)[\w]{25,}|\b(?:BETTER_AUTH_SECRET|TURSO_AUTH_TOKEN|SUPABASE_SECRET_KEY|SUPABASE_SERVICE_ROLE_KEY|BREVO_API_KEY|BACKUP_PASSWORD|VAPID_PRIVATE_KEY|CRON_JOB_API_KEY|RENDER_API_KEY)\b)/;
const privateValues = ['BETTER_AUTH_SECRET','BREVO_API_KEY','EMAIL_FROM','TURSO_AUTH_TOKEN','SUPABASE_SECRET_KEY','SUPABASE_SERVICE_ROLE_KEY','BACKUP_PASSWORD','VAPID_PRIVATE_KEY','CRON_JOB_API_KEY','RENDER_API_KEY'];

export function checkPublicFiles(directory, environment = process.env) {
  const secrets = privateValues.map(key => environment[key]?.trim()).filter(value => value?.length >= 8);
  function check(dir) {
    for (const entry of fs.readdirSync(dir, {withFileTypes:true})) {
      const file = path.join(dir, entry.name);
      if (entry.isSymbolicLink() || sensitiveFile.test(entry.name))
        throw Error('Private file or link in web content. Review the public directory.');
      if (entry.isDirectory()) { check(file); continue; }
      const bytes = fs.readFileSync(file);
      if (secrets.some(value => bytes.includes(value)) || credential.test(bytes.toString('latin1')))
        throw Error('Possible server credential in web content. Deployment stopped.');
    }
  }
  check(directory);
}
