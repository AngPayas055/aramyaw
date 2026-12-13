import Link from "next/link";
import { ArrowRightOutlined, BookOutlined } from "@ant-design/icons";
import styles from "./RegistrationGuideLink.module.css";

export default function RegistrationGuideLink({
  section,
}: {
  section?: "team-managers" | "players";
}) {
  return (
    <Link
      href={section ? `/registration-guide#${section}` : "/registration-guide"}
      className={styles.link}
    >
      <span className={styles.icon} aria-hidden="true"><BookOutlined /></span>
      <span>How registration works</span>
      <ArrowRightOutlined className={styles.arrow} aria-hidden="true" />
    </Link>
  );
}
