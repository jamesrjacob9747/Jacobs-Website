// Everything Bitla or Jacobs Travels may need to change without touching the screens.
window.CONFIG = {
  mode: 'sample',            // 'sample' = recorded data, nothing is booked. 'live' = TicketSimply API.
  apiBase: '',               // '' = same origin as the site, as today (https://www.jacobstravels.in)
  maxBerths: 6,              // same as max_seats in TicketSimply's config (read 27 Dec 2026)
  phone: '9061000277',
  officePhone: '9562145220', // shown with the office address, in the footer and on Contact
  address: 'Annikadu East, Pallickathodu, Kottayam, Kerala 686503',
  email: 'jacobstravels3874@gmail.com',
  paymentPhone: '6366967218',
  paymentEmail: 'support@mybusbookings.com',
  trackUrl: 'https://jaco.trackingo.in/live_track',
  agentUrl: 'https://jaco.jacobstravels.in',
  // Festive picture across the top of the home page. It shows from its first to its last date, then the drawn coach comes back.
  // image: wide, 2000 x 1315, for computers and tablets. phone: 1000 x 1079, for taller phones. The picture sits on its lower edge.
  // Plain sky goes in the top 560 (wide) or 460 (phone), which is behind the see-through header. Keep the left side below it dark and empty for the heading.
  // alt says what the picture says, for people who cannot see it. The first one that is running today is shown.
  banners: [
    { from: '2026-12-15', to: '2027-01-03', image: 'img/christmas-2026.webp', phone: 'img/christmas-2026-phone.webp', alt: 'Christmas Sale, 15 December to 3 January' }
  ],
  // Other ways to book, under the search box. Leave one empty ('') to hide it.
  book: {
    phone: '9061000277',     // phone reservations
    whatsapp: '9061000277',  // Jacobs Travels to confirm that this number is on WhatsApp
    whatsappText: 'Hi Jacobs Travels, I want to book a berth.\nFrom: \nTo: \nDate: \nPassengers: ',
    redbus: 'https://www.redbus.in/travels/jacobs-travels',
    makemytrip: 'https://www.makemytrip.com/bus-tickets/ernakulam-vellarikundu-kerala-bus-ticket-booking.html'
  },
  // Percent off for booking on this website, WhatsApp or phone. 0 turns it off everywhere. Set the same discount in TicketSimply first.
  directOff: 15,
  // Turn any of these off until its part of TicketSimply is ready.
  show: { coupons: false, rewards: false, chat: true, whatsapp: true, cashCoupon: true, gst: true },
  // Ways to pay on the booking page. The first one is chosen already. The payment itself happens on Bitla's page.
  payWays: [
    { id: 'upi', label: 'UPI', logos: [['pay-gpay.webp', 'Google Pay', 47], ['pay-phonepe.webp', 'PhonePe', 62], ['pay-paytm.webp', 'Paytm', 59], ['pay-bhim.webp', 'BHIM', 87], ['whatsapp.svg', 'WhatsApp', 23]] },
    { id: 'credit', label: 'Credit Card' }, { id: 'debit', label: 'Debit Card' }, { id: 'netbanking', label: 'Net Banking' }
  ],
  // Country codes offered with a mobile number. The first is chosen already.
  dialCodes: [['91', 'India'], ['971', 'UAE'], ['966', 'Saudi Arabia'], ['974', 'Qatar'], ['965', 'Kuwait'], ['968', 'Oman'], ['973', 'Bahrain'], ['44', 'UK'], ['1', 'USA, Canada'], ['61', 'Australia'], ['65', 'Singapore'], ['60', 'Malaysia']],
  homeState: 'Kerala', // chosen already in the State list
  // Put real photos in img/ and set src. Until then a drawing is shown.
  photos: [
    { src: '', art: 'outside', alt: 'The coach from outside' },
    { src: '', art: 'inside', alt: 'The aisle, with berths on both sides' },
    { src: '', art: 'berth', alt: 'A berth beside the window' }
  ],
  // Videos for the Gallery page: { src: 'img/tour.mp4', poster: 'img/tour.webp', title: 'Inside the coach' }
  videos: [],
  // There is no Wi-Fi or TV (Jacobs Travels, 28 Dec 2026). `some` marks what only some coaches have.
  // Only amenities with sure: true are shown to customers. The rest appear in sample mode for Jacobs Travels to confirm.
  amenities: [
    { icon: 'snow', label: 'Air conditioning', sure: true }, { icon: 'bed', label: 'Full-length berths', sure: true }, { icon: 'pin', label: 'Live tracking', sure: true },
    { icon: 'plug', label: 'Charging point', sure: true }, { icon: 'blanket', label: 'Blanket', sure: true }, { icon: 'drop', label: 'Water bottle', sure: true },
    { icon: 'camera', label: 'CCTV in some coaches', sure: true, some: 'CCTV cameras' }, { icon: 'lamp', label: 'Reading light', sure: true }
  ],
  // Real ratings and reviews only. While both lists are empty the section is hidden on the live site.
  // ratings: { source: 'Google', score: 4.5, count: 120, url: 'https://...' }   reviews: { text, name, trip, stars }. Leave stars out when the passenger gave none.
  // These two are copied word for word from the Testimonials page of the earlier website, at the request of Jacobs Travels.
  ratings: [],
  reviews: [
    { name: 'Sravan', trip: 'Cherupuzha to Kottayam', text: "I traveled from Cherupuzha - Kottayam in Jacobs Travels with my friends. The buses were well-maintained and the staff was very courteous towards us. It feels great to be traveling on a bus operating company that shows complete concern towards passenger's comfort." },
    { name: 'Sandeep', trip: 'Trip with college friends', text: 'I was traveling with my college friends from Cherupuzha - Kotta. It was our dream trip and we wanted everything to be perfect. We booked tickets with Jacobs Travels as suggested by our seniors. Their review was true as we had a smooth trip at a very reasonable price. We still have the memories fresh in our mind, how we enjoyed the whole trip.' }
  ],
  // Share of the fare kept when a ticket is cancelled. Same rules as TicketSimply today.
  // hours = hours before departure from your stop.
  cancellation: [
    { from: 168, keep: 10, label: '7 to 30 days before' },
    { from: 48, keep: 15, label: '2 to 7 days before' },
    { from: 24, keep: 20, label: '1 to 2 days before' },
    { from: 0, keep: 100, label: 'Under 24 hours before' }
  ]
};
