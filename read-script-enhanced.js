// متغيرات عامة
let currentStream = null;
let selectedCodeType = 'auto';
let selectedInputMethod = null;
let isScanning = false;
let scanInterval = null;
let codeReader = null;
let enhancedProcessing = true; // تفعيل المعالجة المحسنة

// عناصر DOM
const codeTypeSelection = document.getElementById('codeTypeSelection');
const inputMethodSelection = document.getElementById('inputMethodSelection');
const cameraScreen = document.getElementById('cameraScreen');
const uploadScreen = document.getElementById('uploadScreen');
const resultScreen = document.getElementById('resultScreen');
const loadingOverlay = document.getElementById('loadingOverlay');

// عناصر الكاميرا
const cameraVideo = document.getElementById('cameraVideo');
const cameraCanvas = document.getElementById('cameraCanvas');
const scanStatus = document.getElementById('scanStatus');

// عناصر رفع الصورة
const uploadArea = document.getElementById('uploadArea');
const imageInput = document.getElementById('imageInput');
const uploadedImageContainer = document.getElementById('uploadedImageContainer');
const uploadedImage = document.getElementById('uploadedImage');

// عناصر النتائج
const resultText = document.getElementById('resultText');
const codeTypeDisplay = document.getElementById('codeType');
const browserBtn = document.getElementById('browserBtn');

// تهيئة الصفحة
document.addEventListener('DOMContentLoaded', function() {
    initializePage();
    setupEventListeners();
    initializeCodeReader();
});

// تهيئة الصفحة
function initializePage() {
    // إخفاء جميع الشاشات عدا الأولى
    hideAllScreens();
    codeTypeSelection.style.display = 'block';
    
    // تأثيرات الظهور
    setTimeout(() => {
        codeTypeSelection.style.opacity = '1';
        codeTypeSelection.style.transform = 'translateY(0)';
    }, 100);
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    // رفع الصورة
    uploadArea.addEventListener('click', () => imageInput.click());
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('drop', handleDrop);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    
    imageInput.addEventListener('change', handleImageSelect);
    
    // منع السلوك الافتراضي للسحب والإفلات
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
        uploadArea.addEventListener(eventName, preventDefaults, false);
        document.body.addEventListener(eventName, preventDefaults, false);
    });
}

// تهيئة قارئ الكود
function initializeCodeReader() {
    try {
        // تهيئة مكتبة ZXing للباركود
        if (typeof ZXing !== 'undefined') {
            codeReader = new ZXing.BrowserMultiFormatReader();
        }
    } catch (error) {
        console.error('خطأ في تهيئة قارئ الكود:', error);
    }
}

// معالجة الصورة المحسنة للأكواد الصغيرة والمشوشة
function enhanceImageForScanning(canvas, context) {
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    
    // تطبيق فلتر تحسين التباين
    for (let i = 0; i < data.length; i += 4) {
        // تحويل إلى رمادي
        const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        
        // تحسين التباين
        const enhanced = gray < 128 ? Math.max(0, gray - 30) : Math.min(255, gray + 30);
        
        data[i] = enhanced;     // أحمر
        data[i + 1] = enhanced; // أخضر
        data[i + 2] = enhanced; // أزرق
    }
    
    context.putImageData(imageData, 0, 0);
    return imageData;
}

// تطبيق فلاتر متعددة لتحسين قراءة الكود
function applyMultipleFilters(canvas, context) {
    const originalImageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const filters = [];
    
    // الفلتر الأصلي
    filters.push(originalImageData);
    
    // فلتر تحسين التباين
    const contrastData = enhanceImageForScanning(canvas, context);
    filters.push(contrastData);
    
    // فلتر التشويش (Gaussian Blur) العكسي
    const sharpenedData = applySharpenFilter(canvas, context);
    filters.push(sharpenedData);
    
    // فلتر التكيف مع الإضاءة
    const adaptiveData = applyAdaptiveThreshold(canvas, context);
    filters.push(adaptiveData);
    
    return filters;
}

// تطبيق فلتر التوضيح
function applySharpenFilter(canvas, context) {
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const width = canvas.width;
    const height = canvas.height;
    
    // مصفوفة التوضيح
    const sharpenKernel = [
        0, -1, 0,
        -1, 5, -1,
        0, -1, 0
    ];
    
    const newData = new Uint8ClampedArray(data);
    
    for (let y = 1; y < height - 1; y++) {
        for (let x = 1; x < width - 1; x++) {
            let r = 0, g = 0, b = 0;
            
            for (let ky = -1; ky <= 1; ky++) {
                for (let kx = -1; kx <= 1; kx++) {
                    const idx = ((y + ky) * width + (x + kx)) * 4;
                    const kernelIdx = (ky + 1) * 3 + (kx + 1);
                    const weight = sharpenKernel[kernelIdx];
                    
                    r += data[idx] * weight;
                    g += data[idx + 1] * weight;
                    b += data[idx + 2] * weight;
                }
            }
            
            const idx = (y * width + x) * 4;
            newData[idx] = Math.max(0, Math.min(255, r));
            newData[idx + 1] = Math.max(0, Math.min(255, g));
            newData[idx + 2] = Math.max(0, Math.min(255, b));
        }
    }
    
    const newImageData = new ImageData(newData, width, height);
    context.putImageData(newImageData, 0, 0);
    return newImageData;
}

// تطبيق العتبة التكيفية
function applyAdaptiveThreshold(canvas, context) {
    const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
    const data = imageData.data;
    const width = canvas.width;
    const height = canvas.height;
    
    // تحويل إلى رمادي أولاً
    for (let i = 0; i < data.length; i += 4) {
        const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        data[i] = data[i + 1] = data[i + 2] = gray;
    }
    
    // تطبيق العتبة التكيفية
    const blockSize = 15;
    const C = 10;
    
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            let sum = 0;
            let count = 0;
            
            // حساب المتوسط المحلي
            for (let dy = -blockSize; dy <= blockSize; dy++) {
                for (let dx = -blockSize; dx <= blockSize; dx++) {
                    const ny = y + dy;
                    const nx = x + dx;
                    
                    if (ny >= 0 && ny < height && nx >= 0 && nx < width) {
                        const idx = (ny * width + nx) * 4;
                        sum += data[idx];
                        count++;
                    }
                }
            }
            
            const mean = sum / count;
            const idx = (y * width + x) * 4;
            const threshold = mean - C;
            
            const value = data[idx] > threshold ? 255 : 0;
            data[idx] = data[idx + 1] = data[idx + 2] = value;
        }
    }
    
    context.putImageData(imageData, 0, 0);
    return imageData;
}

// محاولة قراءة الكود مع فلاتر متعددة
async function tryReadCodeWithFilters(canvas, context) {
    const filters = applyMultipleFilters(canvas, context);
    
    for (let i = 0; i < filters.length; i++) {
        const imageData = filters[i];
        
        // محاولة قراءة QR Code
        if (selectedCodeType === 'auto' || selectedCodeType === 'qr') {
            try {
                const qrCode = jsQR(imageData.data, imageData.width, imageData.height, {
                    inversionAttempts: "dontInvert",
                });
                if (qrCode) {
                    return { data: qrCode.data, format: 'QR Code' };
                }
                
                // محاولة مع الانعكاس
                const qrCodeInverted = jsQR(imageData.data, imageData.width, imageData.height, {
                    inversionAttempts: "onlyInvert",
                });
                if (qrCodeInverted) {
                    return { data: qrCodeInverted.data, format: 'QR Code' };
                }
            } catch (error) {
                console.log('خطأ في قراءة QR مع الفلتر', i, ':', error);
            }
        }
        
        // محاولة قراءة Barcode
        if ((selectedCodeType === 'auto' || selectedCodeType === 'barcode') && codeReader) {
            try {
                // إنشاء صورة مؤقتة للفلتر الحالي
                const tempCanvas = document.createElement('canvas');
                tempCanvas.width = canvas.width;
                tempCanvas.height = canvas.height;
                const tempContext = tempCanvas.getContext('2d');
                tempContext.putImageData(imageData, 0, 0);
                
                const result = await codeReader.decodeFromCanvas(tempCanvas);
                if (result) {
                    return { data: result.text, format: result.format || 'Barcode' };
                }
            } catch (error) {
                console.log('خطأ في قراءة Barcode مع الفلتر', i, ':', error);
            }
        }
    }
    
    return null;
}

// اختيار نوع الكود
function selectCodeType(type) {
    selectedCodeType = type;
    
    // تأثير الانتقال
    codeTypeSelection.style.opacity = '0';
    codeTypeSelection.style.transform = 'translateY(-30px)';
    
    setTimeout(() => {
        hideAllScreens();
        inputMethodSelection.style.display = 'block';
        
        setTimeout(() => {
            inputMethodSelection.style.opacity = '1';
            inputMethodSelection.style.transform = 'translateY(0)';
        }, 100);
    }, 300);
}

// اختيار طريقة الإدخال
function selectInputMethod(method) {
    selectedInputMethod = method;
    
    // تأثير الانتقال
    inputMethodSelection.style.opacity = '0';
    inputMethodSelection.style.transform = 'translateY(-30px)';
    
    setTimeout(() => {
        hideAllScreens();
        
        if (method === 'camera') {
            showCameraScreen();
        } else if (method === 'upload') {
            showUploadScreen();
        }
    }, 300);
}

// عرض شاشة الكاميرا
async function showCameraScreen() {
    cameraScreen.style.display = 'block';
    
    setTimeout(() => {
        cameraScreen.style.opacity = '1';
        cameraScreen.style.transform = 'translateY(0)';
    }, 100);
    
    try {
        await startCamera();
    } catch (error) {
        console.error('خطأ في تشغيل الكاميرا:', error);
        
        // عرض رسالة خطأ مناسبة حسب نوع الخطأ
        let errorMessage = 'لا يمكن الوصول إلى الكاميرا.';
        
        if (error.name === 'NotFoundError') {
            errorMessage = 'لم يتم العثور على كاميرا متاحة على هذا الجهاز.';
        } else if (error.name === 'NotAllowedError') {
            errorMessage = 'تم رفض الإذن للوصول إلى الكاميرا. يرجى السماح بالوصول للكاميرا في إعدادات المتصفح.';
        } else if (error.name === 'NotSupportedError') {
            errorMessage = 'الكاميرا غير مدعومة في هذا المتصفح.';
        }
        
        // عرض رسالة خطأ مع خيار العودة لرفع الصورة
        if (confirm(errorMessage + '\n\nهل تريد رفع صورة من المعرض بدلاً من ذلك؟')) {
            showUploadScreen();
        } else {
            goBack();
        }
    }
}

// عرض شاشة رفع الصورة
function showUploadScreen() {
    uploadScreen.style.display = 'block';
    
    setTimeout(() => {
        uploadScreen.style.opacity = '1';
        uploadScreen.style.transform = 'translateY(0)';
    }, 100);
}

// تشغيل الكاميرا
async function startCamera() {
    try {
        const constraints = {
            video: {
                facingMode: 'environment', // الكاميرا الخلفية
                width: { ideal: 1920, min: 1280 },
                height: { ideal: 1080, min: 720 }
            }
        };
        
        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        cameraVideo.srcObject = currentStream;
        
        // بدء المسح عند تشغيل الفيديو
        cameraVideo.addEventListener('loadedmetadata', () => {
            startScanning();
        });
        
        updateScanStatus('جاري البحث عن كود...');
        
    } catch (error) {
        console.error('خطأ في الوصول للكاميرا:', error);
        throw error;
    }
}

// بدء المسح المحسن
function startScanning() {
    if (isScanning) return;
    
    isScanning = true;
    const canvas = cameraCanvas;
    const context = canvas.getContext('2d');
    
    scanInterval = setInterval(async () => {
        if (cameraVideo.readyState === cameraVideo.HAVE_ENOUGH_DATA) {
            canvas.width = cameraVideo.videoWidth;
            canvas.height = cameraVideo.videoHeight;
            context.drawImage(cameraVideo, 0, 0, canvas.width, canvas.height);
            
            try {
                const result = await tryReadCodeWithFilters(canvas, context);
                if (result) {
                    handleScanResult(result.data, result.format);
                    return;
                }
            } catch (error) {
                console.log('خطأ في المسح المحسن:', error);
            }
        }
    }, 150); // مسح كل 150ms لتحسين الأداء
}

// إيقاف المسح
function stopScanning() {
    isScanning = false;
    if (scanInterval) {
        clearInterval(scanInterval);
        scanInterval = null;
    }
}

// إيقاف الكاميرا
function stopCamera() {
    stopScanning();
    
    if (currentStream) {
        currentStream.getTracks().forEach(track => track.stop());
        currentStream = null;
    }
    
    cameraVideo.srcObject = null;
    goBack();
}

// تبديل الكاميرا
async function switchCamera() {
    if (!currentStream) return;
    
    try {
        const videoTrack = currentStream.getVideoTracks()[0];
        const currentFacingMode = videoTrack.getSettings().facingMode;
        
        stopCamera();
        
        const newFacingMode = currentFacingMode === 'environment' ? 'user' : 'environment';
        
        const constraints = {
            video: {
                facingMode: newFacingMode,
                width: { ideal: 1920, min: 1280 },
                height: { ideal: 1080, min: 720 }
            }
        };
        
        currentStream = await navigator.mediaDevices.getUserMedia(constraints);
        cameraVideo.srcObject = currentStream;
        
        cameraVideo.addEventListener('loadedmetadata', () => {
            startScanning();
        });
        
    } catch (error) {
        console.error('خطأ في تبديل الكاميرا:', error);
        alert('لا يمكن تبديل الكاميرا');
    }
}

// تشغيل/إيقاف الفلاش
function toggleFlash() {
    if (!currentStream) return;
    
    try {
        const videoTrack = currentStream.getVideoTracks()[0];
        const capabilities = videoTrack.getCapabilities();
        
        if (capabilities.torch) {
            const settings = videoTrack.getSettings();
            const newTorchState = !settings.torch;
            
            videoTrack.applyConstraints({
                advanced: [{ torch: newTorchState }]
            });
            
            const flashBtn = document.getElementById('flashBtn');
            flashBtn.style.color = newTorchState ? '#FFD700' : '#ffffff';
        } else {
            alert('الفلاش غير متوفر على هذا الجهاز');
        }
    } catch (error) {
        console.error('خطأ في تشغيل الفلاش:', error);
        alert('لا يمكن تشغيل الفلاش');
    }
}

// تحديث حالة المسح
function updateScanStatus(message) {
    if (scanStatus) {
        scanStatus.textContent = message;
    }
}

// معالجة نتيجة المسح
function handleScanResult(data, format) {
    stopScanning();
    
    // عرض النتيجة
    showResult(data, format);
}

// عرض النتيجة
function showResult(data, format) {
    hideAllScreens();
    
    // تحديث بيانات النتيجة
    if (resultText) {
        resultText.value = data;
    }
    if (codeTypeDisplay) {
        codeTypeDisplay.textContent = format;
    }
    
    // إظهار زر المتصفح إذا كان الرابط URL
    if (browserBtn) {
        if (isValidURL(data)) {
            browserBtn.style.display = 'inline-flex';
            browserBtn.onclick = () => openInBrowser(data);
        } else {
            browserBtn.style.display = 'none';
        }
    }
    
    // عرض شاشة النتائج
    if (resultScreen) {
        resultScreen.style.display = 'block';
        
        setTimeout(() => {
            resultScreen.style.opacity = '1';
            resultScreen.style.transform = 'translateY(0)';
        }, 100);
    }
}

// التحقق من صحة الرابط
function isValidURL(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

// معالجة السحب والإفلات
function preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
}

function handleDragOver(e) {
    uploadArea.classList.add('dragover');
}

function handleDragLeave(e) {
    uploadArea.classList.remove('dragover');
}

function handleDrop(e) {
    uploadArea.classList.remove('dragover');
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleImageFile(files[0]);
    }
}

// معالجة اختيار الصورة
function handleImageSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleImageFile(file);
    }
}

// معالجة ملف الصورة
function handleImageFile(file) {
    if (!file.type.startsWith('image/')) {
        alert('يرجى اختيار ملف صورة صالح');
        return;
    }
    
    const reader = new FileReader();
    reader.onload = function(e) {
        uploadedImage.src = e.target.result;
        uploadArea.style.display = 'none';
        uploadedImageContainer.style.display = 'block';
    };
    reader.readAsDataURL(file);
}

// معالجة الصورة المرفوعة المحسنة
async function processUploadedImage() {
    showLoading('جاري معالجة الصورة بتقنية محسنة...');
    
    setTimeout(async () => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        canvas.width = uploadedImage.naturalWidth;
        canvas.height = uploadedImage.naturalHeight;
        context.drawImage(uploadedImage, 0, 0);
        
        try {
            const result = await tryReadCodeWithFilters(canvas, context);
            hideLoading();
            
            if (result) {
                showResult(result.data, result.format);
            } else {
                alert('لم يتم العثور على أي كود في الصورة. جرب صورة أوضح أو بدقة أعلى.');
            }
        } catch (error) {
            hideLoading();
            console.error('خطأ في معالجة الصورة:', error);
            alert('خطأ في معالجة الصورة');
        }
    }, 1000);
}

// مسح الصورة المرفوعة
function clearUploadedImage() {
    uploadedImageContainer.style.display = 'none';
    uploadArea.style.display = 'block';
    uploadedImage.src = '';
    imageInput.value = '';
}

// نسخ النتيجة
function copyResult() {
    resultText.select();
    resultText.setSelectionRange(0, 99999); // للهواتف المحمولة
    
    try {
        document.execCommand('copy');
        
        // تأثير بصري للنسخ
        const copyBtn = document.querySelector('.copy-btn');
        const originalText = copyBtn.innerHTML;
        
        copyBtn.innerHTML = '<i class="fas fa-check"></i><span>تم النسخ!</span>';
        copyBtn.style.background = 'linear-gradient(45deg, rgba(40, 167, 69, 0.3), rgba(40, 167, 69, 0.2))';
        copyBtn.style.borderColor = 'rgba(40, 167, 69, 0.6)';
        copyBtn.style.color = '#28a745';
        
        setTimeout(() => {
            copyBtn.innerHTML = originalText;
            copyBtn.style.background = '';
            copyBtn.style.borderColor = '';
            copyBtn.style.color = '';
        }, 2000);
        
    } catch (err) {
        // للمتصفحات الحديثة
        navigator.clipboard.writeText(resultText.value).then(() => {
            alert('تم نسخ النص بنجاح');
        }).catch(() => {
            alert('لا يمكن نسخ النص');
        });
    }
}

// فتح في المتصفح
function openInBrowser(url = null) {
    const targetUrl = url || resultText.value;
    if (isValidURL(targetUrl)) {
        window.open(targetUrl, '_blank');
    } else {
        alert('الرابط غير صالح');
    }
}

// مشاركة النتيجة
function shareResult() {
    if (navigator.share) {
        navigator.share({
            title: 'نتيجة قراءة الكود',
            text: resultText.value
        }).catch(err => console.log('خطأ في المشاركة:', err));
    } else {
        // نسخ النص كبديل
        copyResult();
    }
}

// مسح مرة أخرى
function scanAgain() {
    hideAllScreens();
    selectedCodeType = 'auto';
    selectedInputMethod = null;
    
    // إعادة تعيين الصورة المرفوعة
    clearUploadedImage();
    
    // العودة لشاشة اختيار نوع الكود
    codeTypeSelection.style.display = 'block';
    setTimeout(() => {
        codeTypeSelection.style.opacity = '1';
        codeTypeSelection.style.transform = 'translateY(0)';
    }, 100);
}

// العودة للخلف
function goBack() {
    if (resultScreen.style.display === 'block') {
        scanAgain();
    } else if (cameraScreen.style.display === 'block') {
        stopCamera();
        hideAllScreens();
        inputMethodSelection.style.display = 'block';
        setTimeout(() => {
            inputMethodSelection.style.opacity = '1';
            inputMethodSelection.style.transform = 'translateY(0)';
        }, 100);
    } else if (uploadScreen.style.display === 'block') {
        clearUploadedImage();
        hideAllScreens();
        inputMethodSelection.style.display = 'block';
        setTimeout(() => {
            inputMethodSelection.style.opacity = '1';
            inputMethodSelection.style.transform = 'translateY(0)';
        }, 100);
    } else if (inputMethodSelection.style.display === 'block') {
        hideAllScreens();
        codeTypeSelection.style.display = 'block';
        setTimeout(() => {
            codeTypeSelection.style.opacity = '1';
            codeTypeSelection.style.transform = 'translateY(0)';
        }, 100);
    }
}

// العودة للصفحة الرئيسية
function goHome() {
    // إيقاف الكاميرا إذا كانت تعمل
    if (currentStream) {
        stopCamera();
    }
    
    // تأثير انتقال سلس
    document.body.style.opacity = '0.7';
    document.body.style.transform = 'scale(0.95)';
    
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 300);
}

// إخفاء جميع الشاشات
function hideAllScreens() {
    [codeTypeSelection, inputMethodSelection, cameraScreen, uploadScreen, resultScreen].forEach(screen => {
        screen.style.display = 'none';
        screen.style.opacity = '0';
        screen.style.transform = 'translateY(30px)';
    });
}

// عرض شاشة التحميل
function showLoading(message = 'جاري التحميل...') {
    loadingOverlay.style.display = 'flex';
    loadingOverlay.querySelector('p').textContent = message;
}

// إخفاء شاشة التحميل
function hideLoading() {
    loadingOverlay.style.display = 'none';
}

// معالجة الأخطاء العامة
window.addEventListener('error', function(e) {
    console.error('خطأ في الصفحة:', e.error);
    hideLoading();
});

// تنظيف الموارد عند إغلاق الصفحة
window.addEventListener('beforeunload', function() {
    if (currentStream) {
        stopCamera();
    }
});

// دعم اللمس للهواتف المحمولة
if ('ontouchstart' in window) {
    // تحسين الأداء للهواتف
    document.addEventListener('touchstart', function() {}, {passive: true});
    
    // تحسين تجربة اللمس للأزرار
    const buttons = document.querySelectorAll('button, .code-option, .input-method');
    buttons.forEach(button => {
        button.addEventListener('touchstart', function() {
            this.style.transform = 'scale(0.95)';
        }, {passive: true});
        
        button.addEventListener('touchend', function() {
            setTimeout(() => {
                this.style.transform = '';
            }, 150);
        }, {passive: true});
    });
}

