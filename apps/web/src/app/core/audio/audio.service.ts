import { Injectable } from '@angular/core';
import { DEFAULT_SETTINGS, type AudioSettings } from '@blubbio/shared';
import { Howl } from 'howler';
import { MUSIC, SFX, type Sfx, type Track } from './sounds';

function soundUrl(file: string): string {
  return `/sounds/${file}`;
}

@Injectable({ providedIn: 'root' })
export class AudioService {
  private volumes: AudioSettings = DEFAULT_SETTINGS.audio;
  private readonly effects = new Map<Sfx, Howl>();
  private music: { track: Track; howl: Howl } | null = null;

  setVolumes(volumes: AudioSettings): void {
    this.volumes = volumes;
    if (this.music) this.music.howl.volume(this.musicVolume(this.music.track));
  }

  preload(): Promise<void> {
    const sounds = (Object.keys(SFX) as Sfx[]).map(
      (sound) =>
        new Promise<void>((resolve) => {
          const howl = this.effect(sound);
          if (howl.state() !== 'loading') return resolve();
          howl.once('load', () => resolve());
          howl.once('loaderror', () => resolve());
        }),
    );
    return Promise.all(sounds).then(() => undefined);
  }

  play(sound: Sfx): void {
    if (this.volumes.sfx === 0) return;
    const howl = this.effect(sound);
    howl.volume((SFX[sound].volume * this.volumes.sfx) / 100);
    howl.play();
  }

  playMusic(track: Track): void {
    if (this.music?.track === track) return;
    this.stopMusic();
    const howl = new Howl({
      src: [soundUrl(MUSIC[track].file)],
      html5: true,
      loop: true,
      volume: this.musicVolume(track),
    });
    howl.once('playerror', () => howl.once('unlock', () => howl.play()));
    howl.play();
    this.music = { track, howl };
  }

  stopMusic(): void {
    this.music?.howl.unload();
    this.music = null;
  }

  private effect(sound: Sfx): Howl {
    let howl = this.effects.get(sound);
    if (!howl) {
      howl = new Howl({ src: [soundUrl(SFX[sound].file)] });
      this.effects.set(sound, howl);
    }
    return howl;
  }

  private musicVolume(track: Track): number {
    return (MUSIC[track].volume * this.volumes.music) / 100;
  }
}
