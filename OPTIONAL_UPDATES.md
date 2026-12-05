# HPL Clothing — Optional Updates & Feature Roadmap

A prioritized plan of future upgrades, conversion boosters, and cool campus-first features we can add next to make the HPL store even better.

---

## Phase 1 — High-Impact Storefront Upgrades
1. **Custom Player Name & Jersey Number Printing (Back Customization)**
   - Allow students to enter an optional **Back Name** (e.g. `KOHLI` / `ARJUN`) and **Jersey Number** (`01`–`99`) with a live preview overlay on the jersey back image.
   - Automatically include custom name & number columns in the Admin Excel export.
2. **Automated Email / WhatsApp Order Confirmations**
   - Trigger a Supabase Edge Function (using Resend / Nodemailer) on `orders` insert to automatically send students their Order ID, payment receipt summary, and `/track-order` link.
   - Notify students automatically when the Admin changes their status to **Verified** or **Delivered**.
3. **Live Size Stock & "Only X Left" Scarcity Badges**
   - Connect `product_variants` stock counts in Supabase so popular sizes (`L`, `XL`) show real-time availability and auto-disable sold-out sizes.

---

## Phase 2 — Cool Campus & Engagement Features
4. **AI Fitting Room / Virtual Try-On & Size Recommender**
   - Interactive **Size Finder** widget: student enters height & weight (or preferred fit: Slim / Regular / Oversized) and gets an instant size recommendation (`S`–`3XL`).
   - Optional photo overlay try-on for HPL jerseys.
5. **Squad / Hostel Bulk Order Discount**
   - Special group order flow for hostel wings or cricket/football squads (e.g. order 5+ jerseys together for an automatic squad discount and unified hostel delivery).
6. **Live Team Leaderboard & Jersey Sales Counter ("Most Hyped House")**
   - Show a live **House Hype Meter** on the Home / Shop page ranking which of the 7 HPL teams has the most jersey orders (`Kabini Lynx`, `Ken Cheetahs`, `Shimsha Panthers`, etc.) to spark friendly hostel rivalry.
7. **Bundle & Merch Expansion ("Team Wardrobe")**
   - Turn the "Coming Soon" Wardrobe into a full bundle builder: **Jersey + Cap + Hoodie** combo packs with automatic bundle pricing.

---

## Phase 3 — Admin & Operations Power-Ups
8. **Duplicate UTR Detection**
   - Automatically flag orders in the Admin Portal if two orders submit the exact same 12-digit UTR number.
9. **Hostel-Wise Delivery Sheet Export**
   - One-click **Print / Export Hostel Dispatch List** grouped by `Hostel Block -> Room No` so volunteers can distribute jerseys room-by-room in minutes.
10. **Custom Bundle & Flash Sale Timer**
    - Admin toggle to schedule limited-time matchday flash sales with a live countdown banner on the storefront.
