#!/usr/bin/env bash
# Makes this PC's own certificate. The headset only allows VR over https.
cd "$(dirname "$0")/.." && mkdir -p cert
[ -f cert/key.pem ] && { echo "cert/ already has a key, leaving it alone."; exit 0; }
MSYS_NO_PATHCONV=1 openssl req -x509 -newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes -days 3650 -subj "/CN=Wormwake local" -keyout cert/key.pem -out cert/cert.pem 2>/dev/null && echo "Made cert/cert.pem and cert/key.pem. Keep key.pem to yourself."
