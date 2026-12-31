import { useEffect, useState } from 'react';
import { soundEngine } from './soundEngine';
import styles from '../homepage.module.css';

export function SoundToggle() {
  const [enabled, setEnabled] = useState(() => soundEngine.isEnabled());

  useEffect(() => soundEngine.subscribe(setEnabled), []);

  return (
    <button
      type="button"
      className={styles.soundToggle}
      aria-pressed={enabled}
      aria-label={enabled ? 'Mute subtle interface sound' : 'Enable subtle interface sound'}
      onClick={() => soundEngine.toggle()}
      data-cursor="magnetic"
    >
      <span className={styles.soundBars} data-active={enabled ? 'true' : undefined} aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      <span>SOUND [{enabled ? 'ON' : 'OFF'}]</span>
    </button>
  );
}
