
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const app = express();
const PORT = 3000;

// ==========================================
// SERVER SETUP
// ==========================================

app.use(cors());
app.use(express.json());

// Serve the FarmTrack frontend files (HTML, CSS, JS, icons, manifest).
app.use(express.static(__dirname));

console.log(
    "Pl@ntNet API key loaded:",
    Boolean(process.env.PLANTNET_API_KEY)
);

// ==========================================
// IMAGE UPLOAD SETTINGS
// ==========================================

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    },
    fileFilter: (req, file, callback) => {

        if (
            file.mimetype === "image/jpeg" ||
            file.mimetype === "image/png"
        ) {
            callback(null, true);
        } else {
            callback(
                new Error("Please upload a JPG or PNG image.")
            );
        }
    }
});

// ==========================================
// TEST SERVER
// ==========================================

app.get("/", (req, res) => {
    res.send("FarmTrack AI Server is running!");
});

// ==========================================
// PL@NTNET PLANT IDENTIFICATION
// ==========================================

app.post(
    "/identify",
    upload.single("plantImage"),
    async (req, res) => {

        try {

            // CHECK PHOTO
            if (!req.file) {
                return res.status(400).json({
                    error: "Please upload a plant image."
                });
            }

            // GET API KEY
            const apiKey = process.env.PLANTNET_API_KEY;

            if (!apiKey) {
                return res.status(500).json({
                    error: "Pl@ntNet API key is missing."
                });
            }

            // PREPARE IMAGE
            const formData = new FormData();

            formData.append(
                "images",
                new Blob([req.file.buffer], {
                    type: req.file.mimetype
                }),
                req.file.originalname
            );

            formData.append("organs", "auto");

            // PREPARE API URL
            const url = new URL(
                "https://my-api.plantnet.org/v2/identify/all"
            );

            url.searchParams.set("api-key", apiKey);
            url.searchParams.set("lang", "en");
            url.searchParams.set("include-related-images", "true");
            url.searchParams.set("nb-results", "5");

            // SEND REQUEST
            const response = await fetch(url, {
                method: "POST",
                body: formData
            });

            const data = await response.json();

            // CHECK API RESPONSE
            if (!response.ok) {

                console.error("Pl@ntNet error:", data);

                return res.status(response.status).json({
                    error:
                        data.message ||
                        data.error ||
                        "Pl@ntNet identification failed."
                });
            }

            // CHECK RESULTS
            if (!data.results || data.results.length === 0) {
                return res.json({
                    results: [],
                    message: "No plant identification was found."
                });
            }

            console.log("Pl@ntNet identification successful.");

            // SEND RESULTS TO FARMTRACK
            res.json(data);

        } catch (error) {

            console.error("Server error:", error);

            res.status(500).json({
                error: "Something went wrong during identification."
            });
        }
    }
);

// ==========================================
// ERROR HANDLING
// ==========================================

app.use((error, req, res, next) => {

    if (error instanceof multer.MulterError) {
        return res.status(400).json({
            error: "Image upload failed. Please use an image under 10 MB."
        });
    }

    if (error) {
        return res.status(400).json({
            error: error.message || "Something went wrong."
        });
    }

    next();
});

// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {

    console.log(
        `FarmTrack server running at http://localhost:${PORT}`
    );

});