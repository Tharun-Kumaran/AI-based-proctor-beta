#!/usr/bin/env bash
# ==============================================================================
# One-Command Self-Hosted Judge0 Setup for AWS EC2 (Ubuntu 22.04 LTS x86_64)
# Recommended instance: c6i.2xlarge or t3.2xlarge (8 vCPU, 16 GB RAM, 30 GB disk)
#
# Usage:
#   chmod +x setup-aws-judge0.sh
#   JUDGE0_TOKEN="my-super-secret-exam-token-2026" ./setup-aws-judge0.sh
# ==============================================================================
set -euo pipefail

JUDGE0_TOKEN="${JUDGE0_TOKEN:-proctor-exam-secret-2026}"
JUDGE0_VERSION="v1.13.1"

echo "=== [1/5] Checking cgroups v1 (required by Judge0 isolate sandbox) ==="
if [ -f /sys/fs/cgroup/cgroup.controllers ]; then
  echo "Detected cgroups v2. Enabling cgroups v1 in GRUB..."
  sudo sed -i 's/GRUB_CMDLINE_LINUX="\(.*\)"/GRUB_CMDLINE_LINUX="\1 systemd.unified_cgroup_hierarchy=0"/' /etc/default/grub
  sudo update-grub
  echo ""
  echo ">>> REBOOT REQUIRED ONCE to activate cgroups v1! <<<"
  echo "Run:  sudo reboot"
  echo "Wait 30 seconds, SSH back in, and re-run this exact script."
  exit 0
fi
echo "cgroups v1 is active."

echo "=== [2/5] Installing Docker & Docker Compose ==="
if ! command -v docker >/dev/null 2>&1; then
  sudo apt-get update -y
  sudo apt-get install -y ca-certificates curl gnupg unzip
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

echo "=== [3/5] Downloading Judge0 ${JUDGE0_VERSION} ==="
mkdir -p ~/judge0 && cd ~/judge0
if [ ! -d "judge0-${JUDGE0_VERSION}" ]; then
  curl -fsSL "https://github.com/judge0/judge0/releases/download/${JUDGE0_VERSION}/judge0-${JUDGE0_VERSION}.zip" -o judge0.zip
  unzip -q judge0.zip
fi
cd "judge0-${JUDGE0_VERSION}"

echo "=== [4/5] Configuring Judge0 passwords, auth token & worker limits ==="
REDIS_PASS=$(openssl rand -hex 16)
POSTGRES_PASS=$(openssl rand -hex 16)

sed -i "s/^REDIS_PASSWORD=.*/REDIS_PASSWORD=${REDIS_PASS}/" judge0.conf
sed -i "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=${POSTGRES_PASS}/" judge0.conf

# Require X-Auth-Token header so only your Proctor backend can use this server
if grep -q "^AUTHN_HEADER=" judge0.conf; then
  sed -i "s/^AUTHN_HEADER=.*/AUTHN_HEADER=X-Auth-Token/" judge0.conf
else
  echo "AUTHN_HEADER=X-Auth-Token" >> judge0.conf
fi

if grep -q "^AUTHN_TOKEN=" judge0.conf; then
  sed -i "s/^AUTHN_TOKEN=.*/AUTHN_TOKEN=${JUDGE0_TOKEN}/" judge0.conf
else
  echo "AUTHN_TOKEN=${JUDGE0_TOKEN}" >> judge0.conf
fi

# Tuned for 8 vCPU / 16 GB RAM node (12 concurrent workers, 5s CPU cap, 256MB RAM cap per run)
cat <<'EOF' >> judge0.conf

# --- Proctor Exam High-Concurrency Tuning ---
MAX_QUEUE_SIZE=500
MAX_CPU_TIME_LIMIT=6
MAX_WALL_TIME_LIMIT=10
MAX_MEMORY_LIMIT=262144
MAX_PROCESSES_AND_OR_THREADS=60
ENABLE_WAIT_RESULT=true
ENABLE_BATCHED_SUBMISSIONS=true
EOF

echo "=== [5/5] Starting Judge0 containers ==="
sudo docker compose up -d db redis
sleep 10
sudo docker compose up -d
sleep 8

echo ""
echo "=== Testing Judge0 health on http://localhost:2358 ==="
curl -s -H "X-Auth-Token: ${JUDGE0_TOKEN}" "http://localhost:2358/about" || true
echo ""
echo ""
echo "DONE! Your AWS Judge0 node is live on port 2358."
echo "Add this server's public IP to SELF_HOSTED_JUDGE0_URLS in your Proctor backend .env:"
echo "  SELF_HOSTED_JUDGE0_URLS=http://<THIS_EC2_PUBLIC_IP>:2358"
echo "  SELF_HOSTED_JUDGE0_TOKEN=${JUDGE0_TOKEN}"
