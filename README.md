# Dwarka Dental website

| To change | Edit |
|---|---|
| Hours, fee, phone numbers, address | `src/data/clinic.json` |
| Doctor details | `src/data/doctors.json` |
| Treatment text | `src/content/treatments/` |

A treatment's full text goes live only when its file says `approved: true`. Set that after a doctor has checked the page.

Run `npm install`, then `npm run dev` to see the site and `npm test` to check it. Pushing to `main` publishes the preview.

The build is a preview, hidden from search engines, unless it runs with `SITE_URL=https://dwarkadental.in BASE_PATH=/`.
