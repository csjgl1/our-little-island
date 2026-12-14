#!/bin/bash
set -eu
umask 077
mkdir -p data
if ! grep -qs "^# rotated-v2$" data/两人登录.txt; then
  node --input-type=module <<'JS'
import {randomBytes} from 'node:crypto'
import {writeFileSync,renameSync} from 'node:fs'
const code=()=>randomBytes(18).toString('hex')
const tmp='data/.keys-'+code()
writeFileSync(tmp,'# rotated-v2\nISLAND_KEY_A='+code()+'\nISLAND_KEY_B='+code()+'\n',{flag:'wx',mode:0o600})
renameSync(tmp,'data/两人登录.txt')
JS
fi
# The forwarded port stays private until the owner chooses to share it.
NODE_ENV=production PORT=3000 DATA_DIR=data nohup node --env-file=data/两人登录.txt server/main.ts >data/服务日志.txt 2>&1 </dev/null &
pid=$!
for attempt in {1..30}; do
  kill -0 "$pid" || { echo '请查看 data/服务日志.txt'; exit 1; }
  if curl -fs http://127.0.0.1:3000/health >/dev/null; then
    if [[ -n "${CODESPACE_NAME:-}" ]]; then
      printf 'https://%s-3000.%s\n' "$CODESPACE_NAME" "${GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN:-app.github.dev}" >data/试玩网址.txt
    fi
    exit 0
  fi
  sleep 1
done
echo '服务启动超时，请查看 data/服务日志.txt'
exit 1
