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
    const menuToggle = document.getElementById("menu-toggle");
    if (menuToggle) {
        menuToggle.addEventListener("click", () => {
            document.body.classList.toggle("sidebar-expanded");
        });
    }

    const notifWrapper = document.getElementById("notification-wrapper");
    const notificationDropdown = document.getElementById(
        "notification-dropdown",
    );

    if (notifWrapper && notificationDropdown) {
        notifWrapper.addEventListener("click", (e) => {
            e.stopPropagation();
            notificationDropdown.classList.toggle("active");
        });

        window.addEventListener("click", (e) => {
            if (
                notificationDropdown.classList.contains("active") &&
                !notificationDropdown.contains(e.target) &&
                !notifWrapper.contains(e.target)
            ) {
                notificationDropdown.classList.remove("active");
            }
        });
    }

    const openNotificationsModalBtn = document.getElementById(
        "openNotificationsModal",
    );
    const notificationsModal = document.getElementById("notificationsModal");

    if (openNotificationsModalBtn && notificationsModal) {
        openNotificationsModalBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            notificationDropdown.classList.remove("active");
            openModal(notificationsModal);
        });
    }

    document.querySelectorAll(".notif-full-item.unread").forEach((item) => {
        item.addEventListener("click", async (e) => {
            if (e.target.closest(".delete-notif-btn")) return;

            const id = item.getAttribute("data-id");
            try {
                const res = await fetch(`/auth/mark_notification_read/${id}`, {
                    method: "POST",
                });
                const data = await res.json();

                if (data.success) {
                    item.classList.remove("unread");
                    const dot = item.querySelector(".unread-dot");
                    if (dot) dot.remove();

                    const badge = document.getElementById("notif-dot");
                    if (badge) {
                        let count = parseInt(badge.textContent);
                        if (count > 1) {
                            badge.textContent = count - 1;
                        } else {
                            badge.remove();
                        }
                    }

                    const dropdownItem = document.querySelector(
                        `.notification-dropdown .notif-item[data-id="${id}"]`,
                    );
                    if (dropdownItem) {
                        dropdownItem.classList.remove("unread-item");
                    }
                }
            } catch (err) {
                console.error("Failed to mark notification as read", err);
            }
        });
    });

    document.querySelectorAll(".delete-notif-btn").forEach((btn) => {
        btn.addEventListener("click", async (e) => {
            e.stopPropagation();
            if (!confirm("Are you sure you want to delete this notification?"))
                return;

            const id = btn.getAttribute("data-id");
            try {
                const res = await fetch(`/auth/delete_notification/${id}`, {
                    method: "DELETE",
                });
                const data = await res.json();

                if (data.success) {
                    const item = btn.closest(".notif-full-item");

                    if (item.classList.contains("unread")) {
                        const badge = document.getElementById("notif-dot");
                        if (badge) {
                            let count = parseInt(badge.textContent);
                            if (count > 1) {
                                badge.textContent = count - 1;
                            } else {
                                badge.remove();
                            }
                        }
                    }

                    item.remove();

                    const dropdownItem = document.querySelector(
                        `.notification-dropdown .notif-item[data-id="${id}"]`,
                    );
                    if (dropdownItem) {
                        dropdownItem.remove();
                    }
                }
            } catch (err) {
                console.error("Failed to delete notification", err);
            }
        });
    });

    function openModal(modal) {
        if (modal) modal.classList.add("active");
    }

    function closeModal(modal) {
        if (modal) modal.classList.remove("active");
    }

    const closeBtns = document.querySelectorAll(".close-modal");
    closeBtns.forEach((btn) => {
        btn.addEventListener("click", (e) => {
            closeModal(e.target.closest(".modal-overlay"));
        });
    });

    const profileTrigger = document.getElementById("profile-trigger");
    const settingsModal = document.getElementById("settingsModal");

    if (profileTrigger && settingsModal) {
        profileTrigger.addEventListener("click", () => {
            openModal(settingsModal);
        });
    }

    const forgotPasswordLink = document.getElementById("forgotPasswordLink");
    const openSendCode = document.getElementById("openSendCode");
    const sendCodeModal = document.getElementById("sendCodeModal");
    const verificationModal = document.getElementById("verificationModal");
    const resetPasswordModal = document.getElementById("resetPasswordModal");
    const successModal = document.getElementById("successModal");
    const privacyModal = document.getElementById("privacyModal");
    const termsModal = document.getElementById("termsModal");
    const feedbackModal = document.getElementById("feedbackModal");

    const allModals = [
        settingsModal,
        sendCodeModal,
        verificationModal,
        resetPasswordModal,
        successModal,
        privacyModal,
        termsModal,
        feedbackModal,
    ];

    allModals.forEach((modal) => {
        if (modal) {
            modal.addEventListener("click", (e) => {
                if (e.target === modal) {
                    closeModal(modal);
                }
            });
        }
    });

    if (forgotPasswordLink || openSendCode) {
        const trigger = forgotPasswordLink || openSendCode;
        trigger.addEventListener("click", (e) => {
            e.preventDefault();
            closeModal(settingsModal);
            setTimeout(() => openModal(sendCodeModal), 300);
        });
    }

    let resetEmail = "";

    const sendCodeForm = document.getElementById("sendCodeForm");
    if (sendCodeForm) {
        sendCodeForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            resetEmail = sendCodeForm.querySelector(
                "input[type='email']",
            ).value;
            const btn = sendCodeForm.querySelector("button");
            btn.textContent = "Sending...";

            try {
                const res = await fetch("/auth/send_reset_code", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: resetEmail }),
                });
                const data = await res.json();
                if (data.success) {
                    closeModal(document.getElementById("sendCodeModal"));
                    setTimeout(
                        () =>
                            openModal(
                                document.getElementById("verificationModal"),
                            ),
                        300,
                    );
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Network Error");
            } finally {
                btn.textContent = "Send Code";
            }
        });
    }

    const verificationForm = document.getElementById("verificationForm");
    if (verificationForm) {
        verificationForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const codeBoxes = verificationForm.querySelectorAll(".code-box");
            const code = Array.from(codeBoxes)
                .map((box) => box.value)
                .join("");

            try {
                const res = await fetch("/auth/verify_code", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ email: resetEmail, code: code }),
                });
                const data = await res.json();
                if (data.success) {
                    window.verifiedCode = code;
                    closeModal(document.getElementById("verificationModal"));
                    setTimeout(
                        () =>
                            openModal(
                                document.getElementById("resetPasswordModal"),
                            ),
                        300,
                    );
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Network Error");
            }
        });
    }

    const resetPasswordForm = document.getElementById("resetPasswordForm");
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

            try {
                const res = await fetch("/auth/reset_password", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: resetEmail,
                        code: window.verifiedCode,
                        password: inputs[0].value,
                    }),
                });
                const data = await res.json();
                if (data.success) {
                    closeModal(document.getElementById("resetPasswordModal"));
                    setTimeout(
                        () =>
                            openModal(document.getElementById("successModal")),
                        300,
                    );
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Network Error");
            }
        });
    }

    const profileUpdateForm = document.getElementById("profileUpdateForm");
    if (profileUpdateForm) {
        profileUpdateForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const btn = document.getElementById("saveProfileBtn");
            btn.textContent = "Saving...";

            const formData = new FormData(profileUpdateForm);

            try {
                const res = await fetch("/auth/update_profile", {
                    method: "POST",
                    body: formData,
                });
                const data = await res.json();
                if (data.success) {
                    window.location.reload();
                } else {
                    alert(data.message);
                }
            } catch (err) {
                alert("Network Error");
            } finally {
                btn.textContent = "Save Changes";
            }
        });
    }

    const closeSuccessModal = document.getElementById("closeSuccessModal");
    if (closeSuccessModal && successModal) {
        closeSuccessModal.addEventListener("click", () => {
            closeModal(successModal);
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

    const openPrivacyBtn = document.getElementById("openPrivacy");
    if (openPrivacyBtn && privacyModal) {
        openPrivacyBtn.addEventListener("click", (e) => {
            e.preventDefault();
            openModal(privacyModal);
        });
    }

    const openTermsBtn = document.getElementById("openTerms");
    if (openTermsBtn && termsModal) {
        openTermsBtn.addEventListener("click", (e) => {
            e.preventDefault();
            openModal(termsModal);
        });
    }

    const openFeedbackBtn = document.getElementById("openFeedback");
    if (openFeedbackBtn && feedbackModal) {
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
        star.addEventListener("mouseenter", () => {
            updateStars(index + 1);
        });

        star.parentElement.addEventListener("mouseleave", () => {
            updateStars(currentRating);
        });

        star.addEventListener("click", () => {
            currentRating = index + 1;
            updateStars(currentRating);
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

    const feedbackModalNode = document.getElementById("feedbackModal");
    if (feedbackModalNode) {
        const stars = feedbackModalNode.querySelectorAll(".star-rating i");
        let currentRating = 0;

        stars.forEach((star, index) => {
            star.addEventListener("click", async () => {
                currentRating = index + 1;

                stars.forEach((s, i) => {
                    if (i < currentRating) {
                        s.classList.add("active-star");
                        s.classList.replace("fa-regular", "fa-solid");
                    } else {
                        s.classList.remove("active-star");
                        s.classList.replace("fa-solid", "fa-regular");
                    }
                });

                try {
                    const res = await fetch("/submit_feedback", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ rating: currentRating }),
                    });
                    const data = await res.json();
                    if (data.success) {
                        alert("Thank you for your rating!");
                        feedbackModalNode.classList.remove("active");
                    }
                } catch (err) {
                    console.error(err);
                }
            });
        });
    }

    const currentPath = window.location.pathname;
    const navLinks = document.querySelectorAll("aside nav ul li a");
    navLinks.forEach((link) => {
        if (link.getAttribute("href") === currentPath) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });
});
