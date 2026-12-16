# Rand Training College — Website

A static, dependency-free website for Rand Training College: Home, About, Academics,
Admissions (with an application form) and Contact (with an enquiry form).

## Structure

```
index.html         Home
about.html         About Us
academics.html     Programmes, grouped by faculty, linking to programs/
programs/          One detail page per programme (overview, curriculum, outcomes)
admissions.html    Requirements, fees, key dates, application form
contact.html       Campus details, map, enquiry form
css/styles.css     Shared styles
js/main.js         Mobile nav toggle, form validation + submission, quick finder
images/programs/   Drop a photo per programme here — see its README.md
404.html           Branded not-found page (served automatically by GitHub Pages)
```

## Running locally

No build step. Either open `index.html` directly in a browser, or serve the folder:

```
python3 -m http.server 8000
```

then visit `http://localhost:8000`.

## Forms

The three forms (`#quick-apply-form` on Home, `#application-form` on Admissions and
`#contact-form` on Contact) validate required fields in the browser, then send the
submission with `fetch()` in `js/main.js` and show an inline success or error message
without leaving the page. Each form sends hidden `form_source` and `_subject` fields so
submissions can be told apart, and a hidden `_gotcha` spam-trap field that people
never see.

Where submissions go is set by `FORMS_ENDPOINT` at the top of the forms code in
`js/main.js`:

- **Set (the normal case):** it holds the address of the Google Apps Script web app
  that handles the forms. The script adds each submission to the admissions Google
  Sheet (a tab per month) and emails an alert to info@randtrainingcollege.co.za, with
  Reply-To set to the person who filled in the form. Its code and setup steps are kept
  in the project files under `rtc-forms/`, not in this repo. If the script can't be
  reached or can't save, the form sends the submission to Formspree instead, so
  nothing is lost.
- **Empty:** every form posts straight to Formspree (`https://formspree.io/f/xaenkkkb`,
  each form's `action`), which is how the site worked before the Google Sheet. Formspree's
  free plan accepts 50 submissions a month.

Limits of the Google route: the Sheet keeps up with 1,000+ submissions a day. A free
Gmail account's scripts can send about 100 emails a day, so on busy days the alerts
switch to one hourly summary email that lists the new rows. Confirmation emails to
applicants are off for now; they can be switched on in the script (through Gmail, or
through Resend with an API key) without changing the site.

## Deploying

The site deploys to GitHub Pages from `.github/workflows/pages.yml` on every push to
`master` that touches `website/`.

### College domain (randtrainingcollege.co.za)

- `CNAME` names the domain. Because the site is deployed by a workflow, GitHub also
  needs the domain entered under the repo's **Settings > Pages > Custom domain**;
  the file alone is not enough.
- DNS for the domain points at GitHub Pages: four `A` records on the bare domain
  (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) and a `CNAME`
  for `www` to `mavusosesikho40-eng.github.io`. Leave the `MX` (email) records alone.
- `sitemap.xml` and `robots.txt` use the college domain.
- The folders named after old page addresses (`about/`, `apply-online/`,
  `fees-structure-jhb-campus/` and so on) are redirect pages. They send visitors
  who follow a link to the previous WordPress site to the matching page here.
