/**
 * Music for the walk into the forest. Put the audio files in
 * `public/audio/forest/` under these names. A track whose file is missing is
 * skipped; if none load, the player stays hidden.
 *
 * Only ship recordings you hold the rights to (or a licence for) on the
 * public site.
 */
export type ForestSong = { src: string; title: string; credit: string };

export const FOREST_SONGS: ForestSong[] = [
  { src: "/audio/forest/ka-esi-le-onye-isi-oche.mp3", title: "Ka Esi Le Onye Isi Oche", credit: "Gentleman Mike Ejeagha & His Trio" },
  { src: "/audio/forest/kwo-kwo-ngwo.mp3", title: "Kwo Kwo Ngwo", credit: "Mike Ejeagha" },
  { src: "/audio/forest/oja.mp3", title: "Ọja", credit: "Igbo flute" },
];
