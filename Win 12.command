#!/bin/bash
# Двойной щелчок — запускает Win 12 с настоящим браузером
cd "$(dirname "$0")"
[ -d node_modules/electron ] || npm install
npx electron . >/dev/null 2>&1 &
