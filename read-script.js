// متغيرات عامة
let currentStream = null;
let selectedCodeType = 'auto';
let selectedInputMethod = null;
let isScanning = false;
let scanInterval = null;
let codeReader = null;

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
                width: { ideal: 1280 },
                height: { ideal: 720 }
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

// بدء المسح
function startScanning() {
    if (isScanning) return;
    
    isScanning = true;
    const canvas = cameraCanvas;
    const context = canvas.getContext('2d');
    
    scanInterval = setInterval(() => {
        if (cameraVideo.readyState === cameraVideo.HAVE_ENOUGH_DATA) {
            canvas.width = cameraVideo.videoWidth;
            canvas.height = cameraVideo.videoHeight;
            context.drawImage(cameraVideo, 0, 0, canvas.width, canvas.height);
            
            const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
            
            // محاولة قراءة QR Code
            if (selectedCodeType === 'auto' || selectedCodeType === 'qr') {
                try {
                    const qrCode = jsQR(imageData.data, imageData.width, imageData.height);
                    if (qrCode) {
                        handleScanResult(qrCode.data, 'QR Code');
                        return;
                    }
                } catch (error) {
                    console.log('خطأ في قراءة QR:', error);
                }
            }
            
            // محاولة قراءة Barcode باستخدام ZXing
            if ((selectedCodeType === 'auto' || selectedCodeType === 'barcode') && codeReader) {
                try {
                    codeReader.decodeFromImageElement(cameraVideo)
                        .then(result => {
                            if (result) {
                                handleScanResult(result.text, result.format || 'Barcode');
                            }
                        })
                        .catch(err => {
                            // تجاهل الأخطاء العادية في المسح
                        });
                } catch (error) {
                    console.log('خطأ في قراءة Barcode:', error);
                }
            }
        }
    }, 100); // مسح كل 100ms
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
                width: { ideal: 1280 },
                height: { ideal: 720 }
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
    // stopCamera(); // تم إزالة هذا الاستدعاء
    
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

// معالجة الصورة المرفوعة
function processUploadedImage() {
    showLoading('جاري معالجة الصورة...');
    
    setTimeout(() => {
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        canvas.width = uploadedImage.naturalWidth;
        canvas.height = uploadedImage.naturalHeight;
        context.drawImage(uploadedImage, 0, 0);
        
        const imageData = context.getImageData(0, 0, canvas.width, canvas.height);
        
        // محاولة قراءة QR Code
        if (selectedCodeType === 'auto' || selectedCodeType === 'qr') {
            try {
                const qrCode = jsQR(imageData.data, imageData.width, imageData.height);
                if (qrCode) {
                    hideLoading();
                    showResult(qrCode.data, 'QR Code');
                    return;
                }
            } catch (error) {
                console.log('خطأ في قراءة QR:', error);
            }
        }
        
        // محاولة قراءة Barcode
        if ((selectedCodeType === 'auto' || selectedCodeType === 'barcode') && codeReader) {
            try {
                codeReader.decodeFromImageElement(uploadedImage)
                    .then(result => {
                        hideLoading();
                        if (result) {
                            showResult(result.text, result.format || 'Barcode');
                        } else {
                            alert('لم يتم العثور على أي كود في الصورة');
                        }
                    })
                    .catch(err => {
                        hideLoading();
                        alert('لم يتم العثور على أي كود في الصورة');
                    });
            } catch (error) {
                hideLoading();
                alert('خطأ في معالجة الصورة');
            }
        } else {
            hideLoading();
            alert('لم يتم العثور على أي كود في الصورة');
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

