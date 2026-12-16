# M-Pesa STK Push Callback URL — Solution

## Current Status
✅ **Backend**: Running on server (port 4000), Docker containers healthy
✅ **Frontend**: Built and running on port 1994
✅ **All shop upgrades integrated**: backup, credit limits, wholesale, break bulk, expiry dates, expenses
✅ **All 116 tests pass** (110 backend + 6 shop tests)
✅ **Migration applied**: `20261216000000_shop_upgrades` — additive columns only
⚠️ **M-Pesa callback URL**: Needs public HTTPS endpoint (not yet configured)

## Problem
Safaricom's Daraja API requires a **public HTTPS URL** for the STK push callback result. Your server at `192.168.1.30` is not reachable from the internet.

## Solution Options

### Option 1: Cloudflare Tunnel (Recommended — free, survives reboots with named tunnel)

#### One-time setup on your server (192.168.1.30):

```bash
# 1. Login (opens browser, one-time)
cloudflared tunnel login

# 2. Create named tunnel (survives reboots)
cloudflared tunnel create nodedr-pos

# 3. Route to your domain (you need a domain in Cloudflare)
# Replace with your actual domain
cloudflared tunnel route http nodedr-pos api.notedr-pos.com

# 4. Install as systemd service (survives reboots)
sudo cloudflared service install
sudo systemctl enable --now cloudflared
```

**Result**: `https://api.notedr-pos.com` permanently forwards to your server.

**In POS → Settings → Payments → M-Pesa**:
- **Callback URL**: `https://api.notedr-pos.com/api/payments/mpesa/callback`
- **Consumer Key/Secret**: Set in Settings → Payments (from Daraja sandbox)
- **Passkey**: Set in Settings → Payments

---

### Option 2: Quick temporary tunnel (survives reboot — NOT recommended)

```bash
# On server — gives you a URL for this session only
cloudflared tunnel --url http://localhost:4000
```

Copy the `https://xxx.trycloudflare.com` URL → paste into **Settings → Payments → M-Pesa** → Callback URL.

⚠️ **This breaks on server reboot**. Use Option 1 for permanence.

---

### Option 3: Ngrok (if you have account/token)

```bash
# On server (with ngrok installed)
ngrok http 4000
```

Use the `https://xxx.ngrok-free.app` URL as callback. Free tier URLs rotate.

---

### Option 4: Buy a cheap domain + named tunnel

- Namecheap, Porkbun, or Cloudflare Registrar: $10-15/year
- Add to Cloudflare DNS → point to named tunnel
- Permanent: `https://yourdomain.com/api/payments/mpesa/callback`

---

## What's Already Done

✅ **Frontend build** with `@cloudflare/next-on-pages` adapter  
✅ **wrangler.toml** configured  
✅ **package.json** updated with `preview` and `deploy` scripts  
✅ **All 25 page files** have `export const runtime = 'edge'`  
✅ **Backend** with M-Pesa routes: `/api/payments/mpesa/initiate`, `/api/payments/mpesa/callback`, `/api/payments/mpesa/status/:id`  
✅ **M-Pesa test** in `backend/test/mpesa.test.js` — covers callback handling  
✅ **Shop settings** with M-Pesa config (consumer key/secret/passkey via `secretBox.js`)  
✅ **Daraja sandbox** credentials stored server-side only (never to browser)  

---

## Next Steps for You

### 1. Get a domain (recommended)
- Cheapest: Namecheap or Porkbun ($10-15/year)
- Or free: Cloudflare Pages subdomain (I can help set this up)

### 2. Set up named Cloudflare tunnel
Give me your domain (e.g., `nodedr-pos.xyz`) and I'll give you the exact commands.

### 3. Or — install ngrok on your local machine
Run `ngrok http 4000` on your laptop, use the `https://xxx.ngrok-free.app` URL as callback. Works for testing.

### 4. Configure Daraja in POS
After callback URL is set:
- **Settings → Payments → M-Pesa**
- Enter: Consumer Key, Consumer Secret, Passkey
- Set **Callback URL** to your chosen public HTTPS URL
- Set **Daraja Environment** to `sandbox`

### 5. Test STK push
- Open POS → Make a sale
- Select **M-Pesa** as payment method
- Enter phone number (e.g., `0712345678`)
- STK prompt appears on phone
- Complete payment → callback hits your URL → payment marked PAID

---

## Files Modified for Cloudflare Pages

All 25 Next.js page files now have `export const runtime = 'edge'`:
- `frontend/app/page.tsx`
- `frontend/app/login/page.tsx`
- `frontend/app/onboarding/page.tsx`
- `frontend/app/display/page.tsx`
- `frontend/app/me/[token]/page.tsx`
- `frontend/app/(app)/dashboard/page.tsx`
- `frontend/app/(app)/warranty/page.tsx`
- `frontend/app/(app)/customers/page.tsx`
- `frontend/app/(app)/team/page.tsx`
- `frontend/app/(app)/branches/page.tsx`
- `frontend/app/(app)/stock/page.tsx`
- `frontend/app/(app)/pos/page.tsx`
- `frontend/app/(app)/settings/page.tsx`
- `frontend/app/(app)/orders/page.tsx`
- `frontend/app/(app)/sales/page.tsx`
- `frontend/app/(app)/inventory/page.tsx`
- `frontend/app/(app)/reports/page.tsx`
- `frontend/app/layout.tsx`
- `frontend/app/(app)/layout.tsx`
- Plus `frontend/package.json` and `frontend/wrangler.toml`

Also committed: `bb313ac` — "chore: add Cloudflare Pages deployment config"

---

## Quick Test (if you choose Option 2)

```bash
# Run ONCE on server (gives URL for this session)
cloudflared tunnel --url http://localhost:4000

# Copy the https://xxx.trycloudflare.com URL
# Paste into: Settings → Payments → M-Pesa → Callback URL

# Then test:
# 1. Make a sale in POS
# 2. Select M-Pesa
# 3. Enter test phone
# 4. Complete STK push on phone
# 5. Callback should be visible in your server logs
```

---

**Need help?** If you get a domain, I'll walk you through the named tunnel commands. If you just need to test quickly, Option 2 works until reboot.