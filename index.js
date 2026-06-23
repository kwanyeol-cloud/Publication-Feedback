document.addEventListener("DOMContentLoaded", () => {
    // Render lucide icons
    lucide.createIcons();

    // DOM Elements
    const body = document.body;
    const themeToggleBtn = document.getElementById("theme-toggle");
    const settingsToggleBtn = document.getElementById("settings-toggle");
    const settingsModal = document.getElementById("settings-modal");
    const closeModalBtn = document.getElementById("close-modal");
    const saveSettingsBtn = document.getElementById("save-settings");
    const clearSettingsBtn = document.getElementById("clear-settings");
    const settingsKeyInput = document.getElementById("settings-key-input");
    const settingsStatus = document.getElementById("settings-status");
    const settingsBadge = document.getElementById("settings-badge");

    const feedbackForm = document.getElementById("feedback-form");
    const web3FormsKeyHidden = document.getElementById("web3forms-access-key");
    const btnSubmit = document.getElementById("btn-submit");
    const submitSpinner = document.getElementById("submit-spinner");
    const btnClear = document.getElementById("btn-clear");

    // Contact Permission Radios and Phone container
    const contactRadios = document.getElementsByName("contact agreement");
    const phoneFieldContainer = document.getElementById("phone-field-container");
    const phoneInput = document.getElementById("usr-phone");

    // Validation Inputs
    const fieldsToValidate = [
        { id: "pub-title", errorId: "pub-title-error", required: true },
        { id: "pub-number", errorId: "pub-number-error", required: true },
        { id: "usr-name", errorId: "usr-name-error", required: true },
        { id: "usr-company", errorId: "usr-company-error", required: true },
        { id: "usr-country", errorId: "usr-country-error", required: true },
        { id: "usr-email", errorId: "usr-email-error", required: true, pattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
        { id: "usr-phone", errorId: "usr-phone-error", required: false } // Required condition updated dynamically
    ];

    // ==========================================
    // 1. Theme Configuration (Dark / Light Mode)
    // ==========================================
    const initTheme = () => {
        const savedTheme = localStorage.getItem("theme");
        if (savedTheme) {
            body.setAttribute("data-theme", savedTheme);
        } else if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
            body.setAttribute("data-theme", "dark");
        } else {
            body.setAttribute("data-theme", "light");
        }
    };

    const toggleTheme = () => {
        const currentTheme = body.getAttribute("data-theme");
        const newTheme = currentTheme === "dark" ? "light" : "dark";
        body.setAttribute("data-theme", newTheme);
        localStorage.setItem("theme", newTheme);
    };

    themeToggleBtn.addEventListener("click", toggleTheme);
    initTheme();

    // ==========================================
    // 2. Access Key Configuration (Web3Forms)
    // ==========================================
    const getAccessKey = () => {
        // First priority: config.js
        if (typeof CONFIG !== "undefined" && CONFIG.WEB3FORMS_ACCESS_KEY && CONFIG.WEB3FORMS_ACCESS_KEY.trim() !== "") {
            return CONFIG.WEB3FORMS_ACCESS_KEY.trim();
        }
        // Second priority: Local Storage
        return localStorage.getItem("web3forms_access_key") || "";
    };

    const updateAccessKeyUIState = () => {
        const key = getAccessKey();
        if (key) {
            web3FormsKeyHidden.value = key;
            settingsBadge.style.display = "none";
            settingsStatus.className = "status-indicator configured";
            settingsStatus.innerHTML = `<i data-lucide="check-circle-2" style="width:1.1rem;height:1.1rem;"></i> Key configured & ready.`;
            settingsKeyInput.value = key.replace(/.(?=.{4})/g, "*"); // Masking key for safety in input display
        } else {
            web3FormsKeyHidden.value = "";
            settingsBadge.style.display = "flex";
            settingsStatus.className = "status-indicator not-configured";
            settingsStatus.innerHTML = `<i data-lucide="alert-triangle" style="width:1.1rem;height:1.1rem;"></i> Access Key is missing. Forms cannot be submitted.`;
            settingsKeyInput.value = "";
        }
        lucide.createIcons();
    };

    // Open/Close Modal
    const openSettingsModal = () => {
        const actualKey = localStorage.getItem("web3forms_access_key") || "";
        if (actualKey) {
            settingsKeyInput.value = actualKey;
        } else if (typeof CONFIG !== "undefined" && CONFIG.WEB3FORMS_ACCESS_KEY) {
            settingsKeyInput.value = CONFIG.WEB3FORMS_ACCESS_KEY;
        } else {
            settingsKeyInput.value = "";
        }
        settingsModal.style.display = "flex";
        settingsKeyInput.focus();
    };

    const closeSettingsModal = () => {
        settingsModal.style.display = "none";
        updateAccessKeyUIState();
    };

    settingsToggleBtn.addEventListener("click", openSettingsModal);
    closeModalBtn.addEventListener("click", closeSettingsModal);
    
    // Close modal on outer click
    settingsModal.addEventListener("click", (e) => {
        if (e.target === settingsModal) closeSettingsModal();
    });

    // Save Access Key
    saveSettingsBtn.addEventListener("click", () => {
        const inputVal = settingsKeyInput.value.trim();
        if (!inputVal) {
            showToast("Please enter an Access Key before saving.", "warning");
            return;
        }
        localStorage.setItem("web3forms_access_key", inputVal);
        showToast("Access Key saved successfully!", "success");
        closeSettingsModal();
    });

    // Clear Access Key
    clearSettingsBtn.addEventListener("click", () => {
        localStorage.removeItem("web3forms_access_key");
        if (typeof CONFIG !== "undefined") {
            CONFIG.WEB3FORMS_ACCESS_KEY = ""; // reset temporary key memory
        }
        showToast("Access Key cleared.", "info");
        closeSettingsModal();
    });

    // Initialize UI Key status
    updateAccessKeyUIState();

    // ==========================================
    // 3. Dynamic Field Control (Contact & Phone)
    // ==========================================
    const evaluateContactPermission = () => {
        let selectedVal = "No";
        for (const radio of contactRadios) {
            if (radio.checked) {
                selectedVal = radio.value;
                break;
            }
        }

        const phoneConfig = fieldsToValidate.find(f => f.id === "usr-phone");

        if (selectedVal === "Call") {
            phoneFieldContainer.classList.add("show");
            phoneInput.setAttribute("required", "required");
            phoneConfig.required = true;
        } else {
            phoneFieldContainer.classList.remove("show");
            phoneInput.removeAttribute("required");
            phoneConfig.required = false;
            // Clean up error state if field is hidden
            const parent = phoneInput.closest(".floating-label-group");
            if (parent) parent.classList.remove("error");
        }
    };

    for (const radio of contactRadios) {
        radio.addEventListener("change", evaluateContactPermission);
    }

    // ==========================================
    // 4. Form Validation Logic
    // ==========================================
    const validateField = (config) => {
        const input = document.getElementById(config.id);
        if (!input) return true;
        
        const parent = input.closest(".floating-label-group");
        let isValid = true;
        const val = input.value.trim();

        if (config.required && val === "") {
            isValid = false;
        } else if (val !== "" && config.pattern && !config.pattern.test(val)) {
            isValid = false;
        }

        if (!isValid) {
            if (parent) parent.classList.add("error");
        } else {
            if (parent) parent.classList.remove("error");
        }

        return isValid;
    };

    // Add live blur event validation for smoother UX
    fieldsToValidate.forEach(config => {
        const input = document.getElementById(config.id);
        if (input) {
            input.addEventListener("blur", () => {
                validateField(config);
            });
            input.addEventListener("input", () => {
                const parent = input.closest(".floating-label-group");
                if (parent && parent.classList.contains("error")) {
                    validateField(config);
                }
            });
        }
    });

    const validateForm = () => {
        let isFormValid = true;
        fieldsToValidate.forEach(config => {
            // Re-check requirements (e.g. Phone could have changed)
            if (config.id === "usr-phone") {
                config.required = phoneInput.hasAttribute("required");
            }
            const isFieldValid = validateField(config);
            if (!isFieldValid) {
                isFormValid = false;
            }
        });
        return isFormValid;
    };

    // ==========================================
    // 5. Toast System Notification
    // ==========================================
    const showToast = (message, type = "info") => {
        const container = document.getElementById("toast-container");
        const toast = document.createElement("div");
        toast.className = `toast ${type}`;

        let iconName = "info";
        if (type === "success") iconName = "check-circle";
        if (type === "error") iconName = "alert-circle";
        if (type === "warning") iconName = "alert-triangle";

        toast.innerHTML = `
            <i data-lucide="${iconName}"></i>
            <span>${message}</span>
        `;

        container.appendChild(toast);
        lucide.createIcons();

        // Auto remove toast
        setTimeout(() => {
            toast.style.animation = "toastSlideIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) reverse forwards";
            setTimeout(() => {
                toast.remove();
            }, 300);
        }, 4000);
    };

    // ==========================================
    // 6. Form Submission Handling
    // ==========================================
    feedbackForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        // 1. Check Access Key
        const key = getAccessKey();
        if (!key) {
            showToast("Email sending Access Key is not configured. Please open Settings (gear icon) to configure it.", "error");
            openSettingsModal();
            return;
        }

        // 2. Validate Form
        if (!validateForm()) {
            showToast("Please fill in all required fields correctly.", "error");
            // Scroll to the first error
            const firstError = document.querySelector(".floating-label-group.error");
            if (firstError) {
                firstError.scrollIntoView({ behavior: "smooth", block: "center" });
            }
            return;
        }

        // 3. Prepare payload and submit
        btnSubmit.disabled = true;
        submitSpinner.style.display = "block";
        
        // Grab form data
        const formData = new FormData(feedbackForm);
        
        // Ensure the access key is up-to-date in the form payload
        formData.set("access_key", key);

        // Customize the Email Body by appending custom meta or details if needed
        // Web3Forms automatically parses FormData, so it's ready.

        try {
            const response = await fetch("https://api.web3forms.com/submit", {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            if (data.success) {
                showToast("Feedback submitted successfully! Thank you.", "success");
                feedbackForm.reset();
                evaluateContactPermission(); // Reset phone view states
                // Clear validation error classes if any
                document.querySelectorAll(".floating-label-group").forEach(el => el.classList.remove("error"));
            } else {
                showToast(data.message || "Failed to submit feedback. Please try again.", "error");
            }
        } catch (error) {
            console.error("Submission Error:", error);
            showToast("An error occurred while transmitting your feedback. Please check your internet connection.", "error");
        } finally {
            btnSubmit.disabled = false;
            submitSpinner.style.display = "none";
        }
    });

    // ==========================================
    // 7. Clear Form Control
    // ==========================================
    btnClear.addEventListener("click", () => {
        // Confirmation is not strictly required but we can clear directly
        feedbackForm.reset();
        
        // Remove error classes
        document.querySelectorAll(".floating-label-group").forEach(el => {
            el.classList.remove("error");
        });
        
        // Evaluate fields
        evaluateContactPermission();
        showToast("Form cleared.", "info");
    });
});
