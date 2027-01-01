import { Fragment } from 'react';
import styles from './homepage.module.css';

/**
 * Editorial masked-line headline reveal (replaces scattered-dot assembly with
 * crisp Igloo/Lusion baseline mask slides synced to preloader unlock).
 */
export default function ParticleHeading({
  id,
  name,
  revealed = true,
}: {
  id: string;
  name: string;
  revealed?: boolean;
}) {
  const words = name.split(' ');
  return (
    <h1 className={styles.heroTitle} id={id} data-revealed={revealed ? 'true' : 'false'}>
      <span className={styles.heroName}>
        {words.map((word, index) => (
          <Fragment key={word + index}>
            {index > 0 && ' '}
            <span className={styles.heroWordMask}>
              <span
                className={styles.heroWordInner}
                style={{ transitionDelay: `${index * 95}ms` }}
              >
                {word}
              </span>
            </span>
          </Fragment>
        ))}
      </span>
    </h1>
  );
}
