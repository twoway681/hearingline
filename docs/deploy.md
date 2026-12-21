# Deploying hearingline

The site is a Next.js app on Vercel, deployed from `main` on
`github.com/twoway681/hearingline`. Pushing to `main` is the whole deploy: Vercel
builds it and publishes it, there is nothing to click.

## The GitHub integration is read-only

Do not try to push with the connected GitHub integration. It cannot write.
Pushing works over HTTPS with a fine-grained personal access token kept in the
vault as a login named `GitHub token (hearingline)`, username `twoway681`.

## Steps

1. Check the work builds before you push. This takes 60 to 100 seconds and the
   shell stops at 120, so run it on its own:

   ```
   cd /workspace/hearingline && npx next build
   ```

2. Get a temporary copy of the token into the sandbox. This returns a path and
   never the value:

   ```
   tools vault write-file --name "GitHub token (hearingline)" --key password --return-channel app_chat --json
   ```

   It prints something like
   `/home/sandbox/.vault/github-token-hearingline-2a7de0/password`. Never cat,
   echo, log or copy that value anywhere.

3. In the workspace box, write an askpass script that reads that file:

   ```
   cat > /tmp/askpass.sh <<'SH'
   #!/bin/sh
   case "$1" in
     *sername*) echo "twoway681" ;;
     *) cat /home/sandbox/.vault/github-token-hearingline-2a7de0/password ;;
   esac
   SH
   chmod 700 /tmp/askpass.sh
   ```

4. Push by URL. Do not add a remote: the sandbox blocks `git remote add`, and
   the existing remotes are managed.

   ```
   cd /workspace/hearingline && GIT_ASKPASS=/tmp/askpass.sh GIT_TERMINAL_PROMPT=0 \
     git push https://github.com/twoway681/hearingline.git main
   ```

5. Delete the token copy and the script as soon as the push returns:

   ```
   rm -f /home/sandbox/.vault/github-token-hearingline-2a7de0/password
   rmdir /home/sandbox/.vault/github-token-hearingline-2a7de0 /home/sandbox/.vault 2>/dev/null
   rm -f /tmp/askpass.sh
   ```

6. Confirm the deploy. Vercel reports itself as a commit status:

   ```
   curl -s https://api.github.com/repos/twoway681/hearingline/commits/<sha>/status \
     | jq -r '[.statuses[]? | "\(.context):\(.state)"] | join(" ")'
   ```

   Wait for `Vercel:success`. Pending for a minute or two is normal. Then read the
   live page you changed; do not trust the status alone.

## Logins and codes

There are none. No email code, no 2FA prompt, no Vercel login, no drag-and-drop
upload. Every deploy on 21 December 2026 went through the token above and asked
for nothing else.

The one thing that would need a person: if a push fails with 401 or 403, the
token has expired or been revoked. Someone has to issue a new one at GitHub,
Settings, Developer settings, Fine-grained personal access tokens, scoped to
`twoway681/hearingline` with Contents read and write, and save it in the vault
under the same name.

## Notes

- Canonical URLs come from `SITE_URL`; without it the app falls back to the
  Vercel production URL, then to localhost.
- `data/records.legacy.json` is the master dataset and `data/merge-log.json`
  records every merge. After adding merges, run `node scripts/build-redirects.mjs`
  so removed rows keep their URLs working.
