export type SceneSection =
  | "Pembukaan"
  | "Materi Inti"
  | "Kuis"
  | "Penutup";

export type SceneVisualType =
  | "cover"
  | "menu"
  | "guide"
  | "objective"
  | "spark_cake"
  | "ribbon_concept"
  | "calculation_steps"
  | "common_mistake"
  | "syrup_application"
  | "summary_check"
  | "quiz_1"
  | "quiz_2"
  | "quiz_3"
  | "reflection"
  | "references"
  | "complete";

export interface CaptionCue {
  startRatio: number;
  endRatio: number;
  text: string;
}

export interface QuizConfig {
  type: "multiple_choice" | "true_false" | "short_answer";
  prompt: string;
  options?: { id: string; label: string; isCorrect: boolean; isEquivalent?: boolean }[];
  correctAnswerText: string;
  feedbackCorrect: string;
  feedbackWrong: string;
  reviewSceneId: string;
  reviewLabel: string;
}

export interface StoryboardScene {
  id: string;
  code: string;
  title: string;
  section: SceneSection;
  visualType: SceneVisualType;
  durationSec: number;
  screenText: string;
  narrationText: string;
  teacherNote: string;
  captions: CaptionCue[];
  quiz?: QuizConfig;
}

export const STORYBOARD_META = {
  title: "Membagi Pecahan dengan Bilangan Asli",
  subtitle: "Matematika Kelas VI Sekolah Dasar",
  author: "Misbahul Khoir, S.Pd.",
  school: "SDN Candibinangun 1",
  cpRujukan:
    "Melakukan operasi perkalian dan pembagian pecahan dengan bilangan asli.",
  tujuanPembelajaran:
    "Murid mampu memodelkan dan menyelesaikan pembagian pecahan dengan bilangan asli secara tepat, serta menjelaskan hubungan model konkret, gambar, dan prosedur hitung.",
  estimasiWaktu: "20–25 menit",
};

export const STORYBOARD_SCENES: StoryboardScene[] = [
  {
    id: "H01",
    code: "H01",
    title: "Membagi Pecahan dengan Bilangan Asli",
    section: "Pembukaan",
    visualType: "cover",
    durationSec: 10,
    screenText:
      "3/4 bagian pita dibagikan sama banyak kepada dua anak. Berapa bagian yang diterima setiap anak?",
    narrationText:
      "Halo anak-anak hebat kelas enam! Hari ini kita akan belajar membagi pecahan dengan bilangan asli. Perhatikan pita tiga perempat bagian ini. Jika dibagikan sama banyak kepada dua anak, berapa bagian yang diterima setiap anak? Ayo kita mulai!",
    teacherNote: "Murid mengamati ilustrasi pita 3/4 dan menekan tombol Mulai.",
    captions: [
      { startRatio: 0, endRatio: 0.35, text: "Hari ini kita belajar Membagi Pecahan dengan Bilangan Asli." },
      { startRatio: 0.35, endRatio: 0.72, text: "3/4 bagian pita dibagikan sama banyak kepada dua anak." },
      { startRatio: 0.72, endRatio: 1, text: "Berapa bagian yang diterima setiap anak?" },
    ],
  },
  {
    id: "H02",
    code: "H02",
    title: "Menu & Peta Belajar",
    section: "Pembukaan",
    visualType: "menu",
    durationSec: 8,
    screenText:
      "Pilihan belajar: Panduan, Tujuan, Materi, Kuis, Refleksi, dan Referensi.",
    narrationText:
      "Berikut peta belajar kita hari ini: mulai dari Panduan, Tujuan Pembelajaran, enam langkah Materi Inti, tiga soal Kuis, Refleksi, hingga Referensi.",
    teacherNote: "Menu menyediakan akses cepat ke setiap komponen pembelajaran.",
    captions: [
      { startRatio: 0, endRatio: 0.45, text: "Peta belajar: Panduan (H03), Tujuan (H04), dan Materi (H05–H10)." },
      { startRatio: 0.45, endRatio: 1, text: "Dilanjutkan Kuis (H11–H13), Refleksi (H14), dan Referensi (H15)." },
    ],
  },
  {
    id: "H03",
    code: "H03",
    title: "Panduan Belajar",
    section: "Pembukaan",
    visualType: "guide",
    durationSec: 11,
    screenText:
      "Amati cerita dan gambar. Pahami bagaimana pecahan dibagi sama banyak. Ikuti langkah penyelesaian, lalu kerjakan kuis. Jika belum tepat, pelajari kembali contoh dan pilih Coba Lagi.",
    narrationText:
      "Sebelum masuk materi, ikuti panduan ini. Amati cerita dan gambar dengan saksama. Pahami bagaimana pecahan dibagi sama banyak, ikuti langkah penyelesaiannya, lalu kerjakan kuis. Jika belum tepat, jangan ragu memilih Coba Lagi.",
    teacherNote: "Guru dapat membacakan instruksi dan menyiapkan alat peraga kertas lipat atau pita.",
    captions: [
      { startRatio: 0, endRatio: 0.33, text: "1. Amati cerita, benda konkret, dan pita pecahan." },
      { startRatio: 0.33, endRatio: 0.68, text: "2. Pahami makna membagi sama banyak dan ikuti langkah hitung." },
      { startRatio: 0.68, endRatio: 1, text: "3. Kerjakan kuis; jika belum tepat, pelajari contoh dan pilih Coba Lagi." },
    ],
  },
  {
    id: "H04",
    code: "H04",
    title: "Tujuan Pembelajaran",
    section: "Pembukaan",
    visualType: "objective",
    durationSec: 11,
    screenText:
      "Setelah belajar, kamu dapat menjelaskan arti pembagian pecahan dengan bilangan asli, menyelesaikan soal, dan memeriksa hasilnya.",
    narrationText:
      "Tujuan belajar kita hari ini: setelah belajar, kamu dapat menjelaskan arti pembagian pecahan dengan bilangan asli, menyelesaikan soal secara tepat, dan memeriksa hasilnya dengan perkalian.",
    teacherNote: "Murid menyampaikan pengalaman membagi sesuatu sama banyak di rumah atau kelas.",
    captions: [
      { startRatio: 0, endRatio: 0.5, text: "Tujuan: menjelaskan arti pembagian pecahan dengan bilangan asli dan menyelesaikan soal." },
      { startRatio: 0.5, endRatio: 1, text: "Bukti belajar: model atau gambar pecahan, langkah hitung, dan jawaban tepat." },
    ],
  },
  {
    id: "H05",
    code: "H05",
    title: "Pemantik: Berbagi Kue Tart",
    section: "Materi Inti",
    visualType: "spark_cake",
    durationSec: 13,
    screenText:
      "Tiga perempat bagian kue tart akan dibagikan sama banyak kepada dua anak. Berapa bagian kue yang diterima setiap anak?",
    narrationText:
      "Ayo kita amati cerita pemantik berikut. Ada tiga perempat bagian kue tart yang akan dibagikan sama banyak kepada dua anak. Menurutmu, berapa bagian kue tart yang diterima setiap anak? Kita cari dengan membagi bagian yang tersedia sama banyak.",
    teacherNote: "Guru menampung prediksi murid tanpa langsung memberi rumus.",
    captions: [
      { startRatio: 0, endRatio: 0.45, text: "3/4 bagian kue (tiga potong 1/4) dibagikan sama banyak kepada 2 anak." },
      { startRatio: 0.45, endRatio: 0.75, text: "Berapa bagian kue yang diterima setiap anak?" },
      { startRatio: 0.75, endRatio: 1, text: "Umpan balik: Kita cari dengan membagi bagian yang tersedia sama banyak." },
    ],
  },
  {
    id: "H06",
    code: "H06",
    title: "Makna Pembagian Pecahan",
    section: "Materi Inti",
    visualType: "ribbon_concept",
    durationSec: 16,
    screenText:
      "3/4 ÷ 2 artinya 3/4 dibagikan menjadi 2 bagian sama besar. Setiap kelompok memperoleh 3/8 dari satu keseluruhan.",
    narrationText:
      "Tiga perempat dibagi dua artinya tiga perempat dibagikan menjadi dua bagian sama besar. Perhatikan pita utuh yang dibagi empat bagian, tiga bagian diarsir. Lalu setiap potongan seperempat kita belah menjadi dua bagian sama besar menjadi seperdelapan. Jadi, setiap anak menerima tiga perdelapan bagian.",
    teacherNote: "Jika murid keliru: bagikan setiap satu dari tiga potongan 1/4 menjadi dua bagian sama besar.",
    captions: [
      { startRatio: 0, endRatio: 0.3, text: "Pita utuh dibagi 4 bagian sama besar; 3 bagian diarsir (3/4)." },
      { startRatio: 0.3, endRatio: 0.68, text: "Setiap potongan 1/4 dibagi rata menjadi 2 bagian (masing-masing 1/8)." },
      { startRatio: 0.68, endRatio: 1, text: "Setiap kelompok memperoleh 3 potongan 1/8, yaitu 3/8 dari keseluruhan." },
    ],
  },
  {
    id: "H07",
    code: "H07",
    title: "Prosedur Langkah Hitung",
    section: "Materi Inti",
    visualType: "calculation_steps",
    durationSec: 15,
    screenText:
      "Untuk membagi pecahan dengan bilangan asli, pembilang tetap dan penyebut dikalikan dengan bilangan pembagi: 3/4 ÷ 2 = 3/(4 × 2) = 3/8.",
    narrationText:
      "Sekarang kita hubungkan gambar tadi dengan langkah hitung. Langkah satu: pembilang tetap, yaitu tiga. Langkah dua: penyebut empat dikalikan bilangan pembagi dua, menjadi delapan. Langkah tiga: hasilnya tiga perdelapan. Ingat, jangan membagi pembilang dengan dua!",
    teacherNote: "Tekankan Langkah 1 (pembilang tetap), Langkah 2 (penyebut × pembagi), Langkah 3 (hasil 3/8).",
    captions: [
      { startRatio: 0, endRatio: 0.3, text: "Langkah 1: Pembilang tetap = 3 (jangan dibagi dengan 2)." },
      { startRatio: 0.3, endRatio: 0.65, text: "Langkah 2: Penyebut dikalikan bilangan pembagi = 4 × 2 = 8." },
      { startRatio: 0.65, endRatio: 1, text: "Langkah 3: Hasilnya 3/4 ÷ 2 = 3/(4 × 2) = 3/8." },
    ],
  },
  {
    id: "H08",
    code: "H08",
    title: "Mengenali Kesalahan Umum",
    section: "Materi Inti",
    visualType: "common_mistake",
    durationSec: 14,
    screenText:
      "Bandingkan penyelesaian: A. 3/4 ÷ 2 = 3/8 atau B. 3/4 ÷ 2 = 1/4. Manakah yang sesuai dengan model pita?",
    narrationText:
      "Mari kita bandingkan dua cara penyelesaian berikut. Pilihan A: tiga perempat dibagi dua sama dengan tiga perdelapan. Pilihan B: tiga perempat dibagi dua sama dengan seperempat. Berdasarkan model pita, pilihan A lah yang tepat karena setiap kelompok mendapat setengah dari tiga perempat.",
    teacherNote: "Kunci: A. Perhatikan bahwa 3/4 dibagi dua kelompok sama besar; masing-masing mendapat 3/8.",
    captions: [
      { startRatio: 0, endRatio: 0.4, text: "Bandingkan: A. 3/4 ÷ 2 = 3/8   vs   B. 3/4 ÷ 2 = 1/4." },
      { startRatio: 0.4, endRatio: 1, text: "Sesuai model pita, setiap kelompok mendapat 3/8 (Pilihan A tepat)." },
    ],
    quiz: {
      type: "multiple_choice",
      prompt: "Bandingkan penyelesaian berikut. Manakah yang sesuai dengan model pita?",
      options: [
        { id: "A", label: "A. 3/4 ÷ 2 = 3/8", isCorrect: true },
        { id: "B", label: "B. 3/4 ÷ 2 = 1/4", isCorrect: false },
      ],
      correctAnswerText: "A. 3/4 ÷ 2 = 3/8",
      feedbackCorrect:
        "Tepat! Sesuai model pita, 3/4 dibagi menjadi dua kelompok sama besar menghasilkan 3/8 untuk setiap kelompok.",
      feedbackWrong:
        "Perhatikan bahwa 3/4 dibagi menjadi dua kelompok sama besar; setiap kelompok mendapat setengah dari 3/4, yaitu 3/8.",
      reviewSceneId: "H06",
      reviewLabel: "Lihat Model H06",
    },
  },
  {
    id: "H09",
    code: "H09",
    title: "Penerapan: Sirup dalam Dua Botol",
    section: "Materi Inti",
    visualType: "syrup_application",
    durationSec: 15,
    screenText:
      "Ibu memiliki 5/6 liter sirup. Sirup itu dituangkan sama banyak ke dalam 2 botol. Berapa liter sirup dalam setiap botol?",
    narrationText:
      "Ayo kita terapkan pada soal cerita. Ibu memiliki lima perenam liter sirup yang dituangkan sama banyak ke dalam dua botol. Pembilang lima tetap, penyebut enam dikalikan dua menjadi dua belas. Jadi, setiap botol berisi lima perdua belas liter sirup.",
    teacherNote: "Murid menuliskan 5/6 ÷ 2 = 5/12 dan menggambar model pembagian.",
    captions: [
      { startRatio: 0, endRatio: 0.35, text: "Ibu memiliki 5/6 liter sirup, dituangkan sama banyak ke 2 botol." },
      { startRatio: 0.35, endRatio: 0.7, text: "Hitung: 5/6 ÷ 2 = 5 / (6 × 2)." },
      { startRatio: 0.7, endRatio: 1, text: "Setiap botol berisi 5/12 liter sirup." },
    ],
  },
  {
    id: "H10",
    code: "H10",
    title: "Rangkuman & Periksa dengan Perkalian",
    section: "Materi Inti",
    visualType: "summary_check",
    durationSec: 15,
    screenText:
      "Membagi pecahan dengan bilangan asli: pembilang tetap, penyebut dikalikan bilangan pembagi. Contoh: 3/4 ÷ 2 = 3/8. Periksa hasil: 3/8 × 2 = 3/4.",
    narrationText:
      "Mari kita rangkum bersama. Membagi pecahan dengan bilangan asli berarti membagi pecahan itu menjadi sejumlah kelompok sama besar. Caranya: pembilang tetap, penyebut dikalikan bilangan pembagi. Kita juga bisa memeriksa hasil dengan perkalian: tiga perdelapan dikali dua sama dengan tiga perempat!",
    teacherNote: "Tekankan bahwa perkalian dapat digunakan untuk memeriksa kebenaran hasil pembagian.",
    captions: [
      { startRatio: 0, endRatio: 0.45, text: "Rumus umum: a/b ÷ n = a / (b × n), untuk n bilangan asli bukan nol." },
      { startRatio: 0.45, endRatio: 1, text: "Periksa hasil pembagian dengan perkalian: 3/8 × 2 = 6/8 = 3/4." },
    ],
  },
  {
    id: "H11",
    code: "H11",
    title: "Kuis 1: Pilihan Tunggal",
    section: "Kuis",
    visualType: "quiz_1",
    durationSec: 13,
    screenText: "Hasil dari 2/3 pizza ÷ 2 adalah ... (A. 2/5 | B. 1/3 | C. 2/6)",
    narrationText:
      "Waktunya kuis nomor satu! Hasil dari dua pertiga pizza dibagi dua adalah... Kalikan penyebut tiga dengan dua menjadi dua perenam, lalu sederhanakan menjadi satu pertiga. Jawaban paling sederhana adalah B, satu pertiga!",
    teacherNote: "Kunci: B (1/3) paling sederhana, dan C (2/6) setara.",
    captions: [
      { startRatio: 0, endRatio: 0.4, text: "Soal 1: Hasil dari 2/3 pizza ÷ 2 adalah ... (A. 2/5, B. 1/3, C. 2/6)." },
      { startRatio: 0.4, endRatio: 1, text: "2/3 ÷ 2 = 2/(3 × 2) = 2/6 = 1/3. Jawaban paling sederhana: B (1/3)." },
    ],
    quiz: {
      type: "multiple_choice",
      prompt: "Hasil dari 2/3 pizza dibagi 2 adalah ...",
      options: [
        { id: "A", label: "A. 2/5", isCorrect: false },
        { id: "B", label: "B. 1/3", isCorrect: true },
        { id: "C", label: "C. 2/6", isCorrect: true, isEquivalent: true },
      ],
      correctAnswerText: "B. 1/3 (setara dengan C. 2/6)",
      feedbackCorrect:
        "Tepat! 2/3 dibagi dua menjadi 1/3 untuk setiap bagian (2/6 disederhanakan menjadi 1/3).",
      feedbackWrong:
        "Kurang tepat. Kalikan penyebut 3 dengan 2 sehingga 2/6, lalu sederhanakan menjadi 1/3.",
      reviewSceneId: "H07",
      reviewLabel: "Pelajari H07",
    },
  },
  {
    id: "H12",
    code: "H12",
    title: "Kuis 2: Benar atau Salah",
    section: "Kuis",
    visualType: "quiz_2",
    durationSec: 13,
    screenText:
      "Untuk menghitung 3/5 semangka ÷ 3, pembilang 3 dibagi 3 dan penyebut tetap 5 sehingga hasilnya 1/5.",
    narrationText:
      "Kuis nomor dua, Benar atau Salah? Untuk menghitung tiga perlima semangka dibagi tiga, pembilang tiga dibagi tiga dan penyebut tetap lima sehingga hasilnya seperlima. Pernyataan ini benar! Karena tiga potongan semangka seperlima dibagikan ke tiga anak sama banyak.",
    teacherNote: "Kunci: Benar. Tiga potongan semangka 1/5 dibagi 3 anak menghasilkan 1/5 tiap anak.",
    captions: [
      { startRatio: 0, endRatio: 0.5, text: "Soal 2: 3/5 semangka ÷ 3 -> pembilang 3 dibagi 3, penyebut tetap 5 = 1/5." },
      { startRatio: 0.5, endRatio: 1, text: "Kunci: Benar! Tiga potongan semangka 1/5 dibagi 3 anak = 1/5 per anak." },
    ],
    quiz: {
      type: "true_false",
      prompt:
        "Untuk menghitung 3/5 semangka dibagi 3, pembilang 3 dibagi 3 dan penyebut tetap 5 sehingga hasilnya 1/5.",
      options: [
        { id: "Benar", label: "Benar", isCorrect: true },
        { id: "Salah", label: "Salah", isCorrect: false },
      ],
      correctAnswerText: "Benar",
      feedbackCorrect:
        "Tepat! 3/5 dibagi menjadi tiga bagian sama besar, setiap bagian adalah 1/5 (setara dengan 3/15 = 1/5).",
      feedbackWrong:
        "Kurang tepat. Gunakan model tiga potongan seperlima yang dibagikan kepada tiga kelompok: tiap kelompok mendapat 1/5.",
      reviewSceneId: "H06",
      reviewLabel: "Pelajari H06–H07",
    },
  },
  {
    id: "H13",
    code: "H13",
    title: "Kuis 3: Isian Singkat",
    section: "Kuis",
    visualType: "quiz_3",
    durationSec: 13,
    screenText: "Lengkapi: 4/7 kue tart ÷ 2 = ...",
    narrationText:
      "Kuis nomor tiga! Lengkapi soal berikut: empat pertujuh kue tart dibagi dua sama dengan berapa? Empat potongan kue sepertujuh dibagi dua kelompok sama banyak menghasilkan dua pertujuh, atau empat perempat belas yang disederhanakan menjadi dua pertujuh.",
    teacherNote: "Kunci: 2/7. Murid diminta menuliskan langkah atau membuat gambar pendukung.",
    captions: [
      { startRatio: 0, endRatio: 0.45, text: "Soal 3: Lengkapi 4/7 kue tart ÷ 2 = ..." },
      { startRatio: 0.45, endRatio: 1, text: "4/7 dibagi dua sama banyak menghasilkan 2/7 (atau 4/14 = 2/7)." },
    ],
    quiz: {
      type: "short_answer",
      prompt: "Lengkapi: 4/7 kue tart ÷ 2 = ...",
      correctAnswerText: "2/7",
      feedbackCorrect:
        "Tepat! 4/7 dibagi dua sama banyak menghasilkan 2/7 (pembilang 4 ÷ 2 = 2, penyebut tetap 7; atau 4/(7×2) = 4/14 = 2/7).",
      feedbackWrong:
        "Kurang tepat. Ingat, 4 potongan 1/7 dibagi 2 kelompok menghasilkan 2/7, atau 4/(7 × 2) = 4/14 = 2/7.",
      reviewSceneId: "H07",
      reviewLabel: "Pelajari H07",
    },
  },
  {
    id: "H14",
    code: "H14",
    title: "Refleksi Pemahaman",
    section: "Penutup",
    visualType: "reflection",
    durationSec: 13,
    screenText:
      "Apa yang kamu pahami tentang membagi pecahan dengan bilangan asli? Uji dirimu: 3/5 ÷ 2 = 3/10.",
    narrationText:
      "Sekarang mari berefleksi sejenak. Bagian mana yang sudah kamu pahami, atau mana yang masih perlu dilatih: makna pembagian, langkah hitung, atau menyederhanakan hasil? Coba periksa contoh ini: tiga perlima dibagi dua sama dengan tiga persepuluh.",
    teacherNote: "Murid menyelesaikan contoh 3/5 ÷ 2 = 3/10 dan guru mencatat kebutuhan bantuan.",
    captions: [
      { startRatio: 0, endRatio: 0.5, text: "Refleksi: makna pembagian, langkah hitung, atau menyederhanakan hasil?" },
      { startRatio: 0.5, endRatio: 1, text: "Latihan refleksi: 3/5 ÷ 2 = 3 / (5 × 2) = 3/10." },
    ],
  },
  {
    id: "H15",
    code: "H15",
    title: "Referensi & Sumber Ajar",
    section: "Penutup",
    visualType: "references",
    durationSec: 10,
    screenText:
      "Buku Matematika Kelas VI SD, Modul Ajar SDN Candibinangun 1 (Misbahul Khoir, S.Pd.), serta aset model pita pecahan dan benda konkret.",
    narrationText:
      "Materi pembelajaran ini disusun berdasarkan Buku Matematika Kelas enam Sekolah Dasar serta bahan ajar guru oleh Bapak Misbahul Khoir di SDN Candibinangun satu.",
    teacherNote: "Cantumkan buku Matematika kelas VI, modul ajar, dan sumber gambar/aset.",
    captions: [
      { startRatio: 0, endRatio: 0.5, text: "Buku Matematika Kelas VI SD & Modul Ajar SDN Candibinangun 1." },
      { startRatio: 0.5, endRatio: 1, text: "Pengembang: Misbahul Khoir, S.Pd. · Model Pita Pecahan & Benda Konkret." },
    ],
  },
  {
    id: "H16",
    code: "H16",
    title: "Selesai & Apresiasi",
    section: "Penutup",
    visualType: "complete",
    durationSec: 11,
    screenText:
      "Hebat! Kamu telah belajar membagi pecahan dengan bilangan asli. Dengan memahami makna membagi sama banyak dan mengingat langkahnya, kamu akan lebih mudah menyelesaikan soal perkalian dan pembagian pecahan. Terus berlatih!",
    narrationText:
      "Hebat! Kamu telah selesai belajar membagi pecahan dengan bilangan asli. Dengan memahami makna membagi sama banyak dan mengingat langkahnya, kamu akan lebih mudah menyelesaikan soal perkalian dan pembagian pecahan. Terus berlatih ya!",
    teacherNote: "Murid dapat kembali ke Menu (H02) atau mengulangi Materi (H05).",
    captions: [
      { startRatio: 0, endRatio: 0.5, text: "Hebat! Kamu telah menguasai pembagian pecahan dengan bilangan asli." },
      { startRatio: 0.5, endRatio: 1, text: "Pahami makna membagi sama banyak dan terus berlatih!" },
    ],
  },
];

export const TOTAL_DURATION_SEC = STORYBOARD_SCENES.reduce(
  (acc, scene) => acc + scene.durationSec,
  0
);
