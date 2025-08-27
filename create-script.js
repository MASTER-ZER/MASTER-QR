// متغيرات عامة
let currentBarcodeData = null;
let currentBarcodeType = 'barcode';
let currentBarcodeElement = null;

// عناصر DOM
const textInput = document.getElementById('textInput');
const barcodeTypeSelect = document.getElementById('barcodeType');
const exportFormatSelect = document.getElementById('exportFormat');
const showTextCheckbox = document.getElementById('showText');
const barcodeWidthRange = document.getElementById('barcodeWidth');
const barcodeHeightRange = document.getElementById('barcodeHeight');
const generateBtn = document.getElementById('generateBtn');
const downloadBtn = document.getElementById('downloadBtn');
const quickActions = document.getElementById('quickActions');

// عناصر الباركود
const barcodeCanvas = document.getElementById('barcodeCanvas');
const barcodeSvg = document.getElementById('barcodeSvg');
const qrcodeDiv = document.getElementById('qrcode');

// عناصر النص المخصص
const showCustomTextCheckbox = document.getElementById('showCustomText');
const customTextSettings = document.getElementById('customTextSettings');
const customTextInput = document.getElementById('customText');
const textFontSizeRange = document.getElementById('textFontSize');
const textFontWeightSelect = document.getElementById('textFontWeight');
const textColorInput = document.getElementById('textColor');
const colorPreview = document.getElementById('colorPreview');
const customTextDisplay = document.getElementById('customTextDisplay');

// عناصر المعلومات
const currentTypeDisplay = document.getElementById('currentType');
const currentSizeDisplay = document.getElementById('currentSize');

// عناصر التحميل
const loadingOverlay = document.getElementById('loadingOverlay');

// تهيئة نوع QR Code
qrcode = qrcode || {};

// تهيئة الصفحة
document.addEventListener('DOMContentLoaded', function() {
    initializePage();
    setupEventListeners();
    generateBarcode(); // توليد باركود افتراضي
});

// تهيئة الصفحة
function initializePage() {
    // تحديث قيم المنزلقات
    updateRangeValue({ target: barcodeWidthRange });
    updateRangeValue({ target: barcodeHeightRange });
    updateRangeValue({ target: textFontSizeRange });
    
    // تحديث معاينة اللون
    updateColorPreview();
    
    // إخفاء إعدادات النص المخصص في البداية
    customTextSettings.style.display = 'none';
}

// إعداد مستمعي الأحداث
function setupEventListeners() {
    // أحداث التوليد
    generateBtn.addEventListener('click', generateBarcode);
    downloadBtn.addEventListener('click', downloadBarcode);
    
    // أحداث تحديث القيم
    barcodeWidthRange.addEventListener('input', updateRangeValue);
    barcodeHeightRange.addEventListener('input', updateRangeValue);
    textFontSizeRange.addEventListener('input', updateRangeValue);
    
    // أحداث إعادة التوليد التلقائي
    const autoUpdateElements = [
        showTextCheckbox, barcodeWidthRange, barcodeHeightRange,
        barcodeTypeSelect, showCustomTextCheckbox, customTextInput,
        textFontSizeRange, textFontWeightSelect, textColorInput
    ];
    
    autoUpdateElements.forEach(element => {
        element.addEventListener('change', function() {
            if (currentBarcodeData) generateBarcode();
        });
        
        if (element.type === 'range' || element.tagName === 'TEXTAREA') {
            element.addEventListener('input', function() {
                if (currentBarcodeData) {
                    clearTimeout(this.updateTimeout);
                    this.updateTimeout = setTimeout(() => generateBarcode(), 300);
                }
            });
        }
    });
    
    // أحداث النص المخصص
    showCustomTextCheckbox.addEventListener('change', toggleCustomTextSettings);
    textColorInput.addEventListener('input', updateColorPreview);
    
    // أحداث لوحة المفاتيح
    textInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            generateBarcode();
        }
    });
}

// تبديل إعدادات النص المخصص
function toggleCustomTextSettings() {
    const isChecked = showCustomTextCheckbox.checked;
    
    if (isChecked) {
        customTextSettings.style.display = 'block';
        customTextSettings.style.animation = 'slideDown 0.3s ease';
    } else {
        customTextSettings.style.display = 'none';
        customTextDisplay.style.display = 'none';
    }
    
    if (currentBarcodeData) generateBarcode();
}

// تحديث قيم المنزلقات
function updateRangeValue(event) {
    const valueSpan = event.target.nextElementSibling;
    let value = event.target.value;
    
    if (event.target === textFontSizeRange) {
        value += 'px';
    }
    
    valueSpan.textContent = value;
}

// تحديث معاينة اللون
function updateColorPreview() {
    const color = textColorInput.value;
    colorPreview.textContent = color;
    colorPreview.style.borderColor = color + '40'; // شفافية 25%
}

// وظيفة توليد الباركود المحسنة
function generateBarcode() {
    const text = textInput.value.trim();
    const barcodeType = barcodeTypeSelect.value;
    
    if (!text) {
        alert('يرجى إدخال النص المراد تحويله إلى باركود');
        return;
    }
    
    // إظهار حالة التحميل
    showLoading('جاري إنشاء الباركود...');
    
    currentBarcodeType = barcodeType;
    currentBarcodeData = text;
    
    // تأخير صغير لإظهار التحميل
    setTimeout(() => {
        try {
            if (barcodeType === 'qrcode') {
                generateQRCode(text);
            } else {
                generateLinearBarcode(text);
            }
            
            // تحديث المعلومات
            updateBarcodeInfo();
            
            // إظهار أزرار التحميل والإجراءات
            downloadBtn.style.display = 'flex';
            quickActions.style.display = 'flex';
            
            // إضافة النص المخصص إذا كان مفعلاً
            if (showCustomTextCheckbox.checked) {
                addCustomText();
            } else {
                customTextDisplay.style.display = 'none';
            }
            
        } catch (error) {
            console.error('خطأ في توليد الباركود:', error);
            alert('حدث خطأ في توليد الباركود. يرجى المحاولة مرة أخرى.');
        } finally {
            hideLoading();
        }
    }, 500);
}

// توليد QR Code محسن
function generateQRCode(text) {
    // إخفاء العناصر الأخرى
    barcodeCanvas.style.display = 'none';
    barcodeSvg.style.display = 'none';
    
    // إظهار QR Code div
    qrcodeDiv.style.display = 'block';
    
    // مسح QR Code السابق
    qrcodeDiv.innerHTML = '';
    
    try {
        // إنشاء QR Code بإعدادات محسنة
        const typeNumber = 0; // تحديد تلقائي
        const errorCorrectionLevel = 'M'; // مستوى تصحيح متوسط
        const qr = qrcode(typeNumber, errorCorrectionLevel);
        qr.addData(text);
        qr.make();
        
        // إنشاء SVG مع تحسينات
        const cellSize = 4;
        const margin = 4;
        const svgTag = qr.createSvgTag({
            cellSize: cellSize,
            margin: margin,
            scalable: true
        });
        
        qrcodeDiv.innerHTML = svgTag;
        
        // تحسين مظهر QR Code
        const svg = qrcodeDiv.querySelector('svg');
        if (svg) {
            svg.style.maxWidth = '100%';
            svg.style.height = 'auto';
            svg.style.filter = 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))';
            svg.style.borderRadius = '8px';
        }
        
        currentBarcodeElement = qrcodeDiv;
        
    } catch (error) {
        console.error('خطأ في توليد QR Code:', error);
        throw new Error('فشل في توليد QR Code');
    }
}

// توليد الباركود الخطي محسن
function generateLinearBarcode(text) {
    // إخفاء العناصر الأخرى
    qrcodeDiv.style.display = 'none';
    barcodeCanvas.style.display = 'none';
    barcodeSvg.style.display = 'block';
    
    // تنظيف SVG
    barcodeSvg.innerHTML = '';
    
    try {
        const width = parseFloat(barcodeWidthRange.value);
        const height = parseInt(barcodeHeightRange.value);
        const showText = showTextCheckbox.checked;
        
        // توليد الباركود الخطي مع إعدادات محسنة
        JsBarcode(barcodeSvg, text, {
            format: "CODE128",
            width: width * 2,
            height: height,
            displayValue: showText,
            fontSize: 16,
            textAlign: "center",
            textPosition: "bottom",
            textMargin: 8,
            fontOptions: "bold",
            font: "Arial",
            background: "#FFFFFF",
            lineColor: "#000000",
            margin: 15,
            flat: false
        });
        
        // تحسين مظهر SVG
        barcodeSvg.style.filter = 'drop-shadow(0 4px 8px rgba(0,0,0,0.1))';
        barcodeSvg.style.borderRadius = '8px';
        
        currentBarcodeElement = barcodeSvg;
        
    } catch (error) {
        console.error('خطأ في توليد الباركود الخطي:', error);
        throw new Error('النص المدخل غير صالح للباركود الخطي. يرجى استخدام أرقام وحروف إنجليزية فقط.');
    }
}

// إضافة النص المخصص
function addCustomText() {
    const customText = customTextInput.value.trim();
    
    if (!customText) {
        customTextDisplay.style.display = 'none';
        return;
    }
    
    const fontSize = textFontSizeRange.value + 'px';
    const fontWeight = textFontWeightSelect.value;
    const color = textColorInput.value;
    
    customTextDisplay.textContent = customText;
    customTextDisplay.style.fontSize = fontSize;
    customTextDisplay.style.fontWeight = fontWeight;
    customTextDisplay.style.color = color;
    customTextDisplay.style.display = 'block';
    customTextDisplay.style.fontFamily = 'Arial, sans-serif';
    customTextDisplay.style.textShadow = '0 1px 2px rgba(0,0,0,0.1)';
}

// تحديث معلومات الباركود
function updateBarcodeInfo() {
    // تحديث النوع
    const typeText = currentBarcodeType === 'qrcode' ? 'QR Code' : 'Barcode خطي';
    currentTypeDisplay.textContent = typeText;
    
    // تحديث الحجم (تقديري)
    let sizeText = '-';
    if (currentBarcodeElement) {
        if (currentBarcodeType === 'qrcode') {
            sizeText = '200x200 px';
        } else {
            const width = Math.round(parseFloat(barcodeWidthRange.value) * 100);
            const height = barcodeHeightRange.value;
            sizeText = `${width}x${height} px`;
        }
    }
    currentSizeDisplay.textContent = sizeText;
}

// تحميل الباركود محسن
function downloadBarcode() {
    const format = exportFormatSelect.value;
    const timestamp = new Date().toISOString().slice(0, 19).replace(/:/g, '-');
    const filename = `master_qr_${currentBarcodeType}_${timestamp}`;
    
    showLoading('جاري تحضير التحميل...');
    
    setTimeout(() => {
        try {
            switch (format) {
                case 'pdf':
                    downloadAsPDF(filename);
                    break;
                case 'svg':
                    downloadAsSVG(filename);
                    break;
                default:
                    downloadAsImage(filename, format);
                    break;
            }
        } catch (error) {
            console.error('خطأ في تحميل الباركود:', error);
            alert('حدث خطأ في تحميل الباركود. يرجى المحاولة مرة أخرى.');
        } finally {
            hideLoading();
        }
    }, 500);
}

// تحميل كصورة محسن
function downloadAsImage(filename, format) {
    const container = document.createElement('div');
    container.style.cssText = `
        background: white;
        padding: 20px;
        display: inline-block;
        font-family: Arial, sans-serif;
    `;
    
    // إضافة الباركود
    const barcodeClone = currentBarcodeElement.cloneNode(true);
    container.appendChild(barcodeClone);
    
    // إضافة النص المخصص إذا كان موجوداً
    if (showCustomTextCheckbox.checked && customTextInput.value.trim()) {
        const customTextClone = customTextDisplay.cloneNode(true);
        customTextClone.style.marginTop = '10px';
        container.appendChild(customTextClone);
    }
    
    // إضافة العنصر مؤقتاً للصفحة
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    document.body.appendChild(container);
    
    // استخدام html2canvas للتحويل
    html2canvas(container, {
        backgroundColor: '#ffffff',
        scale: 2, // جودة عالية
        useCORS: true
    }).then(canvas => {
        // إزالة العنصر المؤقت
        document.body.removeChild(container);
        
        // تحميل الصورة
        const link = document.createElement('a');
        link.download = `${filename}.${format}`;
        link.href = canvas.toDataURL(`image/${format === 'jpg' ? 'jpeg' : 'png'}`, 0.95);
        link.click();
        
        // تأثير بصري للنجاح
        showSuccessMessage('تم تحميل الصورة بنجاح!');
    }).catch(error => {
        document.body.removeChild(container);
        throw error;
    });
}

// تحميل كـ PDF محسن
function downloadAsPDF(filename) {
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF();
    
    // إضافة عنوان احترافي
    pdf.setFontSize(20);
    pdf.setFont(undefined, 'bold');
    pdf.text('MASTER QR', 20, 25);
    
    pdf.setFontSize(12);
    pdf.setFont(undefined, 'normal');
    pdf.text(`Generated: ${new Date().toLocaleDateString('ar-EG')}`, 20, 35);
    pdf.text(`Type: ${currentBarcodeType === 'qrcode' ? 'QR Code' : 'Linear Barcode'}`, 20, 45);
    pdf.text(`Content: ${currentBarcodeData}`, 20, 55);
    
    // رسم خط فاصل
    pdf.setDrawColor(255, 215, 0);
    pdf.setLineWidth(1);
    pdf.line(20, 60, 190, 60);
    
    // إنشاء حاوي للباركود
    const container = document.createElement('div');
    container.style.cssText = `
        background: white;
        padding: 20px;
        display: inline-block;
        font-family: Arial, sans-serif;
        text-align: center;
    `;
    
    const barcodeClone = currentBarcodeElement.cloneNode(true);
    container.appendChild(barcodeClone);
    
    if (showCustomTextCheckbox.checked && customTextInput.value.trim()) {
        const customTextClone = customTextDisplay.cloneNode(true);
        customTextClone.style.marginTop = '10px';
        container.appendChild(customTextClone);
    }
    
    container.style.position = 'absolute';
    container.style.left = '-9999px';
    document.body.appendChild(container);
    
    html2canvas(container, {
        backgroundColor: '#ffffff',
        scale: 2
    }).then(canvas => {
        document.body.removeChild(container);
        
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = 150;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        
        pdf.addImage(imgData, 'PNG', 30, 70, imgWidth, imgHeight);
        
        // إضافة footer
        pdf.setFontSize(10);
        pdf.setTextColor(128, 128, 128);
        pdf.text('Generated by MASTER QR - Developed by EYAD MUHAMMED', 20, pdf.internal.pageSize.height - 15);
        
        pdf.save(`${filename}.pdf`);
        showSuccessMessage('تم تحميل ملف PDF بنجاح!');
    }).catch(error => {
        document.body.removeChild(container);
        throw error;
    });
}

// تحميل كـ SVG
function downloadAsSVG(filename) {
    if (currentBarcodeType !== 'barcode') {
        alert('تحميل SVG متاح فقط للباركود الخطي');
        return;
    }
    
    const svgData = new XMLSerializer().serializeToString(barcodeSvg);
    const blob = new Blob([svgData], { type: 'image/svg+xml' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.download = `${filename}.svg`;
    link.href = url;
    link.click();
    
    URL.revokeObjectURL(url);
    showSuccessMessage('تم تحميل ملف SVG بنجاح!');
}

// نسخ إلى الحافظة
function copyToClipboard() {
    if (!currentBarcodeElement) {
        alert('لا يوجد باركود للنسخ');
        return;
    }
    
    // نسخ النص الأصلي
    navigator.clipboard.writeText(currentBarcodeData).then(() => {
        showSuccessMessage('تم نسخ النص إلى الحافظة!');
    }).catch(() => {
        // طريقة بديلة
        const textArea = document.createElement('textarea');
        textArea.value = currentBarcodeData;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
        showSuccessMessage('تم نسخ النص إلى الحافظة!');
    });
}

// مشاركة الباركود
function shareBarcode() {
    if (!currentBarcodeData) {
        alert('لا يوجد باركود للمشاركة');
        return;
    }
    
    if (navigator.share) {
        navigator.share({
            title: 'MASTER QR - باركود مُنشأ',
            text: `باركود تم إنشاؤه باستخدام MASTER QR: ${currentBarcodeData}`,
            url: window.location.href
        }).catch(err => console.log('خطأ في المشاركة:', err));
    } else {
        // نسخ الرابط كبديل
        copyToClipboard();
    }
}

// طباعة الباركود
function printBarcode() {
    if (!currentBarcodeElement) {
        alert('لا يوجد باركود للطباعة');
        return;
    }
    
    const printWindow = window.open('', '_blank');
    const container = document.createElement('div');
    container.style.cssText = `
        text-align: center;
        padding: 20px;
        font-family: Arial, sans-serif;
    `;
    
    // إضافة عنوان
    const title = document.createElement('h2');
    title.textContent = 'MASTER QR';
    title.style.marginBottom = '20px';
    container.appendChild(title);
    
    // إضافة الباركود
    const barcodeClone = currentBarcodeElement.cloneNode(true);
    container.appendChild(barcodeClone);
    
    // إضافة النص المخصص
    if (showCustomTextCheckbox.checked && customTextInput.value.trim()) {
        const customTextClone = customTextDisplay.cloneNode(true);
        customTextClone.style.marginTop = '15px';
        container.appendChild(customTextClone);
    }
    
    // إضافة معلومات
    const info = document.createElement('div');
    info.style.marginTop = '20px';
    info.style.fontSize = '12px';
    info.style.color = '#666';
    info.innerHTML = `
        <p>النوع: ${currentBarcodeType === 'qrcode' ? 'QR Code' : 'Barcode خطي'}</p>
        <p>المحتوى: ${currentBarcodeData}</p>
        <p>تاريخ الإنشاء: ${new Date().toLocaleDateString('ar-EG')}</p>
        <p>تم الإنشاء بواسطة: MASTER QR - تطوير EYAD MUHAMMED</p>
    `;
    container.appendChild(info);
    
    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>طباعة الباركود - MASTER QR</title>
            <style>
                body { margin: 0; padding: 20px; }
                @media print {
                    body { margin: 0; }
                    .no-print { display: none; }
                }
            </style>
        </head>
        <body>
            ${container.outerHTML}
        </body>
        </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    
    setTimeout(() => {
        printWindow.print();
        printWindow.close();
    }, 500);
}

// العودة للصفحة الرئيسية
function goHome() {
    // تأثير انتقال سلس
    document.body.style.opacity = '0.7';
    document.body.style.transform = 'scale(0.95)';
    
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 300);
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

// عرض رسالة نجاح
function showSuccessMessage(message) {
    // إنشاء عنصر الرسالة
    const messageEl = document.createElement('div');
    messageEl.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: linear-gradient(45deg, #28a745, #20c997);
        color: white;
        padding: 15px 25px;
        border-radius: 25px;
        font-weight: bold;
        z-index: 10000;
        box-shadow: 0 10px 30px rgba(40, 167, 69, 0.3);
        animation: successPulse 0.5s ease;
    `;
    messageEl.textContent = message;
    
    // إضافة CSS للرسوم المتحركة
    const style = document.createElement('style');
    style.textContent = `
        @keyframes successPulse {
            0% { transform: translate(-50%, -50%) scale(0.8); opacity: 0; }
            50% { transform: translate(-50%, -50%) scale(1.1); opacity: 1; }
            100% { transform: translate(-50%, -50%) scale(1); opacity: 1; }
        }
    `;
    document.head.appendChild(style);
    
    document.body.appendChild(messageEl);
    
    // إزالة الرسالة بعد 3 ثوانٍ
    setTimeout(() => {
        messageEl.style.opacity = '0';
        messageEl.style.transform = 'translate(-50%, -50%) scale(0.8)';
        setTimeout(() => {
            document.body.removeChild(messageEl);
            document.head.removeChild(style);
        }, 300);
    }, 3000);
}

// معالجة الأخطاء العامة
window.addEventListener('error', function(e) {
    console.error('خطأ في الصفحة:', e.error);
    hideLoading();
    alert('حدث خطأ غير متوقع. يرجى إعادة تحميل الصفحة.');
});

// تحسين الأداء للهواتف المحمولة
if ('ontouchstart' in window) {
    document.addEventListener('touchstart', function() {}, {passive: true});
    
    // تحسين تجربة اللمس للأزرار
    const buttons = document.querySelectorAll('button, .quick-btn');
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

// تحسين الأداء - تأجيل الرسوم المتحركة الثقيلة
function optimizePerformance() {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const style = document.createElement('style');
        style.textContent = `
            *, *::before, *::after {
                animation-duration: 0.01ms !important;
                animation-iteration-count: 1 !important;
                transition-duration: 0.01ms !important;
            }
        `;
        document.head.appendChild(style);
    }
}

optimizePerformance();


// وظائف النصائح والأمثلة
function toggleTips() {
    const tipsToggle = document.querySelector('.tips-toggle');
    const tipsContent = document.getElementById('tipsContent');
    
    tipsToggle.classList.toggle('active');
    tipsContent.classList.toggle('show');
}

function applyTip(tipType) {
    const textInput = document.getElementById('textInput');
    let tipText = '';
    
    switch(tipType) {
        case 'wifi':
            tipText = 'WIFI:T:WPA;S:اسم_الشبكة;P:كلمة_المرور;;';
            break;
        case 'phone':
            tipText = 'tel:+201092376753';
            break;
        case 'sms':
            tipText = 'sms:+201092376753?body=مرحبا بك';
            break;
        case 'email':
            tipText = 'mailto:contact@example.com?subject=الموضوع&body=محتوى الرسالة';
            break;
        case 'whatsapp':
            tipText = 'https://wa.me/201092376753?text=مرحبا، أريد التواصل معك';
            break;
        case 'location':
            tipText = 'geo:30.0444,31.2357';
            break;
        case 'vcard':
            tipText = `BEGIN:VCARD
VERSION:3.0
FN:EYAD MUHAMMED
ORG:MASTER QR
TEL:+201092376753
EMAIL:contact@example.com
URL:https://masterqr.com
END:VCARD`;
            break;
        case 'event':
            tipText = `BEGIN:VEVENT
SUMMARY:اجتماع مهم
DTSTART:20250828T100000Z
DTEND:20250828T110000Z
DESCRIPTION:وصف الحدث
LOCATION:القاهرة، مصر
END:VEVENT`;
            break;
    }
    
    // تطبيق النص في حقل الإدخال
    textInput.value = tipText;
    
    // تأثير بصري
    textInput.style.background = 'linear-gradient(45deg, rgba(255, 215, 0, 0.1), rgba(255, 215, 0, 0.05))';
    textInput.style.borderColor = 'rgba(255, 215, 0, 0.5)';
    
    setTimeout(() => {
        textInput.style.background = '';
        textInput.style.borderColor = '';
    }, 2000);
    
    // إغلاق قسم النصائح
    const tipsToggle = document.querySelector('.tips-toggle');
    const tipsContent = document.getElementById('tipsContent');
    tipsToggle.classList.remove('active');
    tipsContent.classList.remove('show');
    
    // التمرير إلى حقل النص
    textInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // إظهار رسالة تأكيد
    showToast('تم تطبيق المثال بنجاح!', 'success');
}

// إظهار رسائل التنبيه
function showToast(message, type = 'info') {
    // إنشاء عنصر التنبيه
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-info-circle'}"></i>
            <span>${message}</span>
        </div>
    `;
    
    // إضافة التنبيه للصفحة
    document.body.appendChild(toast);
    
    // إظهار التنبيه
    setTimeout(() => {
        toast.classList.add('show');
    }, 100);
    
    // إخفاء التنبيه بعد 3 ثوان
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => {
            document.body.removeChild(toast);
        }, 300);
    }, 3000);
}

// تحسين دالة showResult لإضافة زر الانتقال للموقع
function showResult(content, type) {
    resultText.value = content;
    resultType.textContent = type;
    resultIcon.className = type.includes('QR') ? 'fas fa-qrcode result-icon' : 'fas fa-barcode result-icon';
    
    // إظهار/إخفاء زر الانتقال للموقع
    const browserBtn = document.querySelector('.browser-btn');
    if (isValidURL(content)) {
        browserBtn.style.display = 'flex';
        browserBtn.onclick = () => openInBrowser(content);
    } else {
        browserBtn.style.display = 'none';
    }
    
    // إظهار شاشة النتيجة
    hideAllScreens();
    resultScreen.style.display = 'block';
    setTimeout(() => {
        resultScreen.style.opacity = '1';
        resultScreen.style.transform = 'translateY(0)';
    }, 100);
    
    // تأثير النجاح
    showSuccessEffect();
}

// التحقق من صحة الرابط
function isValidURL(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return string.startsWith('http://') || string.startsWith('https://') || string.startsWith('www.');
    }
}

