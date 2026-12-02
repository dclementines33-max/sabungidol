// What each Sabung Deck card, leader and faction does, in the board's words (Bahasa Indonesia; game names stay).
import type { Ability, Faction, LeaderAbility, Row, SpecialKind } from "@sabung/gwent";

export const ROW_NAMES: Record<Row, string> = { vocal: "Vocal", dance: "Dance", rap: "Rap" };

export const ABILITY_TEXT: Record<Ability, string> = {
  leaderAura: "Aura leader: +1 untuk setiap idol lain di row-nya",
  fullUnit: "Full unit: member grupnya yang ada di deck kamu ikut naik panggung",
  chemistry: "Chemistry: idol satu grup di row yang sama saling melipatgandakan kekuatan",
  collab: "Collab: masuk ke panggung lawan, kamu ambil 2 kartu",
  comeback: "Comeback: bawa kembali satu idol dari buangan kamu",
  savage: "Savage: kalau total row lawan di sini 10 atau lebih, idol terkuatnya tersingkir",
};

export const SPECIAL_TEXT: Record<SpecialKind, string> = {
  fanchant: "Fanchant: lipat dua satu row kamu",
  dispatch: "Dispatch: idol terkuat di seluruh panggung tersingkir (Hero aman)",
  standIn: "Stand-in: tukar satu idol kamu, idolnya kembali ke tangan",
  micFeedback: "Mic feedback: semua idol Vocal jadi 1 (Hero kebal)",
  smokeMachine: "Smoke machine: semua idol Dance jadi 1 (Hero kebal)",
  powerCut: "Power cut: semua idol Rap jadi 1 (Hero kebal)",
  soundCheck: "Sound check: hapus semua insiden panggung",
};

export const LEADER_TEXT: Record<LeaderAbility, string> = {
  playSmoke: "Mainkan Smoke machine dari deck kamu", soundCheck: "Hapus semua insiden panggung",
  doubleRap: "Lipat dua row Rap kamu", scorchRap: "Singkirkan idol Rap terkuat lawan (kalau row-nya 10+)",
  playPowerCut: "Mainkan Power cut dari deck kamu", peek3: "Intip 3 kartu lawan",
  cancelLeader: "Leader lawan tidak berlaku", stealDiscard: "Ambil satu kartu dari buangan lawan",
  playMicFeedback: "Mainkan Mic feedback dari deck kamu", extraCard: "Dapat satu kartu ekstra di awal",
  doubleDance: "Lipat dua row Dance kamu", scorchVocal: "Singkirkan idol Vocal terkuat lawan (kalau row-nya 10+)",
  playAnyIncident: "Mainkan insiden apa saja dari deck kamu", doubleVocal: "Lipat dua row Vocal kamu",
  discard2draw1: "Buang 2 kartu, ambil 1 kartu pilihanmu dari deck", recallDiscard: "Ambil lagi satu kartu dari buangan kamu",
  halfIncidents: "Insiden cuma membagi dua kekuatan idol kamu", reshuffleDiscards: "Kocok kedua buangan kembali ke deck masing-masing",
};

// Leaders that work by themselves the whole series (no Use button).
export const LEADER_PASSIVE: ReadonlySet<LeaderAbility> = new Set<LeaderAbility>(["cancelLeader", "extraCard", "halfIncidents"]);

export const FACTION_TEXT: Record<Faction, string> = {
  idols: "Game penentu: 2 idol kembali dari buangan",
  hybe: "Ambil 1 kartu setiap menang game",
  sm: "Menang kalau game berakhir seri",
  jyp: "Memilih siapa yang mulai seri",
  yg: "Satu idol tetap di panggung setelah game (2 kali per seri)",
};
