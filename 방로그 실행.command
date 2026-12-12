#!/bin/zsh
set -e
cd "${0:A:h}"
export PATH="/opt/homebrew/opt/node@24/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
if curl --silent --max-time 2 --fail http://127.0.0.1:5276/api/status | grep -Fq 'gpt-6.3-astra'; then
  open 'http://127.0.0.1:5276/'
  exit 0
fi
if ! command -v npm >/dev/null; then
  echo 'Node.js 24와 npm이 필요합니다.'
  exit 1
fi
if [[ ! -x node_modules/.bin/vite ]]; then npm ci; fi
npm run dev -- --open
