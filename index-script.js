// تهيئة الصفحة
document.addEventListener('DOMContentLoaded', function() {
    initializeAnimations();
    setupInteractiveEffects();
    setupResponsiveHandling();
});

// تهيئة الرسوم المتحركة
function initializeAnimations() {
    // تأثير ظهور البطاقات تدريجياً
    const cards = document.querySelectorAll('.feature-card');
    cards.forEach((card, index) => {
        card.style.opacity = '0';
        card.style.transform = 'translateY(50px)';
        
        setTimeout(() => {
            card.style.transition = 'all 0.8s ease';
            card.style.opacity = '1';
            card.style.transform = 'translateY(0)';
        }, 500 + (index * 200));
    });

    // تأثير ظهور الشعار
    const logo = document.querySelector('.logo-circle');
    if (logo) {
        logo.style.opacity = '0';
        logo.style.transform = 'scale(0.5)';
        
        setTimeout(() => {
            logo.style.transition = 'all 1s ease';
            logo.style.opacity = '1';
            logo.style.transform = 'scale(1)';
        }, 200);
    }

    // تأثير ظهور العنوان
    const title = document.querySelector('.main-title');
    if (title) {
        title.style.opacity = '0';
        title.style.transform = 'translateY(-30px)';
        
        setTimeout(() => {
            title.style.transition = 'all 0.8s ease';
            title.style.opacity = '1';
            title.style.transform = 'translateY(0)';
        }, 600);
    }
}

// إعداد التأثيرات التفاعلية
function setupInteractiveEffects() {
    // تأثير الماوس على البطاقات
    const cards = document.querySelectorAll('.feature-card');
    cards.forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-15px) scale(1.02)';
            
            // تأثير الإضاءة
            const icon = this.querySelector('.card-icon');
            if (icon) {
                icon.style.boxShadow = '0 0 30px rgba(255, 215, 0, 0.6)';
            }
        });

        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
            
            const icon = this.querySelector('.card-icon');
            if (icon) {
                icon.style.boxShadow = '';
            }
        });

        // تأثير النقر
        card.addEventListener('mousedown', function() {
            this.style.transform = 'translateY(-10px) scale(0.98)';
        });

        card.addEventListener('mouseup', function() {
            this.style.transform = 'translateY(-15px) scale(1.02)';
        });
    });

    // تأثير الشعار التفاعلي
    const logo = document.querySelector('.logo-circle');
    if (logo) {
        logo.addEventListener('mouseenter', function() {
            this.style.transform = 'scale(1.1)';
            this.style.boxShadow = '0 0 60px rgba(255, 215, 0, 0.8), 0 0 100px rgba(255, 215, 0, 0.6)';
        });

        logo.addEventListener('mouseleave', function() {
            this.style.transform = 'scale(1)';
            this.style.boxShadow = '0 0 40px rgba(255, 215, 0, 0.6), 0 0 80px rgba(255, 215, 0, 0.4)';
        });
    }

    // تأثير زر واتساب
    const whatsappBtn = document.querySelector('.whatsapp-btn-float');
    if (whatsappBtn) {
        whatsappBtn.addEventListener('mouseenter', function() {
            this.style.transform = 'scale(1.15) rotate(5deg)';
        });

        whatsappBtn.addEventListener('mouseleave', function() {
            this.style.transform = 'scale(1) rotate(0deg)';
        });
    }
}

// وظائف التنقل
function goToCreate() {
    // تأثير انتقال سلس
    document.body.style.opacity = '0.7';
    document.body.style.transform = 'scale(0.95)';
    
    setTimeout(() => {
        window.location.href = 'create.html';
    }, 300);
}

function goToRead() {
    // تأثير انتقال سلس
    document.body.style.opacity = '0.7';
    document.body.style.transform = 'scale(0.95)';
    
    setTimeout(() => {
        window.location.href = 'read_barcode.html';
    }, 300);
}

// إعداد التعامل مع الشاشات المختلفة
function setupResponsiveHandling() {
    // تحديث الرسوم المتحركة حسب حجم الشاشة
    function updateAnimationsForScreen() {
        const isMobile = window.innerWidth <= 768;
        const cards = document.querySelectorAll('.feature-card');
        
        if (isMobile) {
            // تقليل التأثيرات على الهواتف لتحسين الأداء
            cards.forEach(card => {
                card.addEventListener('touchstart', function() {
                    this.style.transform = 'translateY(-5px) scale(1.01)';
                });

                card.addEventListener('touchend', function() {
                    this.style.transform = 'translateY(0) scale(1)';
                });
            });
        }
    }

    // تشغيل عند تحميل الصفحة وتغيير حجم النافذة
    updateAnimationsForScreen();
    window.addEventListener('resize', updateAnimationsForScreen);
}

// تأثيرات إضافية للخلفية
function createParticleEffect() {
    const container = document.querySelector('.background-effects');
    
    // إنشاء جزيئات متحركة
    for (let i = 0; i < 20; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.cssText = `
            position: absolute;
            width: 2px;
            height: 2px;
            background: rgba(255, 215, 0, 0.6);
            border-radius: 50%;
            pointer-events: none;
            animation: particleFloat ${5 + Math.random() * 5}s linear infinite;
            left: ${Math.random() * 100}%;
            top: ${Math.random() * 100}%;
            animation-delay: ${Math.random() * 5}s;
        `;
        container.appendChild(particle);
    }
}

// إضافة CSS للجزيئات
const particleStyle = document.createElement('style');
particleStyle.textContent = `
    @keyframes particleFloat {
        0% {
            transform: translateY(0px) rotate(0deg);
            opacity: 0;
        }
        10% {
            opacity: 1;
        }
        90% {
            opacity: 1;
        }
        100% {
            transform: translateY(-100vh) rotate(360deg);
            opacity: 0;
        }
    }
    
    .particle {
        box-shadow: 0 0 6px rgba(255, 215, 0, 0.8);
    }
`;
document.head.appendChild(particleStyle);

// تشغيل تأثير الجزيئات
setTimeout(createParticleEffect, 1000);

// تأثير التمرير السلس
function smoothScroll() {
    const links = document.querySelectorAll('a[href^="#"]');
    links.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const target = document.querySelector(this.getAttribute('href'));
            if (target) {
                target.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });
            }
        });
    });
}

// تشغيل التمرير السلس
smoothScroll();

// تأثير اللمس للهواتف
if ('ontouchstart' in window) {
    document.addEventListener('touchstart', function() {}, {passive: true});
    
    // تحسين الأداء للهواتف
    const cards = document.querySelectorAll('.feature-card');
    cards.forEach(card => {
        card.addEventListener('touchstart', function() {
            this.classList.add('touch-active');
        }, {passive: true});
        
        card.addEventListener('touchend', function() {
            setTimeout(() => {
                this.classList.remove('touch-active');
            }, 150);
        }, {passive: true});
    });
}

// إضافة CSS للمس
const touchStyle = document.createElement('style');
touchStyle.textContent = `
    .touch-active {
        transform: translateY(-5px) scale(1.01) !important;
        transition: all 0.2s ease !important;
    }
`;
document.head.appendChild(touchStyle);

// تحسين الأداء - تأجيل الرسوم المتحركة الثقيلة
function optimizePerformance() {
    // تقليل الرسوم المتحركة إذا كان المستخدم يفضل ذلك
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

