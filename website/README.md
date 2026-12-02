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

Both forms (`#contact-form` on Contact, `#application-form` on Admissions) validate
required fields in the browser, then submit to the same Formspree endpoint
(`https://formspree.io/f/xaenkkkb`) via `fetch()` in `js/main.js`, showing an inline
success or error message without leaving the page. Each form sends a hidden
`form_source` field so submissions from the two pages can be told apart in the
Formspree inbox.

To point either form at a different endpoint later, change its `action` attribute —
no JavaScript changes needed. Formspree's free tier asks you to confirm your email
the first time a real submission comes in.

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
