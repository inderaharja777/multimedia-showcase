export const categories = {
  "ai-dan-alat": "AI dan Alat",
  audio: "Audio",
  permainan: "Permainan",
};

export const projects = [
  { number: "01", id: "scanner", title: "AI Network Server Scanner", category: "ai-dan-alat", wide: true, simulation: true, description: "Telusuri contoh hasil dari perangkat rekaan dalam simulasi offline." },
  { number: "02", id: "quiz", title: "Random AI Quiz", category: "ai-dan-alat", description: "Jawab pertanyaan pilihan ganda dan lihat skor setelah kuis selesai." },
  { number: "03", id: "tts", title: "TTS Generator dan Flashcard", category: "audio", php: true, description: "Dengarkan teks yang kamu tulis atau pilih kartu latihan bahasa Indonesia." },
  { number: "04", id: "game-vision", title: "Game Vision AI Multi Target", category: "ai-dan-alat", php: true, description: "Pilih gambar, lalu gunakan MobileNet untuk memeriksa apakah objeknya sesuai dengan misi." },
  { number: "05", id: "catur", title: "Catur", category: "permainan", description: "Mainkan catur, putar papan, atau batalkan langkah terakhir." },
  { number: "06", id: "webamp", title: "WebAMP Music Player", category: "audio", wide: true, description: "Putar berkas musik dari perangkatmu dan sesuaikan suara dengan equalizer." },
  { number: "07", id: "snake", title: "Snake.io", category: "permainan", description: "Arahkan ular, kumpulkan makanan, dan coba lampaui skor terbaikmu." },
  { number: "08", id: "teka-teki-silang", title: "Teka-Teki Silang", category: "permainan", wide: true, description: "Isi kotak berdasarkan petunjuk mendatar dan menurun, lalu periksa jawabanmu." },
  { number: "09", id: "tetris", title: "Tetris", category: "permainan", description: "Putar dan susun balok untuk melengkapi baris sambil mengejar skor terbaik." },
];

export function appUrl(project) {
  return `/apps/${project.id}/index.${project.php ? "php" : "html"}`;
}
