
const express = require("express");
const cors = require("cors");
const fs = require("fs");

const app = express();

app.use(cors());
app.use(express.json());

const FILE = "./likes.json";

// Read count
function getLikes() {
    if (!fs.existsSync(FILE)) {
        fs.writeFileSync(FILE, JSON.stringify({ count: 0 }));
    }

    return JSON.parse(fs.readFileSync(FILE, "utf8"));
}

// Save count
function saveLikes(count) {
    fs.writeFileSync(FILE, JSON.stringify({ count }));
}

// Get likes
app.get("/likes", (req, res) => {
    res.json(getLikes());
});

// Increment likes
app.post("/like", (req, res) => {
    const data = getLikes();

    data.count++;

    saveLikes(data.count);

    res.json({
        success: true,
        count: data.count
    });
});

// Decrement likes
app.post("/unlike", (req, res) => {
    const data = getLikes();

    data.count = Math.max(0, data.count - 1);

    saveLikes(data.count);

    res.json({
        success: true,
        count: data.count
    });
});

app.listen(5000, () => {
    console.log("Express server running on port 5000");
});
