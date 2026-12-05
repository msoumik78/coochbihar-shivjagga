# Shivjagga

Static pages are served by Nginx. Node listens on `127.0.0.1:3000` for admin login, photo uploads, and Razorpay.

## Local

```bash
npm install
npm run dev
```

Open http://127.0.0.1:8080

Admin: http://127.0.0.1:8080/admin/  
The first run creates the admin from `.env` (`admin@shivjagga.local` / `shivjagga-local` in the local file). Change that password before this is public.

The public pages are Bengali only. দান currently says the offering will open once a Razorpay account exists. The order and verify routes are still in the server for that later step.

## On the Contabo server

Run `node server/index.js` under systemd, bound to localhost. Point the existing Nginx site at `public/`, proxy `/api/` to the Node port, and alias `/media/` to `data/uploads/`. Set `client_max_body_size 12m;` and `COOKIE_SECURE=1` once HTTPS is on.

scp root@161.97.167.226:/root/production-app-setup/nginx/nginx.conf ~/Downloads/