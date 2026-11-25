# Scenora

Scenora is a responsive event-discovery and booking-flow prototype for Indian events.

## Run locally

Open `index.html` in a modern browser. Google Fonts and GSAP load from external CDNs, so an internet connection is needed for the custom fonts and animations. The page remains usable without them.

## Current prototype features

- Event discovery with search, date, category, and city filters
- Event detail dialog with ticket quantity selection
- Saved events and guest details stored in the current browser
- Responsive layouts and GSAP motion, including reduced-motion support
- Booking form preview

Event information is sample content. Guest details are not verified and stay in local browser storage. Checkout is not connected to a payment provider; the prototype does not charge customers or issue valid tickets.

## Publish with Netlify

1. Push this repository to GitHub.
2. In Netlify, choose **Add new site** → **Import an existing project** and connect the `Raahul-bale/Scenora` repository.
3. Use the repository root as the publish directory. There is no build command for this static prototype.
4. Deploy, then add a custom domain in Netlify when one is available.

Real customer accounts, payment processing, booking records, QR tickets, and organizer administration need a secure backend and payment-provider setup before ticket sales begin.
