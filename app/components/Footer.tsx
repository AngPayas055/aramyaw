import Image from "next/image";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <div className="site-footer__identity">
          <Link href="/" className="site-footer__brand">
            <Image
              src="/aramyaw-logo.png"
              alt=""
              width={36}
              height={36}
            />
            <span>Aramyaw BallClub</span>
          </Link>
          <small>© {new Date().getFullYear()} Aramyaw BallClub · Est. 2018</small>
        </div>

        <a
          className="site-footer__credit"
          href="https://jmendiola.com"
          target="_blank"
          rel="noopener noreferrer"
        >
          <span>
            <small>Designed &amp; developed by</small>
            <strong>Jhon Rey Mendiola</strong>
          </span>
          <span className="site-footer__arrow" aria-hidden="true">↗</span>
        </a>
      </div>
    </footer>
  );
}