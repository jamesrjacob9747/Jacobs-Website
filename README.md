# Jacobs Travels booking site: front end for handover to Bitla

Plain HTML, CSS and JavaScript. No framework, no build step, no outside requests in sample mode. Open `index.html` through any web server, for example `npx serve .`

## Files

| File | What it holds |
| --- | --- |
| `index.html` | Shared header, footer, tabs and the home page. Home copy is real HTML, so it reads without JavaScript. |
| `css/app.css` | All styling. Colour and type tokens are at the top. Light and dark follow the phone's setting. |
| `css/glass.css`, `js/glass.js` | Glass look, touch feedback, screen transitions and the calendar. Loaded last; without them the site falls back to plain buttons and the phone's own date picker. |
| `js/config.js` | Sample or live mode, festive pictures, other ways to book (WhatsApp, phone, redBus, MakeMyTrip), phone numbers, links, cancellation rules, berth limit. |
| `js/bitla.js` | **The only file that calls TicketSimply.** Turns its responses into plain objects for the screens. |
| `js/app.js` | Screens and interaction. |
| `js/pages.js`, `js/legal.js` | The pages behind the footer links, and the terms and privacy wording. |
| `js/route-data.js` | Stops, city ids, times and pickup points recorded from the live API on 26 Dec 2026. |
| `js/sample-data.js` | Two recorded seat layouts. Used in sample mode only; remove for production. |
| `js/art.js` | Drawings: the coach, the night scene, the Compass Card. |
| `js/chat.js` | Ask Jacobs, the help assistant. Answers from this site's own timetable, prices and rules. No AI service, nothing stored. |
| `js/icons.js`, `img/`, `fonts/` | Icons drawn for this site, the logo mark, and Jost (SIL Open Font License, included). |

## Connecting it

Set `mode: 'live'` in `js/config.js` and serve the site from www.jacobstravels.in, so `/api/...` stays same-origin.

| Function in `bitla.js` | TicketSimply call used by the site today | Status |
| --- | --- | --- |
| `search` | `POST /api/cms_booking_engine.json`, `query: "q2"` | Written. Tested against the live API, read-only, 26 Dec 2026 |
| `layout` | same endpoint, `query: "q4"` | Written. Tested against the live API, read-only, 26 Dec 2026 |
| `book` | `query: "q5"`, then the PayBitla page | **To connect.** Throws an error in live mode |
| `findTicket` | `query: "q12"` with ticket number and contact | **To connect** |
| `offers`, `coupon` | `query: "q6"` with the code | **To connect.** `is_coupon_allowed` is on and `display_offer_coupon` is off in the config read on 27 Dec 2026 |
| `rewards` | promotional wallet, if Jacobs Travels wants it | **To connect.** `wallet_booking_enabled` is off today. Check the mobile with an OTP before showing points |
| `cancelQuote` | `/api/do_cancel_ticket.json` | **To connect.** Shows an estimate from `config.js` until then |
| `cancel` | `query: "q13"` (whole ticket) or `"q14"` (some berths) | **To connect** |

The q-numbers were read from the current site's public JavaScript, not from API documentation. Please confirm them.

After payment, send the customer to `#ticket`; after a failed payment, to `#payment-failed`. Not in this front end yet, though the current engine supports them: customer login, return trips, postponing a ticket, phone-booking confirmation. Existing pages for these can stay linked.

Send `send_whatsapp_sms: "on"` with `q5` when `order.contact.whatsapp` is true. `is_whatsapp_enabled` is on in the config read on 27 Dec 2026.

## Pages behind the footer links

All of them are in `js/pages.js`, in the new design, with their words taken from the current site and shortened. The terms and privacy wording in `js/legal.js` is word for word. Only Track the Bus and the agent sign-in itself leave this site. When this front end goes live, send the old addresses to the new ones so saved links and Google results keep working.

| Old page | New page | To connect |
| --- | --- | --- |
| `offers.html` | `#offers` | Reads `directOff` and `banners` |
| `schedules.html` | `#schedules` | Reads `js/route-data.js` |
| `gallery.html` | `#gallery` | `photos` and `videos` in `js/config.js` |
| `testimonials.html` | `#testimonials` | `reviews` and `ratings` in `js/config.js`. Two reviews were copied word for word from the old page. The third was left out because it names another operator |
| `about-us.html`, `faqs.html` | `#about-us`, `#faqs` | Nothing |
| `terms-and-conditions.html`, `privacy-policy.html` | same names with `#`; `#cancellation-policy` opens the terms at the cancellation charges | Nothing. Cancellation charges come from `cancellation` |
| `contact.html`, `contact-association.html` | `#contact`, `#contact-us` (same page, opens at the form) | `Bitla.send('contact', ...)`, `cms_contact_us` today |
| `feedback.html` | `#feedback` | `Bitla.send('feedback', ...)`, `/api/save_feedback` today |
| `agent-registration.html` | `#agent-registration` | `Bitla.send('agent', ...)`, `/api/get_cms_agent_registration` today |
| `confirm-phone-booking.html` | `#confirm-phone-booking` | `Bitla.phoneBooking(...)`, query `q21` today |
| `jaco.jacobstravels.in` | `#agent-login`, with a button to the sign-in page | Nothing. Agents type their password only on TicketSimply |

The forms throw an error in live mode until they are connected, and the customer is told to call. The current site's spam check runs only in the browser, so add one on the server. The footer and the office address show 95621 45220 at the request of Jacobs Travels; the rest of the site uses `phone` in `js/config.js`.

## Switching parts on and off

`show` in `js/config.js` turns coupons, rewards, the assistant and the WhatsApp switch on or off. Rewards and coupons are built but off, as Jacobs Travels asked on 28 Dec 2026. `directOff` is a percent off for booking on this website, WhatsApp or phone; Jacobs Travels chose 15, all year, on 28 Dec 2026; 0 turns it off. It shows on the home page, in Ask Jacobs and as its own line in the price. **Set the same discount in TicketSimply for this website before going live**, or the amount charged will not match the amount shown. `banners` holds the festive pictures with their dates (2000 x 1315 for computers, 1000 x 1079 for phones, with plain sky at the top for the see-through header); the drawn coach comes back when none is running. `book` holds the other ways to book. The WhatsApp, redBus and MakeMyTrip logos in `img/` belong to those companies and are copied unchanged; confirm with each that Jacobs Travels may show them. Photos, amenities, ratings and reviews are lists in the same file. Amenities without `sure: true` and empty review cards appear in sample mode only. Codes starting with SAMPLE, the reward terms and the second bus on Fridays and Sundays are made up for the preview and live in `sample-data.js` and the sample part of `bitla.js`.

## Booking page (`#passengers`)

It asks for what the current TicketSimply booking page asks for, checked against a screenshot from Jacobs Travels on 28 Dec 2026: title (shown as gender), name and age for each berth, mobile with country code, WhatsApp switch, another number, state, address, cash coupon, GST details and the way to pay. State is required in TicketSimply's config, email is not. "Select Offer" lists one offer, the `directOff` discount, chosen already. It is the same 15% shown on the home page and in the price, so it must come off once only. `payWays`, `dialCodes`, `homeState`, `show.cashCoupon` and `show.gst` in `js/config.js` control it.

`book(order)` in `js/bitla.js` receives all of it. Card, bank and UPI details are never typed on this site; open Bitla's payment page on the chosen way to pay. The cash coupon check still has to be connected.

## Seat rules the screen follows

- `seat_type_value` 12 = single lower, 13 = single upper, 17 = pair lower, 18 = pair upper. `is_last_seat` = rear berth.
- A free berth listed in `ladies_adjacent_seats` is women only, and one in `gents_adjacent_seats` is men only, when the matching `allow_..._to_book_next_to_...` flag is false.
- A berth with no fare that isn't booked shows as "Held".
- Prices shown = `fare` plus `service_tax` percent. The server must still check fare, gender rule and availability when booking.

## Screens (`#name` in the address)

`#book` `#trip` `#passengers` `#pay` `#payment-failed` `#ticket` `#manage` `#rewards` `#help` and the pages in the table above

Phone first: checked in Chrome at 15 screen sizes from 320 x 568 to 820 x 1180, upright and sideways. Not yet tried on real devices or in Safari. Please test on an iPhone and two or three Android phones before launch.

One bus on the date goes straight to its berths. Two or more show a list first.

## Design rules

- Blue means pressable or brand, yellow means "you chose this", red means cancel or error. Don't mix them.
- Jost for headings, the device's own font for everything else. Body 17 px, nothing under 11 px.
- Main buttons and fields are 50 px tall, berths at least 37 x 92 px, other controls on phones at least 44 px tall.
- Lowest text contrast measured on Home, Trip, Help and Manage Bookings: 5.19:1 light, 5.59:1 dark (target 4.5:1). Berths dimmed by a type filter are excluded.
- The moving stops can be paused, and all motion is off when the phone asks for reduced motion.
- Real blur is only on what floats: header, tab bar, price bar, calendar, dialogs and toast. The other ways to book sit on the night sky and have a see-through tint, with each logo on its own tile. Buttons on white are plain solid tints, to keep them easy to read and scrolling fast. Don't put blur on berths, cards or lists.
- Animate only `transform` and `opacity`. Buttons react in 80 ms, and no animation delays a screen or blocks a tap.
- Blur turns off for reduced transparency, higher contrast, old browsers and phones with 2 GB of memory or less. Motion turns off for reduced motion.
- `bitla.js` reuses a search or seat layout for 20 seconds, so berths open at once. Booking or cancelling clears it. Set `2e4` to `0` to turn this off.
- The calendar offers 12 months. Set `MONTHS` in `js/glass.js` to match how far ahead TicketSimply sells.
