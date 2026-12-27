import { REPO_URL, SITE_URL } from './brand.ts';

/** Links shown at the bottom of every tool. */
export function Footer() {
  return (
    <footer className="ui-foot">
      <span>Free and open source.</span>
      <a href={SITE_URL}>All tools</a>
      <a href={REPO_URL}>Source code</a>
      <a href={`${SITE_URL}/licences.txt`}>Licences</a>
    </footer>
  );
}
