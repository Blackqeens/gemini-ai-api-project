// ============================================================
// CHATBOT
// ============================================================

document.addEventListener("DOMContentLoaded", function () {

    const userInput = document.getElementById("userInput");
    const sendBtn = document.getElementById("sendBtn");
    const chatMessages = document.getElementById("chatMessages");

    // API backend chatbot
    const API_URL = "http://localhost:3000/api/chat";

    // Riwayat percakapan
    const conversation = [];

    function tambahPesan(role, text) {
        const bubble = document.createElement("div");
        bubble.className = role === "user"
            ? "bubble user-bubble"
            : "bubble bot-bubble";

        bubble.textContent = text;
        chatMessages.appendChild(bubble);
        chatMessages.scrollTop = chatMessages.scrollHeight;

        return bubble;
    }

    window.kirimPesan = async function () {

        if (!userInput || !chatMessages || !sendBtn) {
            console.error("Elemen chatbot tidak ditemukan.");
            return;
        }

        const pesan = userInput.value.trim();

        if (pesan === "" || sendBtn.disabled) {
            return;
        }

        tambahPesan("user", pesan);

        conversation.push({
            role: "user",
            text: pesan
        });

        userInput.value = "";
        userInput.disabled = true;
        sendBtn.disabled = true;

        const loadingBubble = tambahPesan("model", "Sedang mengetik...");

        try {
            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    conversation: conversation
                })
            });

            let data = {};

            try {
                data = await response.json();
            } catch (error) {
                throw new Error("Respons server tidak valid.");
            }

            if (!response.ok) {
                throw new Error(
                    data.message || "Gagal menghubungi server chatbot."
                );
            }

            const jawaban =
                typeof data.result === "string" && data.result.trim()
                    ? data.result.trim()
                    : "Maaf, saya belum dapat memberikan jawaban saat ini.";

            loadingBubble.textContent = jawaban;

            conversation.push({
                role: "model",
                text: jawaban
            });

        } catch (error) {
            console.error("Chatbot error:", error);

            loadingBubble.textContent =
                "Maaf, chatbot sedang mengalami kendala. Pastikan server chatbot berjalan di port 3000.";

        } finally {
            userInput.disabled = false;
            sendBtn.disabled = false;
            userInput.focus();
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }
    };

    if (sendBtn) {
        sendBtn.addEventListener("click", function () {
            window.kirimPesan();
        });
    }

    if (userInput) {
        userInput.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                event.preventDefault();
                window.kirimPesan();
            }
        });
    }

    // ========================================================
    // DRAG & DROP CHATBOX VERTIKAL
    // ========================================================

    const chatBox = document.querySelector(".chat-box");
    const chatHeader = document.querySelector(".chat-box h3");

    let isDragging = false;
    let startY = 0;
    let initialY = 0;

    if (chatHeader && chatBox) {

        const computedStyle = window.getComputedStyle(chatBox);

        if (computedStyle.position === "fixed") {

            chatHeader.style.cursor = "move";

            chatHeader.addEventListener("mousedown", function (event) {

                isDragging = true;
                startY = event.clientY;

                const rect = chatBox.getBoundingClientRect();
                initialY = rect.top;

                chatBox.style.bottom = "auto";
                chatBox.style.top = `${initialY}px`;

                event.preventDefault();
            });

            document.addEventListener("mousemove", function (event) {

                if (!isDragging) {
                    return;
                }

                const dy = event.clientY - startY;
                let newY = initialY + dy;

                const maxTop = 10;
                const maxBottom =
                    window.innerHeight - chatBox.offsetHeight - 10;

                newY = Math.max(
                    maxTop,
                    Math.min(newY, maxBottom)
                );

                chatBox.style.top = `${newY}px`;
            });

            document.addEventListener("mouseup", function () {
                isDragging = false;
            });
        }
    }
});
