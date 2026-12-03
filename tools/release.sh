#!/usr/bin/env bash
# Deploy the jee site to Cloudflare Worker "jee".
#
# Run this after `wrangler login --device` has been approved. It rebuilds from
# source, then deploys through wrangler-auth so the OAuth token is exported for
# the non-TTY wrangler child.
set -euo pipefail

cd "$(dirname "$0")/.."

echo "== typecheck =="
npx tsc --noEmit

echo "== test =="
npm test

echo "== build =="
npm run build

echo "== deploy =="
if [ -x "$HOME/bin/wrangler-auth" ]; then
  "$HOME/bin/wrangler-auth" deploy
else
  wrangler deploy
fi

echo
echo "== verify =="
sleep 4
curl -s -o /dev/null -w 'https://jee.nullstacks.workers.dev  ->  %{http_code}  (%{size_download} bytes)\n' \
  https://jee.nullstacks.workers.dev/
curl -s https://jee.nullstacks.workers.dev/ | grep -o 'Published weightage' | head -1 \
  && echo "published weightage present in the served HTML" \
  || echo "WARNING: the deployed HTML does not mention the new panel"
