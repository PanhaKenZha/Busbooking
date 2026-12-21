<p align="center"><img src="public/assets/nhatrip/logo.png" width="320" alt="NhaTrip"></p>

# NhaTrip: bus and van booking

NhaTrip sells seats on buses, sleeper coaches and minivans across Cambodia, with routes on to Laos and Vietnam. Travellers pick their seat inside a 3D model of the vehicle, pay with a Cambodian bank app or a card, and get their ticket on screen. Staff run trips, routes, payments and coupons from an admin panel.

The site is in Khmer first, with English throughout.

## What it does

**For travellers**

- Search by route and day, filter by vehicle type and time of day, and compare trips on 3D trip cards.
- Choose seats inside a 3D sleeper coach, a single-deck bus or a high-roof minivan. Booked seats are locked and show the traveller's gender, so women can sit next to women. The toilet and the driver's cab are labelled and can be opened.
- Track a departed vehicle on a live map built on OpenStreetMap.
- Check out in three steps: **account → traveller → payment**. Booking needs an account, and signing in or registering happens inside the checkout, so chosen seats are kept. The traveller's details are filled in from the account.
- Pay with KHQR (Bakong), ABA, ACLEDA, Wing, a Visa or Mastercard card, or cash when boarding.
- Enter a coupon code to see the discount before paying.
- See upcoming and past bookings under **My trips**. Change name, email, phone and password under **Account settings**.
- Switch between light and dark mode, and between Khmer and English.

**For staff, at `/panel`**

- **Tickets:** search, check, correct and cancel bookings, and collect cash.
- **Routes and fares**, **countries** and **locations and stations**.
- **Coupons:** create codes or generate them. Each coupon is a percentage or a fixed amount and can have a minimum fare, a use limit and start and end dates. Coupons can be paused, edited and deleted, and the page shows how much discount has been given.
- **Payments:** choose which payment methods the checkout offers.
- **Branding:** brand name, brand colour and logo for the public site.
- **My account:** profile and password.

The sidebar is grouped and can be collapsed to icons; the choice is remembered. On phones it becomes a slide-in drawer. The account drop-down sits in the top bar.

## Getting started

You need PHP 8.3 or newer with SQLite, Composer, and Node 20 or newer.

```bash
composer setup            # install, create .env, generate key, migrate, build assets
php artisan db:seed       # sample trips, a test traveller and the local admin
composer run dev          # serve the app and watch the assets
```

Open the URL that `php artisan serve` prints.

**Sample accounts (local only):**

| Who | Email | Password |
| --- | --- | --- |
| Traveller | `test@example.com` | `password` |

`AdminSeeder` only runs in the `local` and `testing` environments. On a real server, create the first admin yourself and give them a strong password:


## Payments: what is real and what is not

The checkout is a **complete user interface, but no money moves yet.** Choosing a bank app or a card marks the booking paid at once, and the QR code is a demo. Before going live, connect each method to its provider:

| Method | Provider to integrate | What to do |
| --- | --- | --- |
| KHQR | NBC Bakong (KHQR SDK / Bakong Open API) | Generate a real KHQR for the amount due, then confirm payment by polling the transaction's MD5 hash |
| ABA | ABA PayWay | Create the payment server-side and confirm it with PayWay's callback |
| ACLEDA | ACLEDA e-commerce gateway | Create the payment server-side and confirm it with the gateway's callback |
| Wing | Wing Bank online payment API | Create the payment server-side and confirm it with Wing's callback |
| Card | Any card processor with hosted fields (for example PayWay cards) | Never let card numbers touch this server. Use the processor's hosted fields and confirm the charge with its webhook |

In every case, book the seats as **pending** first. Set `paid_at`, and store the provider's transaction ID in a column you add for it, only when the provider's signed callback or webhook arrives, never because the browser says payment succeeded. The payment method names live in `app/PaymentMethod.php`, and `BookingController::store` is where a pending payment would be created.

The partner logos in `public/partners` are trademarks of their owners. Get each partner's permission before showing them on a live site.

## Coupons

- Codes are stored in capitals, and travellers can type them in any case.
- A percentage coupon is capped at 100%, and no discount is larger than the booking total.
- The checkout previews a coupon through `GET /coupons/quote`. The booking checks it again inside the same database transaction, locks the coupon row and counts one use. Two people cannot use the last remaining use at the same time.
- The discount is stored on the booking rows: `coupon` and `discount`. Payment totals in the panel subtract it.

## Languages

Khmer is the source language, and English translations live in `lang/en.json`. In Blade, wrap text in `__('…')` with the Khmer sentence as the key. In JavaScript, use `t('…')` from `public/i18n.js`, which reads the same file. The admin panel is Khmer only.

## How it is built

- Laravel 13, SQLite and Blade components. There is no front-end framework.
- Plain ES modules in `public/`. The 3D vehicles use three.js (vendored in `public/three`):
  - `exterior.js` holds the shared coach body.
  - `coach.js` builds the sleeper coach.
  - `seated.js` builds the bus and the minivan.
  - `scenery.js` and `roadside.js` build the road.
- Leaflet (vendored in `public/leaflet`) draws the live map. Map tiles come from © OpenStreetMap contributors.
- `public/booking.css` styles the public site and `public/panel.css` styles the admin panel. Both follow the logo colours: navy `#03143b` and orange `#ee5b00`. The brand colour saved in **Branding** tints the public site.

## Tests

```bash
php artisan test --compact
vendor/bin/pint --dirty
```

The feature tests cover:
- booking and seat locking;
- payments and coupons;
- customer accounts;
- the admin panel;
- the live map;
- both languages.

## Credits

- [Laravel](https://laravel.com), MIT licence.
- [three.js](https://threejs.org), MIT licence.
- [Leaflet](https://leafletjs.com), BSD-2-Clause licence.
- Map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, ODbL licence.
- HDRI and textures from [Poly Haven](https://polyhaven.com), CC0.
