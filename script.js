class LanguageTranslator {
    constructor() {
        this.languages = this.getLanguages();
        this.translationHistory = JSON.parse(localStorage.getItem('translationHistory')) || [];
        this.isTranslating = false;
        this.init();
    }

    getLanguages() {
        return [
            { code: 'auto', name: 'Auto Detect' },
            { code: 'en', name: 'English' },
            { code: 'es', name: 'Spanish' },
            { code: 'fr', name: 'French' },
            { code: 'de', name: 'German' },
            { code: 'it', name: 'Italian' },
            { code: 'pt', name: 'Portuguese' },
            { code: 'ru', name: 'Russian' },
            { code: 'ja', name: 'Japanese' },
            { code: 'ko', name: 'Korean' },
            { code: 'zh', name: 'Chinese' },
            { code: 'ar', name: 'Arabic' },
            
            // Indian Languages
            { code: 'hi', name: 'Hindi' },
            { code: 'ta', name: 'Tamil' },
            { code: 'te', name: 'Telugu' },
            { code: 'kn', name: 'Kannada' },
            { code: 'ml', name: 'Malayalam' },
            { code: 'bn', name: 'Bengali' },
            { code: 'mr', name: 'Marathi' },
            { code: 'gu', name: 'Gujarati' },
            { code: 'pa', name: 'Punjabi' },
            { code: 'or', name: 'Odia' },
            { code: 'ur', name: 'Urdu' },
            { code: 'sa', name: 'Sanskrit' }
        ];
    }

    init() {
        this.populateLanguageDropdowns();
        this.setupEventListeners();
        this.loadTranslationHistory();
        this.setDefaultLanguages();
    }

    populateLanguageDropdowns() {
        const fromSelect = document.getElementById('from-language');
        const toSelect = document.getElementById('to-language');

        // Clear existing options
        fromSelect.innerHTML = '';
        toSelect.innerHTML = '';

        this.languages.forEach(lang => {
            const option1 = new Option(lang.name, lang.code);
            const option2 = new Option(lang.name, lang.code);
            
            fromSelect.add(option1);
            toSelect.add(option2);
        });
    }

    setDefaultLanguages() {
        document.getElementById('from-language').value = 'auto';
        document.getElementById('to-language').value = 'hi'; // Default to Hindi
    }

    setupEventListeners() {
        // Translate button
        document.getElementById('translate-btn').addEventListener('click', () => {
            this.translateText();
        });

        // Swap languages
        document.getElementById('swap-languages').addEventListener('click', () => {
            this.swapLanguages();
        });

        // Input text events
        const inputText = document.getElementById('input-text');
        inputText.addEventListener('input', () => {
            this.updateCharCount();
            this.autoDetectLanguage();
        });

        // Enter key to translate
        inputText.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.key === 'Enter') {
                this.translateText();
            }
        });

        // Clear input
        document.getElementById('clear-input').addEventListener('click', () => {
            this.clearInput();
        });

        // Copy buttons
        document.getElementById('copy-input').addEventListener('click', () => {
            this.copyToClipboard('input-text');
        });

        document.getElementById('copy-output').addEventListener('click', () => {
            this.copyToClipboard('output-text');
        });

        // Text-to-speech buttons
        document.getElementById('speak-input').addEventListener('click', () => {
            this.speakText('input-text', document.getElementById('from-language').value);
        });

        document.getElementById('speak-output').addEventListener('click', () => {
            this.speakText('output-text', document.getElementById('to-language').value);
        });

        // Auto-translate on language change if text exists
        document.getElementById('from-language').addEventListener('change', () => {
            if (inputText.value.trim() && !this.isTranslating) {
                setTimeout(() => this.translateText(), 500);
            }
        });

        document.getElementById('to-language').addEventListener('change', () => {
            if (inputText.value.trim() && !this.isTranslating) {
                setTimeout(() => this.translateText(), 500);
            }
        });
    }

    async translateText() {
        if (this.isTranslating) return;

        const inputText = document.getElementById('input-text').value.trim();
        const fromLang = document.getElementById('from-language').value;
        const toLang = document.getElementById('to-language').value;

        if (!inputText) {
            this.showNotification('Please enter some text to translate', 'error');
            return;
        }

        if (fromLang === toLang && fromLang !== 'auto') {
            document.getElementById('output-text').value = inputText;
            this.showNotification('Source and target languages are the same');
            this.saveToHistory(inputText, inputText, fromLang, toLang);
            return;
        }

        this.isTranslating = true;
        this.showLoading(true);

        try {
            const startTime = Date.now();
            const translatedText = await this.performTranslation(inputText, fromLang, toLang);
            const endTime = Date.now();
            
            document.getElementById('output-text').value = translatedText;
            document.getElementById('translation-time').textContent = `Translated in ${endTime - startTime}ms`;
            
            this.saveToHistory(inputText, translatedText, fromLang, toLang);
            this.showNotification('Translation completed successfully!');
            
        } catch (error) {
            console.error('Translation error:', error);
            this.showNotification('Translation failed. Please try again.', 'error');
            document.getElementById('output-text').value = 'Translation failed. Please check your internet connection and try again.';
        } finally {
            this.showLoading(false);
            this.isTranslating = false;
        }
    }

    async performTranslation(text, fromLang, toLang) {
        // Try Google Translate API first (more reliable)
        try {
            return await this.translateWithGoogleAPI(text, fromLang, toLang);
        } catch (error) {
            console.log('Google API failed, trying MyMemory...');
            try {
                return await this.translateWithMyMemory(text, fromLang, toLang);
            } catch (error2) {
                console.log('MyMemory failed, trying fallback...');
                return await this.fallbackTranslation(text, fromLang, toLang);
            }
        }
    }

    async translateWithGoogleAPI(text, fromLang, toLang) {
        // Using Google Translate API (more reliable)
        const source = fromLang === 'auto' ? 'auto' : fromLang;
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${source}&tl=${toLang}&dt=t&q=${encodeURIComponent(text)}`;
        
        const response = await fetch(url);
        
        if (!response.ok) {
            throw new Error('Google API request failed');
        }
        
        const data = await response.json();
        
        if (data && data[0] && data[0][0] && data[0][0][0]) {
            return data[0].map(item => item[0]).join('');
        } else {
            throw new Error('Invalid response from Google API');
        }
    }

    async translateWithMyMemory(text, fromLang, toLang) {
        const source = fromLang === 'auto' ? '' : fromLang;
        const response = await fetch(
            `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${source}|${toLang}`
        );
        
        if (!response.ok) {
            throw new Error('Network response was not ok');
        }
        
        const data = await response.json();
        
        if (data.responseStatus === 200 && data.responseData && data.responseData.translatedText) {
            return data.responseData.translatedText;
        } else {
            throw new Error(data.responseDetails || 'Translation failed');
        }
    }

    async fallbackTranslation(text, fromLang, toLang) {
        // Enhanced fallback with more phrases and better matching
        const commonTranslations = {
            'en-hi': {
                'hello': 'नमस्ते',
                'thank you': 'धन्यवाद',
                'good morning': 'शुभ प्रभात',
                'good afternoon': 'शुभ दोपहर',
                'good evening': 'शुभ संध्या',
                'good night': 'शुभ रात्रि',
                'how are you': 'आप कैसे हैं',
                'what is your name': 'आपका नाम क्या है',
                'my name is': 'मेरा नाम है',
                'welcome': 'स्वागत है',
                'please': 'कृपया',
                'sorry': 'माफ़ कीजिए',
                'yes': 'हाँ',
                'no': 'नहीं',
                'water': 'पानी',
                'food': 'भोजन',
                'love': 'प्यार',
                'friend': 'दोस्त',
                'family': 'परिवार',
                'home': 'घर',
                'school': 'स्कूल',
                'work': 'काम',
                'beautiful': 'सुंदर',
                'happy': 'खुश',
                'sad': 'दुखी',
                'today': 'आज',
                'tomorrow': 'कल',
                'yesterday': 'कल'
            },
            'hi-en': {
                'नमस्ते': 'hello',
                'धन्यवाद': 'thank you',
                'शुभ प्रभात': 'good morning',
                'शुभ दोपहर': 'good afternoon',
                'शुभ संध्या': 'good evening',
                'शुभ रात्रि': 'good night',
                'आप कैसे हैं': 'how are you',
                'आपका नाम क्या है': 'what is your name',
                'मेरा नाम है': 'my name is',
                'स्वागत है': 'welcome',
                'कृपया': 'please',
                'माफ़ कीजिए': 'sorry',
                'हाँ': 'yes',
                'नहीं': 'no',
                'पानी': 'water',
                'भोजन': 'food',
                'प्यार': 'love',
                'दोस्त': 'friend',
                'परिवार': 'family',
                'घर': 'home',
                'स्कूल': 'school',
                'काम': 'work',
                'सुंदर': 'beautiful',
                'खुश': 'happy',
                'दुखी': 'sad',
                'आज': 'today',
                'कल': 'tomorrow',
                'बिता कल': 'yesterday'
            },
            'en-es': {
                'hello': 'hola',
                'thank you': 'gracias',
                'good morning': 'buenos días',
                'how are you': 'cómo estás',
                'welcome': 'bienvenido',
                'yes': 'sí',
                'no': 'no',
                'water': 'agua',
                'food': 'comida',
                'love': 'amor'
            },
            'en-fr': {
                'hello': 'bonjour',
                'thank you': 'merci',
                'good morning': 'bonjour',
                'how are you': 'comment allez-vous',
                'welcome': 'bienvenue',
                'yes': 'oui',
                'no': 'non',
                'water': 'eau',
                'food': 'nourriture',
                'love': 'amour'
            }
        };

        const key = `${fromLang === 'auto' ? 'en' : fromLang}-${toLang}`;
        const translationMap = commonTranslations[key];
        
        if (translationMap) {
            const lowerText = text.toLowerCase().trim();
            
            // Try exact match first
            if (translationMap[lowerText]) {
                return translationMap[lowerText];
            }
            
            // Try partial match for longer texts
            for (const [phrase, translation] of Object.entries(translationMap)) {
                if (lowerText.includes(phrase)) {
                    return translation;
                }
            }
        }

        throw new Error('Translation not available in fallback dictionary');
    }

    autoDetectLanguage() {
        const inputText = document.getElementById('input-text').value.trim();
        const fromSelect = document.getElementById('from-language');
        
        if (fromSelect.value !== 'auto' || !inputText) return;

        // Simple language detection based on characters
        if (inputText.length > 2) {
            let detectedLang = 'en'; // default to English
            
            // Indian language detection
            if (/[\u0900-\u097F]/.test(inputText)) detectedLang = 'hi'; // Hindi
            else if (/[\u0B80-\u0BFF]/.test(inputText)) detectedLang = 'ta'; // Tamil
            else if (/[\u0C00-\u0C7F]/.test(inputText)) detectedLang = 'te'; // Telugu
            else if (/[\u0C80-\u0CFF]/.test(inputText)) detectedLang = 'kn'; // Kannada
            else if (/[\u0D00-\u0D7F]/.test(inputText)) detectedLang = 'ml'; // Malayalam
            else if (/[\u0980-\u09FF]/.test(inputText)) detectedLang = 'bn'; // Bengali
            // Add other language detection patterns as needed
            
            // Update the UI to show detected language
            this.showNotification(`Detected language: ${this.getLanguageName(detectedLang)}`);
        }
    }

    swapLanguages() {
        const fromSelect = document.getElementById('from-language');
        const toSelect = document.getElementById('to-language');
        const inputText = document.getElementById('input-text');
        const outputText = document.getElementById('output-text');

        // Swap selected languages
        const tempLang = fromSelect.value;
        fromSelect.value = toSelect.value === 'auto' ? 'auto' : toSelect.value;
        toSelect.value = tempLang === 'auto' ? 'en' : tempLang;

        // Swap texts if output has meaningful content
        if (outputText.value && outputText.value !== 'Translation failed. Please check your internet connection and try again.') {
            const tempText = inputText.value;
            inputText.value = outputText.value;
            outputText.value = tempText;
            this.updateCharCount();
        }

        // Animate swap button
        const swapBtn = document.getElementById('swap-languages');
        swapBtn.style.transform = 'rotate(180deg)';
        setTimeout(() => {
            swapBtn.style.transform = 'rotate(0deg)';
        }, 300);
    }

    updateCharCount() {
        const inputText = document.getElementById('input-text');
        const charCount = document.querySelector('.char-count');
        if (charCount) {
            charCount.textContent = `${inputText.value.length} characters`;
        }
    }

    clearInput() {
        document.getElementById('input-text').value = '';
        document.getElementById('output-text').value = '';
        this.updateCharCount();
        this.showNotification('Text cleared');
    }

    copyToClipboard(elementId) {
        const textarea = document.getElementById(elementId);
        
        if (!textarea.value.trim()) {
            this.showNotification('No text to copy', 'error');
            return;
        }

        textarea.select();
        textarea.setSelectionRange(0, 99999);

        try {
            navigator.clipboard.writeText(textarea.value).then(() => {
                this.showNotification('Text copied to clipboard!');
            }).catch(() => {
                // Fallback for older browsers
                document.execCommand('copy');
                this.showNotification('Text copied to clipboard!');
            });
        } catch (err) {
            this.showNotification('Failed to copy text', 'error');
        }
    }

    speakText(elementId, langCode) {
        const text = document.getElementById(elementId).value;
        
        if (!text) {
            this.showNotification('No text to speak', 'error');
            return;
        }

        if ('speechSynthesis' in window) {
            // Cancel any ongoing speech
            window.speechSynthesis.cancel();

            const utterance = new SpeechSynthesisUtterance(text);
            
            // Set language based on language code
            const langMap = {
                'en': 'en-US',
                'es': 'es-ES',
                'fr': 'fr-FR',
                'de': 'de-DE',
                'it': 'it-IT',
                'hi': 'hi-IN',
                'ta': 'ta-IN',
                'te': 'te-IN',
                'kn': 'kn-IN',
                'ml': 'ml-IN',
                'bn': 'bn-IN',
                'mr': 'mr-IN',
                'gu': 'gu-IN',
                'pa': 'pa-IN',
                'ja': 'ja-JP',
                'ko': 'ko-KR',
                'zh': 'zh-CN',
                'ar': 'ar-SA',
                'ru': 'ru-RU',
                'pt': 'pt-BR'
            };

            utterance.lang = langMap[langCode] || 'en-US';
            utterance.rate = 0.8;
            utterance.pitch = 1;
            utterance.volume = 1;
            
            utterance.onend = () => {
                this.showNotification('Speech finished');
            };
            
            utterance.onerror = (event) => {
                console.error('Speech synthesis error:', event);
                this.showNotification('Speech synthesis failed', 'error');
            };
            
            window.speechSynthesis.speak(utterance);
            this.showNotification('Speaking...');
        } else {
            this.showNotification('Text-to-speech not supported in your browser', 'error');
        }
    }

    saveToHistory(original, translated, fromLang, toLang) {
        const historyItem = {
            original,
            translated,
            fromLang,
            toLang,
            timestamp: new Date().toLocaleString()
        };

        this.translationHistory.unshift(historyItem);
        
        // Keep only last 10 items
        if (this.translationHistory.length > 10) {
            this.translationHistory = this.translationHistory.slice(0, 10);
        }

        localStorage.setItem('translationHistory', JSON.stringify(this.translationHistory));
        this.loadTranslationHistory();
    }

    loadTranslationHistory() {
        const historyList = document.getElementById('history-list');
        
        if (!historyList) return;

        if (this.translationHistory.length === 0) {
            historyList.innerHTML = '<p style="text-align: center; color: #666; padding: 20px;">No recent translations</p>';
            return;
        }

        historyList.innerHTML = this.translationHistory.map(item => `
            <div class="history-item">
                <div class="history-text">
                    <div class="history-from">
                        <strong>${this.getLanguageName(item.fromLang)}:</strong><br>
                        ${this.truncateText(item.original, 50)}
                    </div>
                    <div class="history-to">
                        <strong>${this.getLanguageName(item.toLang)}:</strong><br>
                        ${this.truncateText(item.translated, 50)}
                    </div>
                </div>
                <div class="history-meta">
                    <span>${item.timestamp}</span>
                    <button onclick="translator.deleteHistoryItem('${item.timestamp}')" class="action-btn" style="padding: 2px 8px; font-size: 12px;">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    }

    truncateText(text, maxLength) {
        if (text.length <= maxLength) return text;
        return text.substring(0, maxLength) + '...';
    }

    deleteHistoryItem(timestamp) {
        this.translationHistory = this.translationHistory.filter(item => item.timestamp !== timestamp);
        localStorage.setItem('translationHistory', JSON.stringify(this.translationHistory));
        this.loadTranslationHistory();
        this.showNotification('Translation deleted from history');
    }

    getLanguageName(code) {
        const lang = this.languages.find(l => l.code === code);
        return lang ? lang.name : code;
    }

    showLoading(show) {
        const spinner = document.getElementById('loading-spinner');
        if (spinner) {
            spinner.style.display = show ? 'flex' : 'none';
        }
    }

    showNotification(message, type = 'success') {
        const notification = document.getElementById('notification');
        if (!notification) return;

        notification.textContent = message;
        notification.className = `notification ${type} show`;
        
        setTimeout(() => {
            notification.classList.remove('show');
        }, 3000);
    }
}

// Initialize the translator when the page loads
document.addEventListener('DOMContentLoaded', () => {
    window.translator = new LanguageTranslator();
});

// Demo function for testing
function loadDemoTranslation() {
    const inputText = document.getElementById('input-text');
    const fromSelect = document.getElementById('from-language');
    const toSelect = document.getElementById('to-language');
    
    if (inputText && fromSelect && toSelect) {
        inputText.value = 'Hello, how are you today?';
        fromSelect.value = 'en';
        toSelect.value = 'hi';
        
        if (window.translator) {
            window.translator.updateCharCount();
        }
    }
}

// Export for module use
if (typeof module !== 'undefined' && module.exports) {
    module.exports = LanguageTranslator;
}