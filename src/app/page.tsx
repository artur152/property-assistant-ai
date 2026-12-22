import { ListingForm } from "./listing-form";
import styles from "./page.module.css";

export default function Home() {
  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Listing description generator</h1>
      <p className={styles.lead}>Enter the property details. Review and edit the generated text before publishing.</p>
      <ListingForm />
    </main>
  );
}
