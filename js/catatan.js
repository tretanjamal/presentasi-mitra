/* Naskah pembicara dan target waktu per slide (detik).
   Tampil di jendela pembicara (tombol S) dan di naskah-pembicara.html.
   {TANDA} di awal paragraf = tekan → / klik pada saat itu.
   "cek" = bagian yang perlu Bapak periksa sebelum tampil (hanya terlihat oleh Bapak). */
window.CATATAN = {
  's-cover': {
    target: 10,
    say: [
      'Good morning, everyone. My name is Jamaluddin. Today I will share my MITRA action plan: The Secret of the Golden Harvest.'
    ]
  },
  's-about': {
    target: 50,
    say: [
      'I teach English at UPTD SMPN 2 Robatal, in Sampang, Madura.',
      'My class is Grade Eight, Fase D, with thirteen students, and this lesson is one meeting of eighty minutes.',
      'My students are very different readers. Some are beginning readers; others read fluently. At home they speak Madurese and Indonesian, so English is a new language for them. Some students need extra support with reading, vision or attention.',
      'Most families are farmers, so rice fields and long dry seasons are part of their daily life. We share devices: a computer lab and an interactive board, so students work in pairs.'
    ],
    cek: 'Pastikan deskripsi murid sesuai kelas Bapak. Titik Robatal di peta Madura hanya perkiraan.'
  },
  's-lesson': {
    target: 120,
    say: [
      'My lesson is about narrative text. The story is The Secret of the Golden Harvest, a local fantasy story set in Robatal and in our own school library.',
      'My learning objective is: by the end of this activity, students will be able to analyze the characters, setting, and plot of a narrative text by completing story-based missions in an educational adventure game. I wrote this objective myself, before I used AI.',
      'It has four parts: characters and their traits with evidence; the setting; the plot, from orientation to complication and resolution; and inference, which means feelings and reasons that are not written directly.',
      'The lesson takes one meeting of eighty minutes; half of it is play. We start with a picture of a dry rice field and ask: what happens to farmers when there is no rain?',
      '{VOCABULARY} Then eight picture words. Students write the Madurese word on each card, and the matching is also my initial check.',
      '{GAME START} After a short tutorial, each student creates a hero and chooses a level once.',
      '{PLAY} Then forty minutes of play, from the Prologue to the Epilogue. After Chapter 3, Teacher Time stops everyone, and I link the plot to growing rice.',
      '{MISSION MIRROR} After the game, students reflect privately with the Mission Mirror card.',
      '{WORKSHEET} Each student completes the same Story Detective Worksheet. In practice, students also filled it in while they played the game.',
      '{CLOSING} We close with one question: Is the King Crow really a bad character?'
    ],
    cek: 'Tiap → memilih kegiatan berikutnya di garis waktu 80 menit (7 kegiatan). Foto di kegiatan "Play the game" bergeser sendiri; bisa juga digeser dengan tetikus. Bagian garis waktu juga bisa diklik.'
  },
  's-ai': {
    target: 120,
    say: [
      'Why did I use AI this way? My rule is simple: AI drafts, I decide.',
      'I used Claude to draft the lesson plan, the three leveled texts, the scaffolds, and the code and text of the game. ChatGPT helped with illustrations, Meshy with 3D models, Suno with music, and Google Flow with two short videos.',
      '{FLIP 1} Here are some of my prompts and what I changed. First, I asked for a lesson for students in a farming village in Madura. I changed the setting to Robatal and our school, so the story feels familiar.',
      '{FLIP 2} Second, when the AI differentiated the text, it reused a story from another game. I asked for a new story, Nadia and the King Crow, and I chose neutral group names: Explorers, Trackers and Guardians.',
      '{FLIP 3} Third, I built the game myself with AI tools. Students choose their level once, a Teacher Time checkpoint follows Chapter 3, and everything fits in forty minutes.',
      '{FLIP 4} Fourth, I made the Mission Mirror private, on a folded card, and I put it before the worksheet so I can help students right away.',
      'This helps my students: the story feels like home, everyone works on the same objective with different support, and practice feels like play, with no timer and no game over. And before anything reached my students, I checked facts, culture, gender, age, fairness and accessibility.'
    ]
  },
  's-plan': {
    target: 120,
    say: [
      'This is my action plan, drawn as a story mountain.',
      'The problem: I have thirteen students, and one text cannot fit them all. Their reading levels range from beginning to fluent. English is a new language for them; at home they speak Madurese and Indonesian. And many can name the events in a story, but not the feelings and reasons the writer does not state.',
      '{GOAL} The goal: every student analyzes characters, setting and plot, and makes inferences. Success means at least eight of twelve points on the same worksheet: BSH or SB. Groups only change the support; any group can reach SB.',
      '{AI STRATEGY} My AI strategy keeps a human in the loop: design with backward design, differentiate into three leveled texts, gamify with an educational adventure game, and check every output.',
      '{IMPLEMENTATION} I implemented it in one meeting of eighty minutes. The same retelling task looks different for Explorers, Trackers and Guardians. Students chose their level once, shared devices in pairs, and the whole class paused together at Teacher Time.',
      '{EVIDENCE} And here is the evidence from my class. For characters, a pair chose "sad" for Bayu, and the game confirmed it with the story evidence. For setting, a Guardian found the three phrases that tell where. For plot, students built the Story Mountain. For inference, a student saw that the villagers were worried and sad.',
      'Every student chose a level, retold the story, wrote the same worksheet, and shared answers at the end. My main evidence is that worksheet, scored with one twelve-point rubric for everyone.',
      '{CLASS RECORD} Here is my class record from the lesson on 26 November. Twelve of thirteen students reached the success criterion, with a class average of 8.3 out of 12. Two students reached SB, ten reached BSH, and one student is still at MB. That student gets extra support in the follow-up retelling lesson.'
    ],
    cek: 'Hasil (MB 1, BSH 10, SB 2) diambil dari js/hasil.js. Kalimat "That student gets extra support in the follow-up retelling lesson" adalah usulan; ganti bila tindak lanjut Bapak untuk murid MB berbeda. Ubin emas = rekap kelas hasil pindaian (nama murid dan tanda tangan disamarkan karena presentasi terbit publik; versi asli ada di rubrik-penilaian/). Di langkah Evidence, klik foto untuk memperbesar (← → pindah foto, Esc tutup).'
  },
  's-clip': {
    target: 75,
    say: [
      'Now let me show you one minute from my teaching video. I will tell you what is happening.',
      '{PLAY} (Clip plays for 60 seconds. Read the highlighted line; on green lines, pause and let the students be heard.)',
      'The full video is on YouTube at the link on the slide.'
    ],
    cek: 'Klip memadukan kelas (video tanpa narator) dan dunia 3D gim. Saat murid berbicara bahasa Inggris atau tertawa, suara asli dikeraskan: baris hijau dalam kurung = JEDA, biarkan murid terdengar. Di adegan lain suara kelas pelan dan musik gim terdengar, jadi Bapak menarasikan baris yang disorot. Di Zoom centang "Share sound". Kalimat narasi bisa diubah di js/narasi-klip.js (video tidak perlu dibuat ulang).'
  },
  's-reflect': {
    target: 80,
    say: [
      'Let me end with my reflection. What worked? First, active reading: students walked inside the story, made choices and found evidence. Second, support without labels: three levels, one objective, and one worksheet for all. Twelve of thirteen students reached the success criterion. Third, the home language was a bridge: Madurese and Indonesian first, then English.',
      '{CHANGE} What would I change? I would give more time to retell the story, offer an oral option for students who are not ready to write, and use a rotation so every pair gets fair time on the devices.',
      '{NEXT STEP} My next steps: I will give the student at MB extra help in a follow-up retelling lesson, share the game and the lesson plan with my MGMP colleagues, and reuse this workflow for a new text type, with the same human-in-the-loop checks.',
      'A story about Robatal reminded my students, and me, to listen before we judge, and to share fairly.'
    ],
    cek: 'Refleksi sudah dirapikan (3 Des 2026). Lencana hasil di kartu "What worked" dibaca dari js/hasil.js. Poin "Fair device time" berasal dari pengamatan video; ganti bila pengalaman Bapak berbeda.'
  },
  's-end': {
    target: 15,
    say: [
      'Thank you very much. Mator sakalangkong. This presentation and the game are online at the links on the screen. You can also find my CV, my other learning games at yukmain.id, and the work of the Sampang teachers I trained at yukmain.id/taneyan. I am happy to answer your questions.'
    ],
    cek: '"Mator Sakalangkong" = terima kasih dalam bahasa Madura. Tautan di slide ini bisa diklik dan terbuka di tab baru. Tombol "Play the game live" membuka gim di atas slide bila ada pertanyaan tentang gim.'
  }
};
