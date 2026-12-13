# AWS EC2 Self-Hosted Judge0 Setup (650–1,000 Students)

## Step 1: Launch 2 or 3 AWS EC2 Servers
1. Open **AWS Console → EC2 → Launch Instances**.
2. **Region:** `ap-south-1` (Mumbai) for lowest latency.
3. **Number of instances:** `2` (minimum safe) or `3` (comfortable/fast).
4. **OS Image (AMI):** **Ubuntu Server 22.04 LTS (64-bit x86)** — *do NOT choose ARM/Graviton*.
5. **Instance Type:** `c6i.2xlarge` (8 vCPU, 16 GB RAM). *(If restricted on Free Plan, use `t3.2xlarge`.)*
6. **Storage:** `30 GB gp3` SSD.
7. **Security Group (Firewall):**
   - Port `22` (SSH): Your IP
   - Port `2358` (Custom TCP): **ONLY your Proxmox server's public IP** (so nobody else can use your AWS credits).

## Step 2: Run the 1-Command Installer on Each EC2 Server
SSH into each EC2 instance and run:
```bash
# Copy setup-aws-judge0.sh to the server (or paste it), then run:
chmod +x setup-aws-judge0.sh
JUDGE0_TOKEN="my-exam-secret-2026" ./setup-aws-judge0.sh
```
> **Note:** On the first run, the script enables `cgroups v1` and asks you to run `sudo reboot`. After rebooting (30 sec), SSH back in and run the same command once more — Judge0 will start automatically.

## Step 3: Connect Your Proctor Backend (on Proxmox)
Add these lines to your backend environment (`.env` or systemd/Docker env) and restart Spring Boot:

```env
# Comma-separated list of your AWS Judge0 servers (round-robin load balanced)
SELF_HOSTED_JUDGE0_URLS=http://<EC2_IP_1>:2358,http://<EC2_IP_2>:2358,http://<EC2_IP_3>:2358
SELF_HOSTED_JUDGE0_TOKEN=my-exam-secret-2026

# false = LAST option (Local -> 5 Free Online Compilers -> AWS Judge0)
# true  = FIRST option (AWS Judge0 first -> Local -> 5 Free Online Compilers) [RECOMMENDED during 650-student exam!]
PREFER_SELF_HOSTED_JUDGE0=false

# Max simultaneous executions before queuing gracefully
MAX_CONCURRENT_EXECUTIONS=40
```

## Step 4: Clean Up Friday Evening
After Friday's exam ends, **Terminate** all EC2 instances in AWS Console so you stop spending credits.
