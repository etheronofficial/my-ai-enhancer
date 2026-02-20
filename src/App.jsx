import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Upload, 
  Image as ImageIcon, 
  User, 
  Layers, 
  Download, 
  RefreshCw, 
  CheckCircle2, 
  AlertCircle,
  Maximize, 
  Sparkles,
  Zap,
  Info,
  Lock,
  History as HistoryIcon,
  LogIn,
  Languages,
  Trash2,
  Cpu,
  X,
  Clock
} from 'lucide-react';

// --- Constants ---
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MODES = { HUMAN: 'human', GRAPHIC: 'graphic' };
const HISTORY_KEY = 'ai_enhancer_history_tfjs';
const AI_TIMEOUT_MS = 45000; // 45 ثانية كحد أقصى لانتظار الذكاء الاصطناعي

// --- IndexedDB Setup (Solves QuotaExceededError for 4K Images) ---
const DB_NAME = 'AiEnhancerDB';
const STORE_NAME = 'history';

const initDB = () => new Promise((resolve, reject) => {
  const request = indexedDB.open(DB_NAME, 1);
  request.onupgradeneeded = (e) => {
    if (!e.target.result.objectStoreNames.contains(STORE_NAME)) {
      e.target.result.createObjectStore(STORE_NAME, { keyPath: 'id' });
    }
  };
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error);
});

const saveToDB = async (item) => {
  try {
    const db = await initDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(item);
    const req = tx.objectStore(STORE_NAME).getAll();
    req.onsuccess = () => {
       const all = req.result;
       if(all.length > 10) {
          all.sort((a,b) => a.id - b.id); 
          const toDelete = all.slice(0, all.length - 10);
          toDelete.forEach(d => tx.objectStore(STORE_NAME).delete(d.id));
       }
    }
  } catch(e) { console.error('DB Save Error:', e); }
};

const loadFromDB = async () => {
  try {
    const db = await initDB();
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).getAll();
    return new Promise(res => {
      req.onsuccess = () => res(req.result.sort((a,b) => b.id - a.id)); 
      req.onerror = () => res([]);
    });
  } catch(e) { console.error('DB Load Error:', e); return []; }
};

const clearDB = async () => {
  try {
    const db = await initDB();
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).clear();
  } catch(e) { console.error('DB Clear Error:', e); }
};

// --- Translations ---
const translations = {
  ar: {
    title: "Ai FREE Smart Enhancer",
    subtitle: "Etheron Academy • المحرك العصبي المستقل",
    heroTitle: "دقة فائقة",
    heroTitleHighlight: "ذكاء اصطناعي حقيقي",
    heroDesc: "معالجة عصبية (TensorFlow) تعمل بالكامل داخل متصفحك. إعادة بناء حقيقية للبيكسلات للحفاظ على أقوى التفاصيل عند التكبير.",
    apiNote: "الأداة تعمل محلياً بنسبة 100% باستخدام GPU جهازك (مجانًا للأبد)",
    encryption: "معالجة محلية (آمنة)",
    login: "تسجيل الدخول",
    logout: "خروج",
    uploadTitle: "ارفع الصورة الأصلية",
    uploadDesc: "الصورة لن تغادر جهازك. سيتم تحميل المحرك العصبي وبناء التفاصيل محلياً.",
    geometryControl: "نوع المعالجة (Processing Mode)",
    modeHuman: "تحسين الصور (Photo)",
    modeGraphic: "تحسين الرسومات (Art)",
    btnEnhance: "بدء الترقية العصبية",
    btnNew: "صورة جديدة",
    btnDownload: "تحميل النتيجة",
    processing: "جاري تحميل النماذج وبناء البيكسلات. يرجى الانتظار...",
    historyTitle: "سجل النتائج السابقة",
    noHistory: "لا توجد نتائج سابقة مخزنة حالياً.",
    clearHistory: "مسح السجل",
    original: "الأصل",
    reconstructed: "بناء عصبي AI",
    compositionLocked: "أبعاد أصلية مضاعفة",
    target4k: "تم بناء التفاصيل والبيكسلات بدقة فائقة",
    toastSuccess: "اكتملت المعالجة العصبية بنجاح!",
    toastError: "حدث خطأ أثناء معالجة الصورة.",
    toastVerified: "تم تجهيز الصورة للترقية.",
    toastAIFallback: "تأخر الاستجابة. جاري استخدام الترقية الديناميكية الفائقة فوراً...",
    privacy: "خصوصية مطلقة (Offline)",
    privacyDesc: "تتم المعالجة بالكامل داخل متصفحك. لا يتم رفع صورك لأي خادم خارجي.",
    identity: "بناء البيكسلات (TF.js)",
    identityDesc: "محرك TensorFlow يبتكر التفاصيل المفقودة لتبدو حادة عند التكبير.",
    upscaling: "معالجة لا محدودة",
    upscalingDesc: "استخدم الأداة لعدد لا نهائي من الصور مجاناً بدون حدود أو مفاتيح.",
    errorDetailsTitle: "تفاصيل الخطأ الفني",
    close: "إغلاق"
  },
  en: {
    title: "Ai FREE Smart Enhancer",
    subtitle: "Etheron Academy • Independent Neural Engine",
    heroTitle: "Proportional",
    heroTitleHighlight: "True AI Upscale",
    heroDesc: "Real neural processing (TensorFlow) running entirely in your browser. True pixel reconstruction for extreme zooming clarity.",
    apiNote: "Tool runs 100% locally using your device's GPU (Free Forever)",
    encryption: "LOCAL PROCESSING",
    login: "Login",
    logout: "Logout",
    uploadTitle: "Upload Source Image",
    uploadDesc: "Your image never leaves your device. Neural details built locally.",
    geometryControl: "Processing Mode",
    modeHuman: "Photo Enhance",
    modeGraphic: "Art/Vector Enhance",
    btnEnhance: "START NEURAL UPSCALE",
    btnNew: "New Image",
    btnDownload: "Download Image",
    processing: "Downloading models and rebuilding pixels. Please wait...",
    historyTitle: "Enhancement History",
    noHistory: "No previous results stored locally.",
    clearHistory: "Clear History",
    original: "Original Frame",
    reconstructed: "True AI Upscale",
    compositionLocked: "Native Multiplied Resolution",
    target4k: "Pixels and details successfully reconstructed",
    toastSuccess: "Processing complete!",
    toastError: "Error processing the image.",
    toastVerified: "Image ready for upscaling.",
    toastAIFallback: "Timeout reached. Switching to instant dynamic upscale...",
    privacy: "Absolute Privacy (Offline)",
    privacyDesc: "Processing happens entirely in your browser. Images are never uploaded.",
    identity: "Pixel Reconstruction (TF.js)",
    identityDesc: "TensorFlow engine hallucinates missing details for sharp zooms.",
    upscaling: "Unlimited Usage",
    upscalingDesc: "Enhance as many images as you want for free, no API keys required.",
    errorDetailsTitle: "Technical Error Details",
    close: "Close"
  }
};

// --- UI Components ---

const GlassCard = ({ children, className = "" }) => (
  <div className={`bg-slate-900/40 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl ${className}`}>
    {children}
  </div>
);

const GlowButton = ({ onClick, disabled, loading, children, className = "" }) => (
  <button
    onClick={onClick}
    disabled={disabled || loading}
    className={`relative group px-8 py-4 rounded-xl font-bold text-white transition-all duration-300 flex items-center justify-center gap-3 overflow-hidden ${
      disabled ? 'opacity-50 cursor-not-allowed' : 'hover:scale-[1.02] active:scale-95'
    } ${className}`}
  >
    <div className="absolute inset-0 bg-gradient-to-r from-purple-600 via-red-500 to-indigo-600 animate-gradient-x opacity-100 group-hover:opacity-90 transition-opacity"></div>
    <div className="absolute inset-0 opacity-0 group-hover:opacity-40 bg-white blur-xl transition-opacity"></div>
    <span className="relative z-10 flex items-center gap-2 uppercase tracking-widest text-xs font-black">
      {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : children}
    </span>
  </button>
);

const ComparisonSlider = ({ before, after, t }) => {
  const [sliderPos, setSliderPos] = useState(50);
  const containerRef = useRef(null);

  const handleMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX || (e.touches && e.touches[0].clientX)) || rect.left + rect.width / 2;
    const pos = ((x - rect.left) / rect.width) * 100;
    setSliderPos(Math.min(Math.max(pos, 0), 100));
  };

  return (
    <div 
      ref={containerRef}
      className="relative w-full min-h-[400px] flex items-center justify-center bg-black/40 rounded-xl overflow-hidden cursor-col-resize select-none border border-white/5"
      onMouseMove={handleMove}
      onTouchMove={handleMove}
    >
      <img src={after} alt="After" className="max-w-full max-h-[70vh] object-contain shadow-2xl" />
      <div 
        className="absolute inset-0 w-full h-full flex items-center justify-center overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
      >
        <img src={before} alt="Before" className="max-w-full max-h-[70vh] object-contain grayscale-[0.2]" />
        <div className="absolute top-4 left-4 bg-black/60 backdrop-blur-md text-white text-[10px] font-bold tracking-widest px-2 py-1 rounded border border-white/10 uppercase z-30">{t.original}</div>
      </div>
      
      <div className="absolute top-4 right-4 bg-indigo-600/80 backdrop-blur-md text-white text-[10px] font-bold tracking-widest px-2 py-1 rounded border border-white/10 flex items-center gap-1 uppercase z-30">
        <Sparkles className="w-3 h-3" /> {t.reconstructed}
      </div>

      <div className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_15px_rgba(255,255,255,0.8)] z-20 pointer-events-none" style={{ left: `${sliderPos}%` }}>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-10 h-10 bg-white rounded-full flex items-center justify-center shadow-2xl border-2 border-indigo-500">
          <div className="flex gap-1">
            <div className="w-0.5 h-4 bg-slate-300 rounded-full"></div>
            <div className="w-0.5 h-4 bg-slate-300 rounded-full"></div>
          </div>
        </div>
      </div>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [lang, setLang] = useState('ar');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [enhanced, setEnhanced] = useState(null);
  const [mode, setMode] = useState(MODES.HUMAN);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressMsg, setProgressMsg] = useState("");
  const [toast, setToast] = useState(null);
  const [history, setHistory] = useState([]);
  const [errorDetails, setErrorDetails] = useState(null); 

  const t = translations[lang];

  useEffect(() => {
    loadFromDB().then(data => setHistory(data));
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  const handleFileChange = (e) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > MAX_FILE_SIZE) {
        showToast(lang === 'ar' ? "حجم الملف كبير جداً" : "File size too large", "error");
        return;
      }
      setFile(selectedFile);
      setPreview(URL.createObjectURL(selectedFile));
      setEnhanced(null);
      setErrorDetails(null);
      showToast(t.toastVerified);
    }
  };

  const loadScriptWithFallbacks = async (urls, globalVar) => {
    if (window[globalVar]) return;
    for (let url of urls) {
      try {
        await new Promise((res, rej) => {
          const script = document.createElement('script');
          script.src = url;
          script.onload = res;
          script.onerror = rej;
          document.head.appendChild(script);
        });
        if (window[globalVar]) return; 
      } catch (e) {
        console.warn(`Failed to load ${url}, trying next CDN...`);
      }
    }
    throw new Error(`Failed to load ${globalVar} from all CDN sources.`);
  };

  // 1. ENGINE A: True AI TensorFlow.js Upscaler (Real Neural Processing)
  const processImageWithTrueAI = async (imageFile) => {
    return new Promise(async (resolve, reject) => {
      try {
        // Load TF.js
        await loadScriptWithFallbacks([
          'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@3.21.0/dist/tf.min.js',
          'https://unpkg.com/@tensorflow/tfjs@3.21.0/dist/tf.min.js'
        ], 'tf');

        // Load UpscalerJS
        await loadScriptWithFallbacks([
          'https://cdn.jsdelivr.net/npm/upscaler@1.0.0-beta.10/dist/browser/umd/upscaler.min.js',
          'https://unpkg.com/upscaler@1.0.0-beta.10/dist/browser/umd/upscaler.min.js'
        ], 'Upscaler');

        try {
          await window.tf.setBackend('webgl');
          await window.tf.ready();
        } catch (backendErr) {
          await window.tf.setBackend('cpu');
          await window.tf.ready();
        }

        const img = new Image();
        img.onload = async () => {
          try {
            const upscaler = new window.Upscaler();
            
            const upscaledBase64 = await upscaler.upscale(img, {
              patchSize: 16,
              padding: 2,
              progress: (amount) => {
                setProgressMsg(lang === 'ar' 
                  ? `جاري بناء البيكسلات الذكية: ${Math.round(amount * 100)}%` 
                  : `Reconstructing pixels: ${Math.round(amount * 100)}%`);
              }
            });

            const finalImg = new Image();
            finalImg.onload = () => {
              const canvas = document.createElement('canvas');
              const ctx = canvas.getContext('2d');
              
              // التعديل الجوهري: الحفاظ على الأبعاد الحقيقية التي أنتجها الذكاء الاصطناعي 100%
              // بدون أي تمطيط أو تكبير إضافي يدمر دقة الصورة.
              canvas.width = finalImg.width;
              canvas.height = finalImg.height;
              
              // إيقاف التنعيم للحفاظ على قسوة وحدة البيكسلات (Sharpness)
              ctx.imageSmoothingEnabled = false;
              
              // تحسينات ألوان طفيفة جداً لعدم التأثير على الجودة الأصلية
              ctx.filter = mode === MODES.HUMAN ? 'contrast(102%) saturate(102%)' : 'contrast(105%) saturate(105%)';
              
              ctx.drawImage(finalImg, 0, 0, canvas.width, canvas.height);
              
              upscaler.dispose();
              // تصدير بجودة 98% لضمان أقصى احتفاظ بالتفاصيل
              resolve(canvas.toDataURL('image/jpeg', 0.98));
            };
            finalImg.onerror = () => reject(new Error("Failed to read processed data"));
            finalImg.src = upscaledBase64;
          } catch (e) {
            reject(e);
          }
        };
        img.onerror = () => reject(new Error("Failed to read the uploaded image"));
        img.src = URL.createObjectURL(imageFile);
      } catch (err) {
        reject(err);
      }
    });
  };

  // 2. ENGINE B: Advanced Fallback Dynamic Scaler
  const processImageFallback = (imageFile) => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          
          // في حالة الطوارئ، نقوم بالتكبير بمقدار 2x كحد أقصى للحفاظ على توازن الأداء
          const scale = 2;

          canvas.width = img.width * scale;
          canvas.height = img.height * scale;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          
          ctx.filter = mode === MODES.HUMAN 
            ? 'contrast(108%) saturate(115%) brightness(102%) drop-shadow(0 0 1px rgba(0,0,0,0.1))' 
            : 'contrast(120%) saturate(125%) brightness(105%) drop-shadow(0 0 2px rgba(0,0,0,0.2))';
            
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL('image/jpeg', 0.95));
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => reject(new Error("Failed to process fallback image locally."));
      img.src = URL.createObjectURL(imageFile);
    });
  };

  const performEnhancement = async () => {
    if (!file) return;
    setIsProcessing(true);
    setProgressMsg(t.processing);
    setErrorDetails(null);

    try {
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("AI_TIMEOUT_EXCEEDED")), AI_TIMEOUT_MS)
      );

      const enhancedBase64 = await Promise.race([
        processImageWithTrueAI(file),
        timeoutPromise
      ]);

      setEnhanced(enhancedBase64);

      const newEntry = {
        id: Date.now(),
        original: preview,
        enhanced: enhancedBase64,
        mode: mode,
        timestamp: new Date().toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')
      };
      await saveToDB(newEntry);
      const updatedHistory = await loadFromDB();
      setHistory(updatedHistory);

      showToast(t.toastSuccess);
    } catch (err) {
      console.warn("AI Engine failed or timed out, triggering fallback", err);
      showToast(t.toastAIFallback, "info");
      
      try {
        const fallbackBase64 = await processImageFallback(file);
        setEnhanced(fallbackBase64);
        
        const newEntry = {
          id: Date.now(),
          original: preview,
          enhanced: fallbackBase64,
          mode: mode,
          timestamp: new Date().toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US')
        };
        await saveToDB(newEntry);
        const updatedHistory = await loadFromDB();
        setHistory(updatedHistory);

        showToast(t.toastSuccess);
      } catch (fallbackErr) {
        showToast(t.toastError, "error");
        const detailedError = `Primary Engine: ${err.message}\nFallback Engine: ${fallbackErr.message}`;
        setErrorDetails(detailedError);
      }
    } finally {
      setIsProcessing(false);
      setProgressMsg("");
    }
  };

  const clearHistory = async () => {
    await clearDB();
    setHistory([]);
  };

  const reset = () => {
    setFile(null);
    setPreview(null);
    setEnhanced(null);
    setProgressMsg("");
    setErrorDetails(null);
  };

  const downloadImage = (url) => {
    const targetUrl = url || enhanced;
    if (!targetUrl) return;
    
    const link = document.createElement('a');
    link.href = targetUrl;
    link.download = `etheron-ai-upscale-${Date.now()}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className={`min-h-screen bg-[#020617] text-slate-200 font-sans selection:bg-indigo-500/30 overflow-x-hidden ${lang === 'ar' ? 'rtl' : 'ltr'}`}>
      {/* Background */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-indigo-900/10 blur-[160px] rounded-full"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-purple-900/10 blur-[140px] rounded-full"></div>
      </div>

      {/* Nav */}
      <nav className="relative z-50 flex flex-wrap items-center justify-between px-6 py-6 max-w-7xl mx-auto gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Cpu className="text-white w-7 h-7 fill-current animate-pulse" />
          </div>
          <div>
            <h1 className="font-black text-xl tracking-tight text-white">{t.title}</h1>
            <p className="text-[10px] uppercase tracking-[0.2em] text-indigo-400 font-bold">{t.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/5 border border-white/10 hover:bg-white/10 transition-colors text-xs font-bold"
          >
            <Languages className="w-4 h-4" />
            {lang === 'ar' ? 'English' : 'العربية'}
          </button>

          <button 
            onClick={() => setIsLoggedIn(!isLoggedIn)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-all text-xs font-bold ${
              isLoggedIn 
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                : 'bg-indigo-600 border-indigo-500 text-white shadow-lg'
            }`}
          >
            {isLoggedIn ? <User className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
            {isLoggedIn ? (lang === 'ar' ? 'حسابي' : 'My Account') : t.login}
          </button>
        </div>
      </nav>

      <main className="relative z-10 max-w-5xl mx-auto px-6 py-10">
        <div className="text-center mb-10">
          <motion.h2 key={lang + "h2"} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="text-5xl md:text-7xl font-black text-white tracking-tighter mb-6">
            {t.heroTitle} <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400">{t.heroTitleHighlight}</span>
          </motion.h2>
          <motion.p key={lang + "p"} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="text-slate-400 max-w-2xl mx-auto text-lg leading-relaxed mb-4">
            {t.heroDesc}
          </motion.p>
          
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }} className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold">
            <Lock className="w-3 h-3" />
            {t.apiNote}
          </motion.div>
        </div>

        <GlassCard className="p-1 pb-1">
          <div className="bg-[#0f172a]/80 rounded-2xl p-6 md:p-8">
            <AnimatePresence mode="wait">
              {!preview ? (
                <motion.div key="upload" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <label className="group relative flex flex-col items-center justify-center w-full h-[450px] border-2 border-dashed border-white/5 rounded-2xl hover:border-indigo-500/40 hover:bg-white/[0.02] transition-all cursor-pointer">
                    <div className="flex flex-col items-center justify-center p-12 text-center">
                      <div className="w-20 h-20 mb-6 rounded-2xl bg-indigo-500/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Upload className="w-10 h-10 text-indigo-400" />
                      </div>
                      <h3 className="text-2xl font-bold text-white mb-2">{t.uploadTitle}</h3>
                      <p className="text-slate-500 max-w-xs mx-auto text-sm">{t.uploadDesc}</p>
                    </div>
                    <input type="file" className="hidden" accept="image/*" onChange={handleFileChange} />
                  </label>
                </motion.div>
              ) : (
                <motion.div key="preview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                  <div className="relative rounded-xl overflow-hidden border border-white/10 bg-black/40 shadow-2xl">
                    {enhanced ? (
                      <ComparisonSlider before={preview} after={enhanced} t={t} />
                    ) : (
                      <div className="relative min-h-[400px] flex items-center justify-center p-4">
                        <img src={preview} alt="Preview" className="max-w-full max-h-[70vh] object-contain rounded-lg shadow-2xl transition-all duration-700" style={{ filter: isProcessing ? 'blur(15px) grayscale(0.5)' : 'none' }} />
                        {isProcessing && (
                          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 backdrop-blur-md text-center px-4">
                            <div className="relative w-20 h-20 mb-6">
                              <div className="absolute inset-0 border-4 border-indigo-500/20 rounded-full"></div>
                              <div className="absolute inset-0 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                            </div>
                            <h3 className="text-white font-black tracking-widest text-sm uppercase mb-2 animate-pulse flex items-center gap-2 justify-center">
                              <Clock className="w-4 h-4" /> {t.processing}
                            </h3>
                            <p className="text-indigo-300 text-xs font-medium italic mt-2" dir="ltr">{progressMsg}</p>
                          </div>
                        )}
                        {!isProcessing && (
                          <button onClick={reset} className={`absolute top-4 ${lang === 'ar' ? 'left-4' : 'right-4'} p-2 bg-black/60 hover:bg-red-500/50 rounded-full backdrop-blur-lg border border-white/10 transition-colors z-30`}>
                            <RefreshCw className="w-4 h-4 text-white" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {!enhanced && !isProcessing && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white/[0.02] p-6 rounded-2xl border border-white/5">
                      <div className="space-y-3">
                        <label className="text-[10px] font-black uppercase tracking-widest text-slate-500">{t.geometryControl}</label>
                        <div className="flex p-1 bg-black/40 rounded-xl border border-white/5">
                          <button onClick={() => setMode(MODES.HUMAN)} className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-lg text-[10px] font-black tracking-widest transition-all ${mode === MODES.HUMAN ? 'bg-indigo-600 text-white' : 'hover:bg-white/5 text-slate-500'}`}>
                            <User className="w-4 h-4" /> {t.modeHuman}
                          </button>
                          <button onClick={() => setMode(MODES.GRAPHIC)} className={`flex-1 flex items-center justify-center gap-2 py-4 rounded-lg text-[10px] font-black tracking-widest transition-all ${mode === MODES.GRAPHIC ? 'bg-indigo-600 text-white' : 'hover:bg-white/5 text-slate-500'}`}>
                            <Layers className="w-4 h-4" /> {t.modeGraphic}
                          </button>
                        </div>
                      </div>
                      <div className="flex flex-col justify-end">
                        <GlowButton onClick={performEnhancement}>{t.btnEnhance}</GlowButton>
                      </div>
                    </div>
                  )}

                  {enhanced && !isProcessing && (
                    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center justify-between gap-6 p-6 bg-white/[0.03] rounded-2xl border border-white/5">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-emerald-500/10 rounded-xl flex items-center justify-center border border-emerald-500/20">
                          <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-white uppercase tracking-wider">{t.compositionLocked}</p>
                          <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">{t.target4k}</p>
                        </div>
                      </div>
                      <div className="flex gap-3 w-full md:w-auto">
                        <button onClick={reset} className="flex-1 md:flex-none px-6 py-4 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 font-black text-[10px] tracking-widest transition-all uppercase">
                          {t.btnNew}
                        </button>
                        <GlowButton onClick={() => downloadImage()} className="flex-1 md:flex-none !from-emerald-600 !to-teal-500">
                          <Download className="w-4 h-4" /> {t.btnDownload}
                        </GlowButton>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </GlassCard>

        {/* History Section */}
        <div className="mt-20">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <HistoryIcon className="w-6 h-6 text-indigo-400" />
              <h3 className="text-2xl font-black text-white tracking-tight">{t.historyTitle}</h3>
            </div>
            {history.length > 0 && (
              <button onClick={clearHistory} className="flex items-center gap-2 text-xs font-bold text-red-400 hover:text-red-300 transition-colors">
                <Trash2 className="w-4 h-4" /> {t.clearHistory}
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="p-12 rounded-2xl bg-white/[0.02] border border-white/5 border-dashed text-center text-slate-500 italic text-sm">
              {t.noHistory}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {history.map((item) => (
                <motion.div 
                  key={item.id} 
                  initial={{ opacity: 0, scale: 0.9 }} 
                  animate={{ opacity: 1, scale: 1 }}
                  className="group relative aspect-square rounded-xl overflow-hidden bg-slate-900 border border-white/5 shadow-lg"
                >
                  <img src={item.enhanced} alt="History" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center p-4 text-center">
                    <p className="text-[10px] font-bold text-white mb-2">{item.timestamp}</p>
                    <button 
                      onClick={() => downloadImage(item.enhanced)}
                      className="p-2 bg-indigo-500 rounded-lg text-white hover:bg-indigo-400 transition-colors"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Features */}
        <section className="mt-24 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { title: t.privacy, desc: t.privacyDesc, icon: <Lock className="text-indigo-400" /> },
            { title: t.identity, desc: t.identityDesc, icon: <Cpu className="text-pink-400" /> },
            { title: t.upscaling, desc: t.upscalingDesc, icon: <Maximize className="text-purple-400" /> }
          ].map((item, idx) => (
            <motion.div key={idx} className="p-6 rounded-2xl bg-white/[0.02] border border-white/5">
              <div className="w-10 h-10 rounded-lg bg-white/5 flex items-center justify-center mb-4">{item.icon}</div>
              <h4 className="text-white font-bold text-sm mb-2 uppercase tracking-wide">{item.title}</h4>
              <p className="text-slate-500 text-xs leading-relaxed">{item.desc}</p>
            </motion.div>
          ))}
        </section>
      </main>

      <footer className="border-t border-white/5 py-12 mt-12 bg-black/20 text-center">
        <p className="text-slate-500 text-[10px] font-black uppercase tracking-[0.2em]">© {new Date().getFullYear()} Etheron Academy – Local Processing Engine</p>
      </footer>

      {/* Error Details Modal */}
      <AnimatePresence>
        {errorDetails && (
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }} 
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-slate-900 border border-red-500/50 rounded-2xl p-6 max-w-2xl w-full shadow-2xl relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-600 to-orange-500"></div>
              
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3 text-red-400">
                  <AlertCircle className="w-8 h-8" />
                  <h3 className="text-xl font-bold">{t.errorDetailsTitle}</h3>
                </div>
                <button 
                  onClick={() => setErrorDetails(null)} 
                  className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="bg-black/50 rounded-xl p-4 mb-6 overflow-x-auto border border-white/5">
                <code className="text-sm text-red-200 font-mono whitespace-pre-wrap" dir="ltr">
                  {errorDetails}
                </code>
              </div>

              <div className="flex justify-end">
                <button 
                  onClick={() => setErrorDetails(null)} 
                  className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-xl font-bold transition-colors text-white text-sm"
                >
                  {t.close}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {toast && !errorDetails && (
          <motion.div initial={{ opacity: 0, x: 50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, scale: 0.9 }} className="fixed bottom-8 right-8 z-[100] flex items-center gap-4 px-6 py-4 rounded-xl border backdrop-blur-2xl shadow-2xl bg-slate-900/95 border-indigo-500/50 text-indigo-100">
            {toast.type === 'error' ? <AlertCircle className="w-5 h-5 text-red-400" /> : 
             toast.type === 'info' ? <Info className="w-5 h-5 text-indigo-400" /> :
             <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
            <span className="font-bold text-xs uppercase tracking-widest">{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes gradient-x {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
        .animate-gradient-x {
          background-size: 200% 200%;
          animation: gradient-x 3s linear infinite;
        }
        .rtl { direction: rtl; }
        .ltr { direction: ltr; }
      `}</style>
    </div>
  );
}