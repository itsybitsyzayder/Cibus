document.addEventListener("DOMContentLoaded", () => {
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("active");
                } else {
                    entry.target.classList.remove("active");
                }
            });
        },
        { threshold: 0.1 },
    );

    document
        .querySelectorAll(".reveal-left, .reveal-right, .reveal-bottom")
        .forEach((el) => {
            observer.observe(el);
        });

    const loginBtn = document.querySelector(".login-btn");
    const signupBtn = document.querySelector(".signup-btn");
    const loginBtn2 = document.querySelector(".login-btn2");
    const signupBtn2 = document.querySelector(".signup-btn2");
    const loginModal = document.getElementById("loginModal");
    const signupModal = document.getElementById("signupModal");
    const closeBtns = document.querySelectorAll(".close-modal");
    const switchToSignup = document.getElementById("switchToSignup");
    const switchToLogin = document.getElementById("switchToLogin");

    function openModal(modal) {
        if (modal) modal.classList.add("active");
    }

    function closeModal(modal) {
        if (modal) modal.classList.remove("active");
    }

    if (loginBtn)
        loginBtn.addEventListener("click", () => openModal(loginModal));
    if (signupBtn)
        signupBtn.addEventListener("click", () => openModal(signupModal));
    if (loginBtn2)
        loginBtn2.addEventListener("click", () => openModal(loginModal));
    if (signupBtn2)
        signupBtn2.addEventListener("click", () => openModal(signupModal));

    closeBtns.forEach((btn) => {
        btn.addEventListener("click", (e) => {
            closeModal(e.target.closest(".modal-overlay"));
        });
    });

    if (switchToSignup) {
        switchToSignup.addEventListener("click", (e) => {
            e.preventDefault();
            closeModal(loginModal);
            setTimeout(() => openModal(signupModal), 300);
        });
    }

    if (switchToLogin) {
        switchToLogin.addEventListener("click", (e) => {
            e.preventDefault();
            closeModal(signupModal);
            setTimeout(() => openModal(loginModal), 300);
        });
    }

    const mainLoginForm = document.getElementById("mainLoginForm");
    const mainSignupForm = document.getElementById("mainSignupForm");

    if (mainSignupForm) {
        mainSignupForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const name = document.getElementById("signupName").value;
            const email = document.getElementById("signupEmail").value;
            const password = document.getElementById("signupPassword").value;
            const confirm = document.getElementById("signupConfirm").value;
            const errorSpan = document.getElementById("signupError");
            const successSpan = document.getElementById("signupSuccess");

            errorSpan.textContent = "";
            successSpan.textContent = "";

            if (password !== confirm) {
                errorSpan.textContent = "Passwords do not match.";
                return;
            }

            if (password.length <= 7) {
                errorSpan.textContent =
                    "Password must be at least 8 characters long.";
                return;
            }

            const strongPasswordRegex =
                /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).{8,}$/;
            if (!strongPasswordRegex.test(password)) {
                errorSpan.textContent =
                    "Password needs at least one uppercase letter, lowercase letter, number, and special character.";
                return;
            }

            try {
                const response = await fetch("/auth/signup", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        full_name: name,
                        email: email,
                        password: password,
                    }),
                });

                const data = await response.json();

                if (data.success) {
                    successSpan.textContent = data.message;
                    mainSignupForm.reset();

                    setTimeout(() => {
                        document.getElementById("switchToLogin").click();
                        successSpan.textContent = "";
                    }, 2000);
                } else {
                    errorSpan.textContent = data.message;
                }
            } catch (error) {
                errorSpan.textContent =
                    "A network error occurred. Please try again.";
            }
        });
    }

    if (mainLoginForm) {
        mainLoginForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const email = document.getElementById("loginEmail").value;
            const password = document.getElementById("loginPassword").value;
            const errorSpan = document.getElementById("loginError");

            errorSpan.textContent = "";

            try {
                const response = await fetch("/auth/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: email, password: password }),
                });

                const data = await response.json();

                if (data.success) {
                    window.location.href = data.redirect_url;
                } else {
                    errorSpan.textContent = data.message;
                }
            } catch (error) {
                errorSpan.textContent =
                    "A network error occurred. Please try again.";
            }
        });
    }

    const forgotPasswordLink = document.getElementById("forgotPasswordLink");
    const sendCodeModal = document.getElementById("sendCodeModal");
    const verificationModal = document.getElementById("verificationModal");
    const resetPasswordModal = document.getElementById("resetPasswordModal");
    const successModal = document.getElementById("successModal");
    const closeSuccessModal = document.getElementById("closeSuccessModal");

    const sendCodeForm = document.getElementById("sendCodeForm");
    const verificationForm = document.getElementById("verificationForm");
    const resetPasswordForm = document.getElementById("resetPasswordForm");

    let resetEmail = "";
    let verifiedCode = "";

    if (forgotPasswordLink) {
        forgotPasswordLink.addEventListener("click", (e) => {
            e.preventDefault();
            closeModal(loginModal);
            setTimeout(() => openModal(sendCodeModal), 300);
        });
    }

    if (sendCodeForm) {
        sendCodeForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            resetEmail = sendCodeForm.querySelector(
                "input[type='email']",
            ).value;
            const btn = sendCodeForm.querySelector("button");
            const originalText = btn.textContent;
            btn.textContent = "Sending...";
            btn.disabled = true;

            try {
                const res = await fetch("/auth/send_reset_code", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: resetEmail }),
                });
                const data = await res.json();
                if (data.success) {
                    closeModal(sendCodeModal);
                    setTimeout(() => openModal(verificationModal), 300);
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Network Error");
            } finally {
                btn.textContent = originalText;
                btn.disabled = false;
            }
        });
    }

    if (verificationForm) {
        verificationForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const codeBoxes = verificationForm.querySelectorAll(".code-box");
            const code = Array.from(codeBoxes)
                .map((box) => box.value)
                .join("");

            const btn = verificationForm.querySelector("button");
            btn.textContent = "Verifying...";
            btn.disabled = true;

            try {
                const res = await fetch("/auth/verify_code", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: resetEmail, code: code }),
                });
                const data = await res.json();
                if (data.success) {
                    verifiedCode = code;
                    closeModal(verificationModal);
                    setTimeout(() => openModal(resetPasswordModal), 300);
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Network Error");
            } finally {
                btn.textContent = "Enter Code";
                btn.disabled = false;
            }
        });
    }

    if (resetPasswordForm) {
        resetPasswordForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const inputs = resetPasswordForm.querySelectorAll(
                "input[type='password']",
            );
            if (inputs[0].value !== inputs[1].value) {
                alert("Passwords do not match!");
                return;
            }

            const btn = resetPasswordForm.querySelector("button");
            btn.textContent = "Resetting...";
            btn.disabled = true;

            try {
                const res = await fetch("/auth/reset_password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: resetEmail,
                        code: verifiedCode,
                        password: inputs[0].value,
                    }),
                });
                const data = await res.json();
                if (data.success) {
                    closeModal(resetPasswordModal);
                    setTimeout(() => openModal(successModal), 300);
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Network Error");
            } finally {
                btn.textContent = "Reset Password";
                btn.disabled = false;
            }
        });
    }

    if (closeSuccessModal) {
        closeSuccessModal.addEventListener("click", () => {
            closeModal(successModal);
            setTimeout(() => openModal(loginModal), 300);
        });
    }

    const codeBoxes = document.querySelectorAll(".code-box");
    codeBoxes.forEach((box, index) => {
        box.addEventListener("input", (e) => {
            if (e.target.value.length === 1 && index < codeBoxes.length - 1) {
                codeBoxes[index + 1].focus();
            }
        });
    });

    const privacyModal = document.getElementById("privacyModal");
    const termsModal = document.getElementById("termsModal");
    const feedbackModal = document.getElementById("feedbackModal");
    const openPrivacyBtns = document.querySelectorAll("#openPrivacy");
    const openTermsBtns = document.querySelectorAll("#openTerms");
    const openFeedbackBtn = document.getElementById("openFeedback");

    openPrivacyBtns.forEach((btn) =>
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            openModal(privacyModal);
        }),
    );
    openTermsBtns.forEach((btn) =>
        btn.addEventListener("click", (e) => {
            e.preventDefault();
            openModal(termsModal);
        }),
    );

    if (openFeedbackBtn) {
        openFeedbackBtn.addEventListener("click", (e) => {
            e.preventDefault();
            openModal(feedbackModal);
        });
    }

    const stars = document.querySelectorAll(".star-rating i");
    let currentRating = 0;

    function updateStars(rating) {
        stars.forEach((star, index) => {
            if (index < rating) {
                star.classList.add("active-star");
                star.classList.replace("fa-regular", "fa-solid");
            } else {
                star.classList.remove("active-star");
                star.classList.replace("fa-solid", "fa-regular");
            }
        });
    }

    stars.forEach((star, index) => {
        star.addEventListener("mouseenter", () => updateStars(index + 1));
        star.parentElement.addEventListener("mouseleave", () =>
            updateStars(currentRating),
        );
        star.addEventListener("click", async () => {
            currentRating = index + 1;
            updateStars(currentRating);
            try {
                const res = await fetch("/submit_feedback", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ rating: currentRating }),
                });
                const data = await res.json();
                if (data.success) {
                    alert("Thank you for your rating!");
                    closeModal(feedbackModal);
                }
            } catch (err) {
                console.error("Feedback error", err);
            }
        });
    });

    window.addEventListener("click", (e) => {
        if (e.target === loginModal) closeModal(loginModal);
        if (e.target === signupModal) closeModal(signupModal);
        if (e.target === sendCodeModal) closeModal(sendCodeModal);
        if (e.target === verificationModal) closeModal(verificationModal);
        if (e.target === resetPasswordModal) closeModal(resetPasswordModal);
        if (e.target === successModal) closeModal(successModal);
        if (e.target === privacyModal) closeModal(privacyModal);
        if (e.target === termsModal) closeModal(termsModal);
        if (e.target === feedbackModal) closeModal(feedbackModal);
    });

    const faqs = document.querySelectorAll(".question");
    faqs.forEach((faq) => {
        faq.addEventListener("click", () => {
            faqs.forEach((item) => {
                if (item !== faq) {
                    item.classList.remove("open");
                }
            });
            faq.classList.toggle("open");
        });
    });

    const contactForm = document.getElementById("contactForm");
    if (contactForm) {
        contactForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const inputs = contactForm.querySelectorAll("input");
            const textarea = contactForm.querySelector("textarea");
            const payload = {
                name: inputs[0] ? inputs[0].value : "",
                email: inputs[1] ? inputs[1].value : "",
                subject: inputs[2]
                    ? inputs[2].value
                    : inputs.length === 2
                      ? inputs[1].value
                      : "",
                message: textarea ? textarea.value : "",
            };
            try {
                const res = await fetch("/submit_ticket", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify(payload),
                });
                const data = await res.json();
                alert(data.message);
                if (data.success) contactForm.reset();
            } catch (err) {
                alert("Network error.");
            }
        });
    }

    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll(
        "header nav ul li a, footer .links .footer-col nav ul li a",
    );
    navLinks.forEach((link) => {
        const linkPath = link.getAttribute("href");
        if (
            linkPath === currentPath ||
            (linkPath === "/" && currentPath === "")
        ) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });

    const bugReportForm = document.getElementById("bugReportForm");
    if (bugReportForm) {
        bugReportForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const submitBtn = bugReportForm.querySelector(".submit-btn");
            const originalText = submitBtn.textContent;
            submitBtn.textContent = "Submitting...";
            submitBtn.disabled = true;

            const formData = new FormData(bugReportForm);

            try {
                const res = await fetch("/submit_bug_report", {
                    method: "POST",
                    body: formData,
                });
                const data = await res.json();
                alert(data.message);
                if (data.success) {
                    bugReportForm.reset();
                }
            } catch (err) {
                alert("Network error. Please try again later.");
            } finally {
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }
        });
    }
});
