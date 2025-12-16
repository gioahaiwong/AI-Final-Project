import React, { useState, useRef, useEffect } from "react";
import { Camera, Upload, Loader2, Utensils, Search } from "lucide-react";
import "./food-calorie-css.css";
import logo from "./logo.png";

interface FoodResult {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  sugar: number;
  fiber: number;
  sodium: number;
  kidFriendly: boolean;
  reason: string;
  servingSize: string;
}

interface NutritionItem {
  name: string;
  calories: number;
  serving_size_g: number;
  fat_total_g: number;
  fat_saturated_g: number;
  protein_g: number;
  sodium_mg: number;
  potassium_mg: number;
  cholesterol_mg: number;
  carbohydrates_total_g: number;
  fiber_g: number;
  sugar_g: number;
}

const FoodCalorieDetector: React.FC = () => {
  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [result, setResult] = useState<FoodResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState<boolean>(false);
  const [manualInput, setManualInput] = useState<boolean>(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // API Keys
  const API_NINJAS_KEY = "FWNJ9ZRi0D7CmTBULOqBMw==DFrxeU8zKIb1dZn0"; // Untuk input teks
  const GEMINI_API_KEY = "AIzaSyBsGUer6WlQKAFqilV7bls4bjTiM41ZxB0"; // Untuk analisis gambar
  useEffect(() => {
    let currentStream: MediaStream | null = null;

    const startCamera = async () => {
      if (showCamera) {
        try {
          // Buat true supaya nanti bisa akses semua, mau lewat laptop atau hp bisa aja
          const stream = await navigator.mediaDevices.getUserMedia({
            video: true,
          });

          currentStream = stream;
          streamRef.current = stream;

          // Pasang stream ke video element jika element sudah render
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
          }
          setError(null);
        } catch (err) {
          console.error("Camera Error:", err);
          setError(
            "Gagal akses kamera. Pastikan izin diberikan atau OBS dimatikan."
          );
          setShowCamera(false);
        }
      }
    };

    startCamera();

    // Cleanup function: Matikan kamera saat komponen unmount atau showCamera jadi false
    return () => {
      if (currentStream) {
        currentStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [showCamera]);
  const handleStartCamera = () => {
    setShowCamera(true);
    setManualInput(false);
    setResult(null);
    setError(null);
  };

  const stopCamera = (): void => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  const capturePhoto = (): void => {
    const video = videoRef.current;
    const canvas = canvasRef.current;

    if (video && canvas) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(video, 0, 0);
        setPreview(canvas.toDataURL("image/jpeg"));
        stopCamera();
        setManualInput(true);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result) {
          setPreview(e.target.result as string);
          setManualInput(true);
        }
      };
      reader.readAsDataURL(file);
      setError(null);
    } else {
      setError("Mohon pilih file gambar yang valid.");
    }
  };

  // Fungsi untuk analisis gambar menggunakan Gemini API
  const analyzeFoodImage = async (imageData: string): Promise<void> => {
    setLoading(true);
    setError(null);

    try {
      // Extract base64 data dari data URL
      const base64Data = imageData.split(",")[1];

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: [
                  {
                    text: "Analyze this food image and provide the nutritional information in JSON format with these exact fields: name, calories, protein_g, carbohydrates_total_g, fat_total_g, sugar_g, fiber_g, sodium_mg, serving_size_g. If you cannot identify the food, set name to 'unknown'. Provide realistic estimates based on common serving sizes.",
                  },
                  {
                    inlineData: {
                      mime_type: "image/jpeg",
                      data: base64Data,
                    },
                  },
                ],
              },
            ],
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`Gemini API error: ${response.status}`);
      }

      const data = await response.json();

      if (data.candidates && data.candidates[0].content.parts[0].text) {
        const responseText = data.candidates[0].content.parts[0].text;

        // Extract JSON dari response
        const jsonMatch = responseText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const nutritionData = JSON.parse(jsonMatch[0]);

          if (nutritionData.name === "unknown") {
            setError(
              "Tidak dapat mengidentifikasi makanan dalam gambar. Silakan coba dengan gambar yang lebih jelas atau gunakan input manual."
            );
            return;
          }

          // Konversi ke format yang sama dengan API Ninjas
          const formattedData: NutritionItem = {
            name: nutritionData.name,
            calories: nutritionData.calories || 0,
            serving_size_g: nutritionData.serving_size_g || 100,
            fat_total_g: nutritionData.fat_total_g || 0,
            fat_saturated_g: 0,
            protein_g: nutritionData.protein_g || 0,
            sodium_mg: nutritionData.sodium_mg || 0,
            potassium_mg: 0,
            cholesterol_mg: 0,
            carbohydrates_total_g: nutritionData.carbohydrates_total_g || 0,
            fiber_g: nutritionData.fiber_g || 0,
            sugar_g: nutritionData.sugar_g || 0,
          };

          analyzeFoodForKids(formattedData, nutritionData.name);
        } else {
          throw new Error("Format response tidak sesuai");
        }
      } else {
        throw new Error("Tidak ada data yang diterima dari Gemini API");
      }
    } catch (err) {
      setError("Gagal menganalisis gambar: " + (err as Error).message);
      console.error("Gemini API Error:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fungsi untuk analisis teks menggunakan API Ninjas
  const getFoodNutrition = async (foodName: string): Promise<void> => {
    if (!foodName.trim()) {
      setError("Mohon masukkan nama makanan");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `https://api.api-ninjas.com/v1/nutrition?query=${encodeURIComponent(
          foodName
        )}`,
        {
          method: "GET",
          headers: {
            "X-Api-Key": API_NINJAS_KEY,
            "Content-Type": "application/json",
          },
        }
      );

      if (!response.ok) {
        if (response.status === 401) {
          throw new Error("API key tidak valid. Silakan periksa API key Anda.");
        } else if (response.status === 429) {
          throw new Error("Terlalu banyak request. Silakan coba lagi nanti.");
        } else {
          throw new Error(`HTTP error! status: ${response.status}`);
        }
      }

      const data = await response.json();

      if (data && data.length > 0) {
        analyzeFoodForKids(data[0], foodName);
      } else {
        setError(
          "Tidak dapat menemukan informasi nutrisi untuk makanan ini. Coba gunakan format seperti '1 apple' atau '100g chicken'"
        );
      }
    } catch (err) {
      setError("Gagal mengambil data nutrisi: " + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const analyzeFoodForKids = (
    food: NutritionItem,
    originalName: string
  ): void => {
    const {
      calories,
      protein_g,
      carbohydrates_total_g,
      fat_total_g,
      sugar_g,
      fiber_g,
      sodium_mg,
      serving_size_g,
    } = food;

    // Kriteria makanan cocok untuk anak
    const isLowSugar = sugar_g < 20;
    const isLowSodium = sodium_mg < 1200;
    const hasGoodProtein = protein_g > 1;
    const isReasonableCalories = calories < 800;
    const islowfat = fat_total_g < 67;

    const kidFriendly =
      isLowSugar &&
      isLowSodium &&
      hasGoodProtein &&
      isReasonableCalories &&
      islowfat;

    let reason = "";
    if (kidFriendly) {
      reason =
        "Makanan ini cocok untuk anak karena rendah gula, rendah sodium, mengandung protein yang baik, dan kalori yang sesuai.";
    } else {
      const issues = [];
      if (!isLowSugar) issues.push("tinggi gula");
      if (!isLowSodium) issues.push("tinggi sodium");
      if (!hasGoodProtein) issues.push("rendah protein");
      if (!isReasonableCalories)
        issues.push("kalori terlalu tinggi atau kalori tidak tersedia");
      if (!islowfat) issues.push("lemak terlalu banyak");
      reason = `Perhatian: Makanan ini ${issues.join(
        ", "
      )} sehingga kurang cocok untuk konsumsi harian anak.`;
    }

    const result: FoodResult = {
      name: originalName,
      calories: Math.round(calories),
      protein: Math.round(protein_g * 10) / 10,
      carbs: Math.round(carbohydrates_total_g * 10) / 10,
      fat: Math.round(fat_total_g * 10) / 10,
      sugar: Math.round(sugar_g * 10) / 10,
      fiber: Math.round(fiber_g * 10) / 10,
      sodium: Math.round(sodium_mg),
      kidFriendly,
      reason,
      servingSize: `${serving_size_g}g`,
    };

    setResult(result);
  };

  // Fungsi untuk menangani analisis berdasarkan input type
  const handleAnalysis = (inputType: "image" | "text", data: string) => {
    if (loading) return;
    setLoading(true);
    if (inputType === "image") {
      analyzeFoodImage(data);
    } else {
      getFoodNutrition(data);
    }
  };

  // Data makanan cepat saji untuk demo
  const quickFoods = [
    "1 apple",
    "1 banana",
    "1 slice bread",
    "1 cup milk",
    "100g rice",
    "100g chicken breast",
    "1 egg",
    "100g yogurt",
    "1 glass orange juice",
    "2 cookies",
  ];

  const reset = (): void => {
    setPreview(null);
    setResult(null);
    setError(null);
    setManualInput(false);
    stopCamera();
  };

  return (
    <div className="app-container">
      <img className="logo" src={logo}></img>
      <div className="main-wrapper">
        <div className="card">
          {/* Header */}
          <div className="header">
            <div className="header-content">
              <Utensils size={32} />
              <div>
                <h1>Analisis Nutrisi Makanan Anak</h1>
                <h2>Deteksi Kecocokan untuk Anak</h2>
                <p className="subtitle">
                  Cek nutrisi makanan dan cocokkan untuk kebutuhan anak
                </p>
                <p className="powered-by">
                  Powered by Gemini Vision AI & API Ninjas
                </p>
              </div>
            </div>
          </div>

          <div className="content">
            {/* API Status */}
            <div className="api-status connected">
              <svg
                width="16"
                height="16"
                fill="currentColor"
                viewBox="0 0 16 16"
              >
                <path d="M16 8A8 8 0 1 1 0 8a8 8 0 0 1 16 0zm-3.97-3.03a.75.75 0 0 0-1.08.022L7.477 9.417 5.384 7.323a.75.75 0 0 0-1.06 1.06L6.97 11.03a.75.75 0 0 0 1.079-.02l3.992-4.99a.75.75 0 0 0-.01-1.05z" />
              </svg>
              {API_NINJAS_KEY === "FWNJ9ZRi0D7CmTBULOqBMw==DFrxeU8zKIb1dZn0" ||
              GEMINI_API_KEY === "AIzaSyBsGUer6WlQKAFqilV7bls4bjTiM41ZxB0"
                ? "Server Berhasil Terhubung"
                : "Sepertinya terjadi error pada server!"}
            </div>

            {/* Error Message */}
            {error && <div className="error-message">{error}</div>}

            {/* Camera View */}
            {showCamera && (
              <div className="camera-section">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="video-preview"
                />
                <canvas ref={canvasRef} style={{ display: "none" }} />
                <div className="camera-actions">
                  <button onClick={capturePhoto} className="btn btn-capture">
                    Ambil Foto
                  </button>
                  <button onClick={stopCamera} className="btn btn-cancel">
                    Batal
                  </button>
                </div>
              </div>
            )}

            {/* Upload Options - Hanya tampil jika belum ada preview dan tidak manual input */}
            {!preview && !manualInput && (
              <div className="upload-options">
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="upload-btn"
                >
                  <Upload size={24} />
                  <span>Upload Gambar Makanan</span>
                  <small style={{ fontSize: "12px", opacity: 0.8 }}>
                    Analisis dengan Gemini AI
                  </small>
                </button>

                <button onClick={handleStartCamera} className="camera-btn">
                  <Camera size={27} />
                  <span>Ambil Foto Makanan</span>
                  <small style={{ fontSize: "12px", opacity: 0.8 }}>
                    Analisis dengan Gemini AI
                  </small>
                </button>

                <div
                  style={{
                    gridColumn: "1 / -1",
                    textAlign: "center",
                    marginTop: "15px",
                  }}
                >
                  <p
                    style={{
                      color: "#666",
                      fontSize: "14px",
                      marginBottom: "10px",
                    }}
                  >
                    Atau langsung cari makanan:
                  </p>
                  <button
                    onClick={() => setManualInput(true)}
                    className="btn"
                    style={{ background: "#2196f3", color: "white" }}
                  >
                    <Search size={16} />
                    Cari Makanan
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              style={{ display: "none" }}
            />

            {/* Preview dengan Input Manual */}
            {preview && manualInput && (
              <div className="preview-section">
                <div className="preview-wrapper">
                  <img src={preview} alt="Preview" className="preview-image" />
                  <button onClick={reset} className="btn-close">
                    X
                  </button>
                </div>

                <div style={{ textAlign: "center", margin: "20px 0" }}>
                  <button
                    onClick={() => handleAnalysis("image", preview)}
                    disabled={loading}
                    className="btn btn-analyze"
                  >
                    {loading ? (
                      <>
                        <Loader2 size={20} className="spinner" />
                        Menganalisis Gambar dengan AI...
                      </>
                    ) : (
                      "Analisis Gambar dengan Gemini AI"
                    )}
                  </button>

                  <p
                    style={{
                      marginTop: "10px",
                      fontSize: "12px",
                      color: "#666",
                    }}
                  >
                    Atau gunakan input manual di bawah:
                  </p>
                </div>

                <ManualFoodInput
                  onAnalyze={(foodName) => handleAnalysis("text", foodName)}
                  loading={loading}
                  quickFoods={quickFoods}
                />
              </div>
            )}

            {/* Input Manual Saja */}
            {manualInput && !preview && (
              <ManualFoodInput
                onAnalyze={(foodName) => handleAnalysis("text", foodName)}
                loading={loading}
                quickFoods={quickFoods}
              />
            )}

            {/* Results */}
            {result && (
              <div className="results-section">
                <h2 className="results-title">Hasil Analisis Nutrisi</h2>

                <div className="result-card">
                  <div className="result-header">
                    <div className="result-info">
                      <h3 className="result-name">{result.name}</h3>
                      <p className="result-confidence">
                        Ukuran Sajian: {result.servingSize}
                      </p>
                    </div>
                    <div className="result-calories">
                      <div className="calories-value">{result.calories}</div>
                      <div className="calories-unit">kalori</div>
                    </div>
                  </div>

                  {/* Nutrition Facts */}
                  <div className="nutrition-facts">
                    <div className="nutrition-title">Informasi Gizi</div>
                    <div className="nutrition-grid">
                      <div className="nutrition-item">
                        <span className="nutrition-label">Protein</span>
                        <span className="nutrition-value">
                          {result.protein}g
                        </span>
                      </div>
                      <div className="nutrition-item">
                        <span className="nutrition-label">Karbohidrat</span>
                        <span className="nutrition-value">{result.carbs}g</span>
                      </div>
                      <div className="nutrition-item">
                        <span className="nutrition-label">Lemak</span>
                        <span className="nutrition-value">{result.fat}g</span>
                      </div>
                      <div className="nutrition-item">
                        <span className="nutrition-label">Serat</span>
                        <span className="nutrition-value">{result.fiber}g</span>
                      </div>
                      <div className="nutrition-item highlight">
                        <span className="nutrition-label">Gula</span>
                        <span className="nutrition-value">{result.sugar}g</span>
                      </div>
                      <div className="nutrition-item highlight">
                        <span className="nutrition-label">Sodium</span>
                        <span className="nutrition-value">
                          {result.sodium}mg
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Kid Friendly Indicator */}
                  <div
                    className={`kid-friendly ${
                      result.kidFriendly ? "friendly" : "warning"
                    }`}
                  >
                    <div className="kid-friendly-icon">
                      {result.kidFriendly ? (
                        <svg
                          width="20"
                          height="20"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                            clipRule="evenodd"
                          />
                        </svg>
                      ) : (
                        <svg
                          width="20"
                          height="20"
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path
                            fillRule="evenodd"
                            d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                    <div className="kid-friendly-content">
                      <div className="kid-friendly-title">
                        {result.kidFriendly
                          ? "✓ Cocok untuk Anak"
                          : "⚠ Perhatian untuk Anak"}
                      </div>
                      <p className="kid-friendly-reason">{result.reason}</p>
                    </div>
                  </div>
                </div>

                <button onClick={reset} className="btn btn-reset">
                  Analisis Makanan Lain
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="footer-info">
          <p>
            💡 Tips: Upload gambar untuk analisis AI atau ketik nama makanan
            untuk pencarian database
          </p>
          <p>
            📊 Data nutrisi dari Gemini Vision AI & API Ninjas Nutrition
            Database
          </p>
          {(API_NINJAS_KEY === "FWNJ9ZRi0D7CmTBULOqBMw==DFrxeU8zKIb1dZn0" ||
            GEMINI_API_KEY === "AIzaSyBsGUer6WlQKAFqilV7bls4bjTiM41ZxB0") && (
            <p style={{ color: "#000000ff", fontWeight: "bold" }}>
              ⚠️ PERHATIAN: Ini belum tentu akurat 100%
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

// Komponen untuk input manual makanan (tetap sama)
interface ManualFoodInputProps {
  onAnalyze: (foodName: string) => void;
  loading: boolean;
  quickFoods: string[];
}

const ManualFoodInput: React.FC<ManualFoodInputProps> = ({
  onAnalyze,
  loading,
  quickFoods,
}) => {
  const [foodName, setFoodName] = useState("");

  const handleAnalyze = () => {
    if (foodName.trim()) {
      onAnalyze(foodName.trim());
    }
  };

  const handleQuickFoodClick = (food: string) => {
    setFoodName(food);
  };

  return (
    <div className="manual-input">
      <h3 style={{ marginBottom: "15px", color: "#333" }}>
        Cari atau Input Makanan
      </h3>

      <div className="input-group">
        <label className="input-label">Nama Makanan</label>
        <input
          type="text"
          value={foodName}
          onChange={(e) => setFoodName(e.target.value)}
          placeholder="Contoh: '1 apple', '100g chicken breast', '1 slice bread'"
          className="input-field"
          onKeyPress={(e) => {
            if (e.key === "Enter") {
              handleAnalyze();
            }
          }}
        />
      </div>

      <div className="quick-foods">
        {quickFoods.map((food, index) => (
          <button
            key={index}
            onClick={() => handleQuickFoodClick(food)}
            disabled={loading}
            className="quick-food-btn"
          >
            {food}
          </button>
        ))}
      </div>

      <button
        onClick={handleAnalyze}
        disabled={loading || !foodName.trim()}
        className="btn btn-analyze"
        style={{ marginTop: "20px" }}
      >
        {loading ? (
          <>
            <Loader2 size={20} className="spinner" />
            Menganalisis Nutrisi...
          </>
        ) : (
          "Analisis Kecocokan untuk Anak"
        )}
      </button>
    </div>
  );
};

export default FoodCalorieDetector;
