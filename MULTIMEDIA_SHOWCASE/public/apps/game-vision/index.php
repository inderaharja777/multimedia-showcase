<?php
session_start();

// =========================================================================
// 1. DAFTAR TARGET OBJEK GAME (Kata kunci AI & Label Bahasa Indonesia)
// =========================================================================
$daftar_target = [
    'cat'                => 'Kucing',
    'dog'                => 'Anjing',
    'banana'             => 'Pisang',
    'sports car'         => 'Mobil Balap / Mobil',
    'coffee mug'         => 'Cangkir Kopi',
    'laptop'             => 'Laptop / Komputer',
    'acoustic guitar'    => 'Gitar',
    'cellular telephone' => 'Handphone / HP',
    'water bottle'       => 'Botol Minum'
];

// Logika Acak Target: Jika tombol "Ganti Misi" diklik ATAU target belum ada di session
if (isset($_GET['reset']) || !isset($_SESSION['target_key'])) {
    $random_key = array_rand($daftar_target);
    $_SESSION['target_key']   = $random_key;
    $_SESSION['target_label'] = $daftar_target[$random_key];

    // Redirect sederhana untuk membersihkan query string ?reset=1
    if (isset($_GET['reset'])) {
        header("Location: index.php");
        exit;
    }
}

$target_key   = $_SESSION['target_key'];   // Keyword Bahasa Inggris untuk AI
$target_label = $_SESSION['target_label']; // Label Tampilan Bahasa Indonesia

$message = "";
$status  = "";

// =========================================================================
// 2. LOGIKA VALIDASI GAME PADA BACKEND PHP
// =========================================================================
if ($_SERVER['REQUEST_METHOD'] === 'POST' && is_string($_POST['ai_label'] ?? null)) {
    $detected_label = strtolower(trim($_POST['ai_label']));
    $confidence     = filter_var($_POST['ai_confidence'] ?? null, FILTER_VALIDATE_INT, [
        'options' => ['min_range' => 0, 'max_range' => 100],
    ]);
    $confidence     = $confidence === false ? 0 : $confidence;

    if (!empty($detected_label)) {
        // Pengecekan kecocokan keyword target pada hasil AI
        if (strpos($detected_label, $target_key) !== false || strpos($detected_label, explode(' ', $target_key)[0]) !== false) {
            $status  = "success";
            $message = "🎉 BERHASIL! AI mendeteksi '" . strtoupper($detected_label) . "' dengan keyakinan " . $confidence . "%!";

            // Otomatis acak target baru untuk ronde berikutnya setelah berhasil
            $random_key = array_rand($daftar_target);
            $_SESSION['target_key']   = $random_key;
            $_SESSION['target_label'] = $daftar_target[$random_key];
        } else {
            $status  = "danger";
            $message = "❌ SALAH! Gambar terdeteksi sebagai '" . strtoupper($detected_label) . "', padahal targetnya adalah '" . strtoupper($target_label) . "'. Coba lagi!";
        }
    } else {
        $status  = "warning";
        $message = "AI tidak menemukan objek yang dikenali pada gambar.";
    }
}
?>

<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Game AI Vision Multi-Target - PHP & TF.js</title>
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@picocss/pico@1/css/pico.min.css">

    <!-- Pustaka AI TensorFlow.js & MobileNet -->
    <script src="https://cdn.jsdelivr.net/npm/@tensorflow/tfjs"></script>
    <script src="https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet"></script>

    <style>
        body { padding: 20px; max-width: 650px; margin: auto; }
        .target-box { background: #1a2332; padding: 20px; border-radius: 8px; text-align: center; margin-bottom: 20px; border-top: 4px solid #3b82f6; }
        #preview { max-height: 250px; display: none; margin: 15px auto; border-radius: 8px; }
        .result-card { padding: 15px; border-radius: 8px; margin-top: 15px; text-align: center; }
        .success { background-color: #14532d; color: #f0fdf4; }
        .danger { background-color: #7f1d1d; color: #fef2f2; }
        .warning { background-color: #713f12; color: #fefce8; }
        #loading_status { font-weight: bold; color: #eab308; display: none; }
        .btn-reset { background-color: #374151; border: none; padding: 6px 12px; font-size: 0.85em; width: auto; margin-top: 10px; display: inline-block; }
    </style>
</head>
<body>

    <main class="container">
        <h2>🎮 Game Vision AI Multi-Target</h2>
        <p><small>Praktikum Minggu ke-5: Client-Side AI + PHP State Management</small></p>

        <!-- Box Target Misi Acak -->
        <div class="target-box">
            <h3 style="margin-bottom: 5px;">Misi Saat Ini:</h3>
            <p style="font-size: 1.5em; font-weight: bold; color: #60a5fa; margin-bottom: 5px;">
                🎯 <?php echo strtoupper($target_label); ?>
            </p>
            <p><small>(Keyword AI: <code><?php echo $target_key; ?></code>)</small></p>

            <a href="index.php?reset=1" class="btn-reset">🔀 Ganti Misi Acak</a>
        </div>

        <!-- Form Upload -->
        <form id="game_form" action="" method="POST">
            <label for="image_input">Unggah Foto Objek Target:</label>
            <input type="file" id="image_input" accept="image/*" onchange="processImage(event)" required>

            <img id="preview" alt="Pratinjau gambar">

            <p id="model_status" role="status">Memuat model pengenalan gambar…</p>
            <p id="loading_status">⌛ AI sedang membaca gambar...</p>

            <input type="hidden" name="ai_label" id="ai_label">
            <input type="hidden" name="ai_confidence" id="ai_confidence">

            <button type="submit" id="submit_btn" disabled>Periksa dengan AI 🚀</button>
        </form>

        <!-- Alert Hasil -->
        <?php if (!empty($message)): ?>
            <div class="result-card <?php echo $status; ?>">
                <h4>Hasil Evaluasi:</h4>
                <p><?php echo htmlspecialchars($message, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8'); ?></p>
            </div>
        <?php endif; ?>
    </main>

    <script>
        let model = null;

        const modelStatus = document.getElementById("model_status");
        const imageInput = document.getElementById("image_input");
        imageInput.disabled = true;
        async function loadModel() {
            try {
                model = await window.mobilenet.load();
                modelStatus.hidden = true;
                imageInput.disabled = false;
            } catch {
                modelStatus.textContent = "Model MobileNet tidak dapat dimuat. Periksa sambungan lalu muat ulang halaman.";
            }
        }
        loadModel();

        async function processImage(event) {
            const file = event.target.files[0];
            if (!file) return;

            const preview = document.getElementById('preview');
            const loading = document.getElementById('loading_status');
            const submitBtn = document.getElementById('submit_btn');

            if (!model) return;

            const imageUrl = URL.createObjectURL(file);
            imageInput.disabled = true;
            submitBtn.disabled = true;
            modelStatus.hidden = true;
            loading.style.display = 'block';
            try {
                preview.src = imageUrl;
                await preview.decode();
                preview.style.display = 'block';
                const [topPrediction] = await model.classify(preview);
                if (!topPrediction) throw new Error("Tidak ada prediksi");
                document.getElementById('ai_label').value = topPrediction.className;
                document.getElementById('ai_confidence').value = Math.round(topPrediction.probability * 100);
                submitBtn.disabled = false;
            } catch {
                modelStatus.textContent = "Gambar tidak dapat diperiksa. Pilih gambar lain.";
                modelStatus.hidden = false;
            } finally {
                URL.revokeObjectURL(imageUrl);
                loading.style.display = 'none';
                imageInput.disabled = false;
            }
        }
    </script>
</body>
</html>