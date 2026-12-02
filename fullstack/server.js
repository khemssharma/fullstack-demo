const express = require("express");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;
const DATA_FILE = path.join(__dirname, "likes.json");

app.use(express.json());
app.use(express.static(__dirname));

function readLikes() {
    try {
        if (!fs.existsSync(DATA_FILE)) {
            fs.writeFileSync(DATA_FILE, JSON.stringify({ count: 0 }, null, 2));
        }

        const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
        return Number.isInteger(data.count) && data.count >= 0
            ? data.count
            : 0;
    } catch (error) {
        console.error("Could not read likes.json:", error);
        return 0;
    }
}

function writeLikes(count) {
    const tempFile = `${DATA_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify({ count }, null, 2));
    fs.renameSync(tempFile, DATA_FILE);
}

// Serve the main page from this same folder.
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// The iframe loads this page from the server (not srcdoc).
app.get("/preview", (req, res) => {
    res.set("Content-Type", "text/html; charset=utf-8");
    res.type("html").send(`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Like Counter</title>
<style>
    body { margin: 0; font-family: Arial, sans-serif; }
    .app { display: flex; height: 100vh; justify-content: center; align-items: center; }
    button { margin: 10px; padding: 8px 14px; font-size: 24px; cursor: pointer; }
    #count { font-size: 24px; }
</style>
</head>
<body>
<div class="app">
    <button id="likeButton" type="button" aria-label="Like">
        <span id="icon">ðŸ¤</span>
    </button>
    <span id="count">0</span>
</div>
<script>
    const button = document.getElementById("likeButton");
    const icon = document.getElementById("icon");
    const countElement = document.getElementById("count");

    // Remember this browser's like state across refreshes.
    let isLiked = localStorage.getItem("counterAppLiked") === "true";

    function render(count) {
        countElement.textContent = count;
        icon.textContent = isLiked ? "â¤ï¸" : "ðŸ¤";
        button.setAttribute("aria-pressed", String(isLiked));
    }

    async function loadCount() {
        const response = await fetch("/api/likes");
        if (!response.ok) throw new Error("Could not load likes");
        const data = await response.json();
        render(data.count);
    }

    button.addEventListener("click", async () => {
        button.disabled = true;
        try {
            const endpoint = isLiked ? "/api/unlike" : "/api/like";
            const response = await fetch(endpoint, { method: "POST" });
            if (!response.ok) throw new Error("Could not update like");

            const data = await response.json();
            isLiked = !isLiked;
            localStorage.setItem("counterAppLiked", String(isLiked));
            render(data.count);
        } catch (error) {
            console.error(error);
            alert("Could not update the like. Please try again.");
        } finally {
            button.disabled = false;
        }
    });

    loadCount().catch(error => {
        console.error(error);
        countElement.textContent = "Error";
    });
</script>
</body>
</html>`);
});

// Return the shared total count.
app.get("/api/likes", (req, res) => {
    res.json({ count: readLikes() });
});

// Increase the shared count.
app.post("/api/like", (req, res) => {
    const count = readLikes() + 1;
    try {
        writeLikes(count);
        res.json({ success: true, count });
    } catch (error) {
        console.error("Could not save like:", error);
        res.status(500).json({ error: "Could not save likes" });
    }
});

// Decrease the shared count without going below zero.
app.post("/api/unlike", (req, res) => {
    const count = Math.max(0, readLikes() - 1);
    try {
        writeLikes(count);
        res.json({ success: true, count });
    } catch (error) {
        console.error("Could not save unlike:", error);
        res.status(500).json({ error: "Could not save likes" });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});