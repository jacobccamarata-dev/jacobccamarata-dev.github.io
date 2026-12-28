# Jacob Camarata Design — Portfolio

This is a self-contained static HTML/CSS/JavaScript portfolio. All project images are local optimized WebP files copied from the existing public portfolio with its owner's request. No paid builder, package manager, framework, or third-party image CDN is required.

## Preview on your computer

Extract the ZIP and open `index.html` in a browser. All pages, project filters and click-to-enlarge galleries work locally.

## Publish on GitHub Pages

1. Create a GitHub account or sign into your existing account.
2. Create a public repository named `YOUR-GITHUB-USERNAME.github.io` (or instead use another public repository name).
3. Upload the contents of this folder — not the enclosing folder or ZIP. Preserve the `assets` and `portfolio` folders.
4. In your repository, open **Settings → Pages**. Select **Deploy from a branch**, then choose **main** and **/ (root)**, and save.
5. Open the Pages URL GitHub shows once it finishes deploying. Check the pages before changing your domain.

You can also upload through GitHub Desktop or Git instead of the web uploader.

## Existing custom domain

Keep Squarespace running while you review the new site. Once you are ready, verify your domain in GitHub, set the custom domain in Pages settings and update the DNS records at your current domain registrar according to GitHub's official documentation. Don't remove the Squarespace subscription or transfer the domain until GitHub Pages works on your desired domain and HTTPS is active. Domain renewal will still have a fee. Do not change unrelated DNS records (particularly mail records).

Official guides:
- https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site
- https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site

## Editing

- `index.html`: Home page, project collection, about and contact.
- `portfolio/index.html`: Dedicated project listing.
- `portfolio/<project>/index.html`: Each project case study.
- `style.css`: Site typography, palette, layout and responsive styles.
- `script.js`: Project filtering and photo lightbox.
- `assets/`: All local photographs and renderings.
- `.nojekyll`: Prevents Jekyll processing in GitHub Pages.

The six case studies are curated from the original portfolio, with selected storytelling imagery, condensed research, emphasis on key design insights, numbered chapters, and responsive galleries. The previously imported project images remain in assets for future edits. The images are web-optimized copies; retain original high-resolution project files separately. Check team member credits, captions, concept claims, imagery and permissions before public launch. The contact link opens a visitor's email application (there is no hosted form). No videos, external analytics or resume file are included in this initial version.

Original source: https://www.jacobcamaratadesign.com/portfolio
