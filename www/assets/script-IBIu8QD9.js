
/* ==========================================
   FARMTRACK - COMPLETE JAVASCRIPT
========================================== */


/* ==========================================
   1. STORAGE AND GLOBAL VARIABLES
========================================== */

let crops = loadStorage("farmCrops", []);
let recentDiagnoses = loadStorage("farmDiagnoses", []);
let problemLibrary = loadStorage("farmProblemLibrary", []);

let currentWateringFrequency = "Every 3 Days";
let currentCropPhoto = "";
let currentCropPhotoFile = null;

let currentPhotoFile = null;
let currentPhotoData = "";
let currentDiagnosis = null;
let cameraStream = null;
let viewingSavedProblem = false;


/* ==========================================
   2. STORAGE HELPER
========================================== */

function loadStorage(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch (error) {
        console.error("Could not read saved data:", error);
        return fallback;
    }
}

function saveStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.error("Could not save data:", error);
        showMessage("Storage is full. Try using a smaller photo.");
        return false;
    }
}

function showMessage(message) {
    const messageBox = document.getElementById("message");

    if (messageBox) {
        messageBox.textContent = message;
    }
}


/* ==========================================
   3. PAGE NAVIGATION
========================================== */

function showPage(feature) {
    const pages = [
        "home-page",
        "photo-diagnosis-page",
        "problem-library-page",
        "crop-records-page",
        "add-crop-page",
        "crop-details-page",
        "farming-alerts-page",
        "weather-forecast-page"
    ];

    pages.forEach(id => {
        const page = document.getElementById(id);

        if (page) {
            page.style.display = "none";
        }
    });

    const photoMain = document.getElementById("photo-diagnosis-main");
    const resultsPage = document.getElementById("diagnosis-results-page");

    if (photoMain) photoMain.style.display = "block";
    if (resultsPage) resultsPage.style.display = "none";

    const pageMap = {
        "Home": "home-page",
        "Photo Diagnosis": "photo-diagnosis-page",
        "Problem Library": "problem-library-page",
        "Crop Records": "crop-records-page",
        "Add New Crop": "add-crop-page",
        "Crop Details": "crop-details-page",
        "Farming Alerts": "farming-alerts-page",
        "Weather Forecast": "weather-forecast-page"
    };

    const selectedPage = document.getElementById(pageMap[feature]);

    if (selectedPage) {
        selectedPage.style.display = "block";
    }

    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.remove("active");
    });

    const navNames = {
        "Home": "Home",
        "Photo Diagnosis": "Photo Diagnosis",
        "Problem Library": "Problem Library",
        "Crop Records": "Crop Records",
        "Farming Alerts": "Farming Alerts",
        "Weather Forecast": "Weather"
    };

    const activeButton = [...document.querySelectorAll(".nav-item")]
        .find(button => {
            const label = button.querySelector(".nav-label");
            return label && label.textContent.trim() === navNames[feature];
        });

    if (activeButton) {
        activeButton.classList.add("active");
    }

    if (feature === "Home") {
        displayCrops();
        displayRecentDiagnoses();
    }

    if (feature === "Crop Records") {
        displayCropRecords();
    }

    if (feature === "Problem Library") {
        displayProblemLibrary();
    }

    if (feature === "Farming Alerts") {
        displayFarmingAlerts();
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}


/* ==========================================
   4. ADD NEW CROP PAGE
========================================== */

function openAddCropPage() {
    const nameInput = document.getElementById("new-crop-type");
    const dateInput = document.getElementById("planting-date");
    const photoInput = document.getElementById("crop-photo");
    const photoPreview = document.getElementById("crop-photo-preview");
    const uploadButton = document.querySelector(".crop-photo-button");
    const harvestDate = document.getElementById("expected-harvest-date");

    if (nameInput) nameInput.value = "";
    if (dateInput) dateInput.value = "";
    if (photoInput) photoInput.value = "";

    if (photoPreview) {
        photoPreview.src = "";
        photoPreview.style.display = "none";
    }

    // Show the upload button again
    if (uploadButton) {
        uploadButton.style.display = "flex";
    }

    if (harvestDate) {
        harvestDate.textContent = "Select a planting date to calculate.";
    }

    currentCropPhoto = "";
    currentCropPhotoFile = null;
    currentWateringFrequency = "Every 3 Days";

    document.querySelectorAll(".watering-option").forEach(button => {
        button.classList.remove("active");

        if (button.textContent.trim() === "Every 3 Days") {
            button.classList.add("active");
        }
    });

    showPage("Add New Crop");
}

/* ==========================================
   5. CROP PHOTO PREVIEW
========================================== */

function previewCropPhoto(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please choose an image file.");
        event.target.value = "";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        alert("Please choose an image smaller than 10 MB.");
        event.target.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function (e) {
        const preview = document.getElementById("crop-photo-preview");
        const uploadButton = document.querySelector(".crop-photo-button");

        if (!preview) return;

        preview.src = e.target.result;
        preview.style.display = "block";

        // Hide the upload button after the photo is selected
        if (uploadButton) {
            uploadButton.style.display = "none";
        }

        currentCropPhotoFile = file;
        currentCropPhoto = e.target.result;
    };

    reader.onerror = function () {
        alert("The photo could not be loaded. Please try again.");
    };

    reader.readAsDataURL(file);
}

/* ==========================================
   6. COMPRESS PHOTOS
========================================== */

function compressPhoto(file, maxSize = 1000, quality = 0.75) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = function (event) {
            const image = new Image();

            image.onload = function () {
                let width = image.width;
                let height = image.height;

                if (width > maxSize || height > maxSize) {
                    const ratio = Math.min(maxSize / width, maxSize / height);
                    width = Math.round(width * ratio);
                    height = Math.round(height * ratio);
                }

                const canvas = document.createElement("canvas");
                canvas.width = width;
                canvas.height = height;

                const context = canvas.getContext("2d");
                context.drawImage(image, 0, 0, width, height);

                resolve(canvas.toDataURL("image/jpeg", quality));
            };

            image.onerror = () => reject(new Error("Could not process image."));
            image.src = event.target.result;
        };

        reader.onerror = () => reject(new Error("Could not read image."));
        reader.readAsDataURL(file);
    });
}


/* ==========================================
   7. WATERING FREQUENCY
========================================== */

function selectWateringFrequency(frequency, button) {
    currentWateringFrequency = frequency;

    document.querySelectorAll(".watering-option").forEach(option => {
        option.classList.remove("active");
    });

    if (button) {
        button.classList.add("active");
    }
}


/* ==========================================
   8. EXPECTED HARVEST DATE
========================================== */

function updateExpectedHarvest() {
    const plantingDate = document.getElementById("planting-date").value;
    const output = document.getElementById("expected-harvest-date");

    if (!plantingDate || !output) {
        if (output) output.textContent = "Select a planting date to calculate.";
        return;
    }

    const date = new Date(plantingDate + "T00:00:00");

    if (Number.isNaN(date.getTime())) {
        output.textContent = "Please select a valid date.";
        return;
    }

    date.setDate(date.getDate() + 90);

    output.textContent = "Expected harvest: " + date.toLocaleDateString(
        "en-IN",
        { day: "numeric", month: "long", year: "numeric" }
    );
}


/* ==========================================
   9. SAVE NEW CROP
========================================== */

async function saveNewCrop() {
    const nameInput = document.getElementById("new-crop-type");
    const dateInput = document.getElementById("planting-date");

    const name = nameInput.value.trim();
    const plantingDate = dateInput.value;

    if (!name) {
        alert("Please enter the crop name.");
        nameInput.focus();
        return;
    }

    if (!plantingDate) {
        alert("Please select the planting date.");
        dateInput.focus();
        return;
    }

    const selectedDate = new Date(plantingDate + "T00:00:00");

    if (Number.isNaN(selectedDate.getTime())) {
        alert("Please select a valid planting date.");
        return;
    }

    const harvestDate = new Date(selectedDate);
    harvestDate.setDate(harvestDate.getDate() + 90);

    let photo = "";

    if (currentCropPhotoFile) {
        try {
            photo = await compressPhoto(currentCropPhotoFile);
        } catch (error) {
            console.error(error);
            alert("The photo could not be processed. Please try another photo.");
            return;
        }
    }

    const newCrop = {
        id: Date.now(),
        name: name,
        plantingDate: plantingDate,
        wateringFrequency: currentWateringFrequency,
        expectedHarvest: harvestDate.toISOString().split("T")[0],
        status: "Healthy",
        photo: photo
    };

    crops.push(newCrop);

    if (!saveStorage("farmCrops", crops)) {
        crops.pop();
        return;
    }

    currentCropPhoto = "";
    currentCropPhotoFile = null;

    displayCrops();
    displayCropRecords();
    displayFarmingAlerts();

    showMessage(name + " was added to your crop records!");
    showPage("Crop Records");
}


/* ==========================================
   10. DISPLAY SAVED CROPS ON HOME
========================================== */

function displayCrops() {
    const container = document.getElementById("crop-list");

    if (!container) return;

    if (crops.length === 0) {
        container.innerHTML = '<p class="empty-message">No crops added yet.</p>';
        return;
    }

    container.innerHTML = crops.map((crop, index) => `
        <div class="crop-card">
            <button class="delete-crop"
                    onclick="deleteCrop(${index}, event)"
                    aria-label="Delete ${escapeHTML(crop.name)}">×</button>
            ${crop.photo ? `<img src="${crop.photo}" alt="${escapeHTML(crop.name)}">` : ""}
            <h3>🌱 ${escapeHTML(crop.name)}</h3>
        </div>
    `).join("");
}

/* ==========================================
   11. DISPLAY CROP RECORDS
========================================== */

function displayCropRecords() {
    const container = document.getElementById("crop-records-list");

    if (!container) return;

    if (crops.length === 0) {
        container.innerHTML = `
            <div class="crop-records-empty">
                <div style="font-size:35px; margin-bottom:10px;">🌱</div>
                <p>No crops added yet.</p>
                <p>Add your first crop using the + button.</p>
            </div>
        `;
        return;
    }

    container.innerHTML = crops.map((crop, index) => {
        const plantingDate = formatDate(crop.plantingDate);
        const harvestDate = formatDate(crop.expectedHarvest);

        return `
            <div class="crop-record-card">

                <button class="crop-record-delete"
                        onclick="deleteCrop(${index}, event)"
                        aria-label="Delete ${escapeHTML(crop.name)}">×</button>

                <div class="crop-record-image">
                    ${crop.photo
                        ? `<img src="${crop.photo}" alt="${escapeHTML(crop.name)}">`
                        : "🌱"}
                </div>

                <div class="crop-record-details">
                    <h3>${escapeHTML(crop.name)}</h3>
                    <p>Planted: ${plantingDate}</p>
                    <p>Watering: ${escapeHTML(crop.wateringFrequency)}</p>
                    <p>Expected harvest: ${harvestDate}</p>
                    <span class="crop-record-status">${escapeHTML(crop.status || "Healthy")}</span>
                </div>

                <div class="crop-record-actions">
    <span class="crop-record-arrow"
          onclick="openCropDetails(${index})">›</span>
</div>

            </div>
        `;
    }).join("");
}

/* ==========================================
   12. OPEN CROP DETAILS
========================================== */

let selectedCropIndex = null;

function openCropDetails(index) {
    const crop = crops[index];

    if (!crop) return;

    selectedCropIndex = index;

    // Crop name
    document.getElementById("crop-details-name").textContent = crop.name;

    // Crop photo
const image = document.getElementById("crop-details-image");
const placeholder = document.getElementById("crop-details-photo-placeholder");
const photoBox = document.getElementById("crop-details-photo-box");

if (crop.photo) {
    image.src = crop.photo;
    image.style.display = "block";
    placeholder.style.display = "none";
    photoBox.classList.add("has-photo");
} else {
    image.src = "";
    image.style.display = "none";
    placeholder.style.display = "flex";
    photoBox.classList.remove("has-photo");
}

    // User's saved information
    document.getElementById("crop-details-planting-date").textContent =
        formatDate(crop.plantingDate);

    document.getElementById("crop-details-watering").textContent =
        crop.wateringFrequency || "Not set";

    document.getElementById("crop-details-harvest").textContent =
        formatDate(crop.expectedHarvest);

    // Rainfall (placeholder until we connect the rainfall data)
    document.getElementById("crop-details-rainfall").textContent =
        crop.rainfallThisWeek || "Not available";

    // Health information
    document.getElementById("crop-details-health").textContent =
        crop.status || "No status available";

    document.getElementById("crop-details-health-message").textContent =
        crop.problemMessage || "No problems recorded yet.";

    // Last watered
    const lastWatered = document.getElementById("crop-last-watered");

    if (crop.lastWatered) {
        lastWatered.textContent = "Last watered: " + crop.lastWatered;
    } else {
        lastWatered.textContent = "No watering logged yet.";
    }

    // Open the page
    showPage("Crop Details");
}

/* ==========================================
   UPLOAD PHOTO FROM CROP DETAILS
========================================== */

function uploadCropDetailsPhoto() {
    if (selectedCropIndex === null) return;

    const crop = crops[selectedCropIndex];

    // Only allow uploading if no photo exists
    if (!crop || crop.photo) return;

    document.getElementById("crop-details-photo-input").click();
}

function saveCropDetailsPhoto(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please choose an image file.");
        event.target.value = "";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        alert("Please choose an image smaller than 10 MB.");
        event.target.value = "";
        return;
    }

    const reader = new FileReader();

    reader.onload = function(e) {
        const crop = crops[selectedCropIndex];

        if (!crop) return;

        // Save photo to this crop
        crop.photo = e.target.result;

        localStorage.setItem("farmCrops", JSON.stringify(crops));

        // Update the photo on the page
        const image = document.getElementById("crop-details-image");
        const placeholder = document.getElementById("crop-details-photo-placeholder");
        const photoBox = document.getElementById("crop-details-photo-box");

        image.src = crop.photo;
        image.style.display = "block";
        placeholder.style.display = "none";
        photoBox.classList.add("has-photo");

        // Refresh crop records and home page thumbnails
        displayCropRecords();
        displayCrops();
    };

    reader.readAsDataURL(file);
}

/* ==========================================
   13. LOG CROP WATERING
========================================== */

function logCropWatering() {
    if (selectedCropIndex === null) return;

    const crop = crops[selectedCropIndex];

    if (!crop) return;

    const now = new Date();

    crop.lastWatered = now.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit"
    });

    localStorage.setItem("farmCrops", JSON.stringify(crops));

    document.getElementById("crop-last-watered").textContent =
        "Last watered: " + crop.lastWatered;

    alert(crop.name + " watering has been logged! 💧");
}

/* ==========================================
   14. RECORD CROP PROBLEM
========================================== */

function recordCropProblem() {
    if (selectedCropIndex === null) return;

    const crop = crops[selectedCropIndex];

    if (!crop) return;

    showPage("Photo Diagnosis");
}

/* ==========================================
   15. DELETE CROP
========================================== */

function deleteCrop(index, event) {
    if (event) event.stopPropagation();

    const crop = crops[index];

    if (!crop) return;

    const confirmed = confirm("Are you sure you want to delete " + crop.name + "?");

    if (!confirmed) return;

    crops.splice(index, 1);
    saveStorage("farmCrops", crops);

    displayCrops();
    displayCropRecords();
    displayFarmingAlerts();

    showMessage("Crop deleted.");
}


/* ==========================================
   16. RECENT DIAGNOSES
========================================== */

function displayRecentDiagnoses() {
    const container = document.getElementById("diagnosis-list");

    if (!container) return;

    if (recentDiagnoses.length === 0) {
        container.innerHTML = `
            <p class="empty-message">
                No diagnoses yet. Your results will appear here automatically.
            </p>
        `;
        return;
    }

    container.innerHTML = recentDiagnoses.map((diagnosis, index) => `
        <div class="diagnosis-card" onclick="openRecentDiagnosis(${index})">
            <button class="delete-diagnosis"
                    onclick="deleteRecentDiagnosis(${index}, event)"
                    aria-label="Delete diagnosis">×</button>
            <h3>🌿 ${escapeHTML(diagnosis.commonName || diagnosis.scientificName || "Identified plant")}</h3>
            <p>${escapeHTML(diagnosis.scientificName || "Scientific name unavailable")}</p>
            <p>${escapeHTML(diagnosis.date || "")}</p>
        </div>
    `).join("");
}


function deleteRecentDiagnosis(index, event) {
    if (event) event.stopPropagation();

    if (!confirm("Delete this recent diagnosis?")) return;

    recentDiagnoses.splice(index, 1);
    saveStorage("farmDiagnoses", recentDiagnoses);
    displayRecentDiagnoses();
}


function openRecentDiagnosis(index) {
    const diagnosis = recentDiagnoses[index];

    if (!diagnosis) return;

    currentDiagnosis = diagnosis;
    viewingSavedProblem = false;

    displayDiagnosisResult(diagnosis);
    showPage("Photo Diagnosis");

    document.getElementById("photo-diagnosis-main").style.display = "none";
    document.getElementById("diagnosis-results-page").style.display = "block";
}


/* ==========================================
   17. PHOTO UPLOAD FOR DIAGNOSIS
========================================== */

function handlePhotoUpload(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please choose an image file.");
        event.target.value = "";
        return;
    }

    if (file.size > 10 * 1024 * 1024) {
        alert("Please choose an image smaller than 10 MB.");
        event.target.value = "";
        return;
    }

    currentPhotoFile = file;
    currentDiagnosis = null;
    viewingSavedProblem = false;

    const reader = new FileReader();

    reader.onload = function (e) {
        currentPhotoData = e.target.result;

        const preview = document.getElementById("photo-preview");
        const previewContainer = document.getElementById("photo-preview-container");
        const placeholder = document.getElementById("photo-placeholder");
        const resultsButton = document.getElementById("results-button");

        preview.src = currentPhotoData;
        previewContainer.style.display = "block";
        placeholder.style.display = "none";
        resultsButton.disabled = false;

        showMessage("Photo uploaded successfully.");
    };

    reader.onerror = function () {
        alert("The photo could not be loaded. Please try again.");
    };

    reader.readAsDataURL(file);
}


/* ==========================================
   18. DELETE SELECTED DIAGNOSIS PHOTO
========================================== */

function deleteSelectedPhoto() {
    currentPhotoFile = null;
    currentPhotoData = "";
    currentDiagnosis = null;

    const preview = document.getElementById("photo-preview");
    const previewContainer = document.getElementById("photo-preview-container");
    const placeholder = document.getElementById("photo-placeholder");
    const resultsButton = document.getElementById("results-button");

    preview.src = "";
    previewContainer.style.display = "none";
    placeholder.style.display = "flex";
    resultsButton.disabled = true;

    document.getElementById("gallery-input").value = "";
    document.getElementById("camera-input").value = "";

    showMessage("Photo removed.");
}


/* ==========================================
   19. OPEN LIVE CAMERA
========================================== */

async function openCamera() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert("Live camera is not available in this browser. Please upload a photo from your gallery instead.");
        return;
    }

    try {
        cameraStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: "environment" },
            audio: false
        });

        const video = document.getElementById("camera-preview");
        video.srcObject = cameraStream;

        document.getElementById("camera-container").style.display = "block";
        document.getElementById("photo-placeholder").style.display = "none";
        document.getElementById("photo-preview-container").style.display = "none";
        document.getElementById("camera-controls").style.display = "flex";

        document.getElementById("results-button").disabled = true;
    } catch (error) {
        console.error("Camera error:", error);
        alert("Camera access was not available. Please check your browser permissions or upload a photo from your gallery.");
    }
}


/* ==========================================
   20. CAPTURE LIVE PHOTO
========================================== */

function capturePhoto() {
    const video = document.getElementById("camera-preview");
    const canvas = document.getElementById("camera-canvas");

    if (!video.videoWidth || !video.videoHeight) {
        alert("The camera is still starting. Please try again in a moment.");
        return;
    }

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    const context = canvas.getContext("2d");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    currentPhotoData = canvas.toDataURL("image/jpeg", 0.85);

    canvas.toBlob(blob => {
        if (!blob) {
            alert("Could not capture the photo. Please try again.");
            return;
        }

        currentPhotoFile = new File(
            [blob],
            "farmtrack-photo.jpg",
            { type: "image/jpeg" }
        );

        const preview = document.getElementById("photo-preview");
        preview.src = currentPhotoData;

        document.getElementById("camera-container").style.display = "none";
        document.getElementById("camera-controls").style.display = "none";
        document.getElementById("photo-preview-container").style.display = "block";
        document.getElementById("results-button").disabled = false;

        closeCameraStream();
        showMessage("Photo captured successfully.");
    }, "image/jpeg", 0.85);
}


/* ==========================================
   21. CLOSE CAMERA
========================================== */

function closeCameraStream() {
    if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
        cameraStream = null;
    }

    const video = document.getElementById("camera-preview");

    if (video) {
        video.srcObject = null;
    }
}


function closeCamera() {
    closeCameraStream();

    document.getElementById("camera-container").style.display = "none";
    document.getElementById("camera-controls").style.display = "none";

    const placeholder = document.getElementById("photo-placeholder");

    if (!currentPhotoData && placeholder) {
        placeholder.style.display = "flex";
    } else if (currentPhotoData) {
        document.getElementById("photo-preview-container").style.display = "block";
    }
}


/* ==========================================
   22. SHOW DIAGNOSIS RESULTS
========================================== */

async function showDiagnosisResults() {
    if (!currentPhotoFile) {
        alert("Please upload or take a photo first.");
        return;
    }

    closeCameraStream();

    document.getElementById("photo-diagnosis-main").style.display = "none";
    document.getElementById("diagnosis-results-page").style.display = "block";

    document.getElementById("detected-problem").textContent = "Identifying your plant...";
    document.getElementById("diagnosis-status").textContent = "Please wait while FarmTrack analyses your photo.";
    document.getElementById("confidence-score").textContent = "Confidence: Analysing...";
    document.getElementById("common-name").textContent = "Identifying...";
    document.getElementById("scientific-name").textContent = "Please wait...";
    document.getElementById("plant-family").textContent = "Please wait...";

    document.getElementById("results-photo").src = currentPhotoData;
    document.getElementById("save-crop-button").disabled = true;

    try {
        const formData = new FormData();
        formData.append("plantImage", currentPhotoFile);

        const response = await fetch("/identify", {
            method: "POST",
            body: formData
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(errorText || "The identification server returned an error.");
        }

        const data = await response.json();

        const results = data.results || data.data?.results || [];

        if (!results.length) {
            throw new Error("No plant identification was returned. Try a clearer photo.");
        }

        const bestResult = results[0];
        const species = bestResult.species || {};

        const commonNames = species.commonNames || [];
        const commonName = commonNames.length
            ? commonNames[0]
            : (species.scientificNameWithoutAuthor || "Unknown plant");

        const scientificName =
            species.scientificNameWithoutAuthor ||
            species.scientificName ||
            "Not available";

        const family =
            species.family?.scientificNameWithoutAuthor ||
            species.family?.scientificName ||
            "Not available";

        const score = typeof bestResult.score === "number"
            ? Math.round(bestResult.score * 100)
            : null;

        let referenceImage = "";

        if (bestResult.images && bestResult.images.length > 0) {
            const imageItem = bestResult.images[0];

            referenceImage =
                imageItem.url?.m ||
                imageItem.url?.o ||
                imageItem.url?.s ||
                "";
        }

        currentDiagnosis = {
            id: Date.now(),
            commonName: commonName,
            scientificName: scientificName,
            family: family,
            score: score,
            referenceImage: referenceImage,
            photo: currentPhotoData,
            date: new Date().toLocaleDateString("en-IN")
        };

        displayDiagnosisResult(currentDiagnosis);

        recentDiagnoses.unshift(currentDiagnosis);
        recentDiagnoses = recentDiagnoses.slice(0, 8);
        saveStorage("farmDiagnoses", recentDiagnoses);

        displayRecentDiagnoses();

    } catch (error) {
        console.error("Plant identification error:", error);

        document.getElementById("detected-problem").textContent = "Identification unavailable";
        document.getElementById("diagnosis-status").textContent =
            "FarmTrack could not identify the plant. Check that your server is running and try again.";
        document.getElementById("confidence-score").textContent = "Confidence: Not available";
        document.getElementById("common-name").textContent = "Not identified";
        document.getElementById("scientific-name").textContent = "Not available";
        document.getElementById("plant-family").textContent = "Not available";

        document.getElementById("detected-symptoms").innerHTML =
            "<li>Plant identification could not be completed.</li>";

        document.getElementById("recommended-solutions").innerHTML = `
            <li>Check that your local FarmTrack server is running.</li>
            <li>Make sure your internet connection is working.</li>
            <li>Try uploading a clearer photo of the plant.</li>
        `;

        document.getElementById("reference-photo").style.display = "none";
        document.getElementById("reference-placeholder").style.display = "flex";
        document.getElementById("reference-caption").textContent =
            "No reference image is available.";

        document.getElementById("save-crop-button").disabled = true;
    }
}


/* ==========================================
   23. DISPLAY IDENTIFICATION RESULT
========================================== */

function displayDiagnosisResult(diagnosis) {
    document.getElementById("detected-problem").textContent =
        diagnosis.commonName || "Identified plant";

    document.getElementById("diagnosis-status").textContent =
        "FarmTrack found a possible plant match from your uploaded photo.";

    document.getElementById("confidence-score").textContent =
        diagnosis.score !== null && diagnosis.score !== undefined
            ? "Match confidence: " + diagnosis.score + "%"
            : "Confidence: Not available";

    document.getElementById("common-name").textContent =
        diagnosis.commonName || "Not available";

    document.getElementById("scientific-name").textContent =
        diagnosis.scientificName || "Not available";

    document.getElementById("plant-family").textContent =
        diagnosis.family || "Not available";

    document.getElementById("detected-symptoms").innerHTML = `
        <li>This identification service identifies plant species.</li>
        <li>It does not confirm whether the plant has a disease or pest problem.</li>
        <li>Check the leaves, stems and soil for any visible changes.</li>
    `;

    document.getElementById("recommended-solutions").innerHTML = `
        <li>Compare your plant with the reference image.</li>
        <li>Check the leaves and stems for unusual spots, holes or colour changes.</li>
        <li>If you notice possible disease symptoms, ask an agricultural expert for advice.</li>
    `;

    const referencePhoto = document.getElementById("reference-photo");
    const referencePlaceholder = document.getElementById("reference-placeholder");
    const referenceCaption = document.getElementById("reference-caption");

    if (diagnosis.referenceImage) {
        referencePhoto.src = diagnosis.referenceImage;
        referencePhoto.style.display = "block";
        referencePlaceholder.style.display = "none";
        referenceCaption.textContent = "Reference image returned with the plant identification.";
    } else {
        referencePhoto.style.display = "none";
        referencePlaceholder.style.display = "flex";
        referenceCaption.textContent = "No reference image was provided by the identification service.";
    }

    const uploadedPhoto = document.getElementById("results-photo");
    uploadedPhoto.src = diagnosis.photo || currentPhotoData;

    document.getElementById("save-crop-button").disabled = false;
}


/* ==========================================
   24. BACK FROM RESULTS
========================================== */

function backFromResults() {
    document.getElementById("diagnosis-results-page").style.display = "none";
    document.getElementById("photo-diagnosis-main").style.display = "block";

    showPage("Photo Diagnosis");

    document.getElementById("photo-diagnosis-main").style.display = "block";
    document.getElementById("diagnosis-results-page").style.display = "none";
}


/* ==========================================
   25. SAVE TO PROBLEM LIBRARY
========================================== */

function saveToProblemLibrary() {
    if (!currentDiagnosis) {
        alert("There is no plant identification to save.");
        return;
    }

    const alreadySaved = problemLibrary.some(item =>
        item.id === currentDiagnosis.id
    );

    if (alreadySaved) {
        alert("This plant identification is already in your Problem Library.");
        return;
    }

    problemLibrary.unshift({
        ...currentDiagnosis,
        savedAt: new Date().toLocaleDateString("en-IN")
    });

    if (!saveStorage("farmProblemLibrary", problemLibrary)) {
        problemLibrary.shift();
        return;
    }

    displayProblemLibrary();
    alert("Plant identification saved to your Problem Library!");
}


/* ==========================================
   26. DISPLAY PROBLEM LIBRARY
========================================== */

function displayProblemLibrary() {
    const container = document.getElementById("problem-library-list");

    if (!container) return;

    const searchInput = document.getElementById("library-search");
    const searchTerm = searchInput ? searchInput.value.toLowerCase().trim() : "";

    const filteredProblems = problemLibrary.filter(item => {
        const name = (item.commonName || "").toLowerCase();
        const scientific = (item.scientificName || "").toLowerCase();

        return name.includes(searchTerm) || scientific.includes(searchTerm);
    });

    if (filteredProblems.length === 0) {
        if (problemLibrary.length === 0) {
            container.innerHTML = `
                <div class="library-empty">
                    <span>🌱</span>
                    <h3>Your library is empty</h3>
                    <p>Once you identify and save a plant, its results will appear here.</p>
                </div>
            `;
        } else {
            container.innerHTML = `
                <div class="library-empty">
                    <span>🔎</span>
                    <h3>No matching plants</h3>
                    <p>Try searching with a different plant name.</p>
                </div>
            `;
        }

        return;
    }

    container.innerHTML = filteredProblems.map(item => {
        const originalIndex = problemLibrary.findIndex(problem => problem.id === item.id);

        return `
            <div class="library-card" onclick="openSavedProblem(${originalIndex})">
                ${item.photo
                    ? `<img class="library-card-image" src="${item.photo}" alt="${escapeHTML(item.commonName)}">`
                    : `<div class="library-card-image" style="display:flex;align-items:center;justify-content:center;font-size:28px;">🌱</div>`}

                <div class="library-card-info">
                    <span class="library-category">PLANT IDENTIFICATION</span>
                    <h3>${escapeHTML(item.commonName || "Identified plant")}</h3>
                    <p>${escapeHTML(item.scientificName || "Scientific name unavailable")}</p>
                    <p class="library-date">Saved: ${escapeHTML(item.savedAt || item.date || "")}</p>
                </div>

                <span class="library-arrow">›</span>

                <button class="delete-library-card"
                        onclick="deleteSavedProblem(${originalIndex}, event)"
                        aria-label="Delete saved plant">×</button>
            </div>
        `;
    }).join("");
}


/* ==========================================
   27. OPEN SAVED PROBLEM
========================================== */

function openSavedProblem(index) {
    const diagnosis = problemLibrary[index];

    if (!diagnosis) return;

    currentDiagnosis = diagnosis;
    viewingSavedProblem = true;

    displayDiagnosisResult(diagnosis);

    showPage("Photo Diagnosis");

    document.getElementById("photo-diagnosis-main").style.display = "none";
    document.getElementById("diagnosis-results-page").style.display = "block";
}


/* ==========================================
   28. DELETE SAVED PROBLEM
========================================== */

function deleteSavedProblem(index, event) {
    if (event) event.stopPropagation();

    const item = problemLibrary[index];

    if (!item) return;

    if (!confirm("Remove this plant from your Problem Library?")) return;

    problemLibrary.splice(index, 1);
    saveStorage("farmProblemLibrary", problemLibrary);
    displayProblemLibrary();
}


/* ==========================================
   29. WEATHER
========================================== */


function getFarmTrackPosition(success, error, options = {}) {
    const geolocation = window.FarmTrackGeolocation;

    console.log("FarmTrack native geolocation:", !!geolocation);

    if (geolocation) {
        (async () => {
            try {
                let permission = await geolocation.checkPermissions();

                console.log("Location permissions:", permission);

                if (permission.coarseLocation !== "granted") {
                    permission = await geolocation.requestPermissions({
                        permissions: ["coarseLocation"]
                    });
                }

                console.log("Updated location permissions:", permission);

                if (permission.coarseLocation !== "granted") {
                    throw new Error("Location permission was not granted.");
                }

                const position = await geolocation.getCurrentPosition({
                    enableHighAccuracy: false,
                    timeout: 30000,
                    maximumAge: 0
                });

                console.log(
                    "Native location received:",
                    position.coords.latitude,
                    position.coords.longitude
                );

                success(position);

            } catch (locationError) {
                console.error("Native location error:", locationError);
                console.error("Error code:", locationError.code);
                console.error("Error message:", locationError.message);

                error(locationError);
            }
        })();

    } else {
        console.error("Native geolocation plugin is missing.");
        navigator.geolocation.getCurrentPosition(success, error, options);
    }
}

async function getWeather() {
    const temperature = document.getElementById("temperature");
    const description = document.getElementById("weather-description");
    const locationName = document.getElementById("location-name");

    const forecastTemperature = document.getElementById("forecast-temperature");
    const forecastDescription = document.getElementById("forecast-description");
    const forecastLocation = document.getElementById("forecast-location");

    const forecastIcon = document.getElementById("forecast-weather-icon");
    const rainHumidity = document.getElementById("forecast-rain-humidity");
    const hourlyContainer = document.getElementById("hourly-forecast-list");
    const dailyContainer = document.getElementById("five-day-forecast-list");

    function updateWeatherText(temp, desc, place) {
        if (temperature) temperature.textContent = temp;
        if (description) description.textContent = desc;
        if (locationName) locationName.textContent = place;

        if (forecastTemperature) forecastTemperature.textContent = temp;
        if (forecastDescription) forecastDescription.textContent = desc;
        if (forecastLocation) forecastLocation.textContent = place;
    }

    // Loading state
    updateWeatherText(
        "Loading weather...",
        "Getting your local weather information.",
        "Finding location..."
    );

    if (forecastIcon) forecastIcon.textContent = "⛅";
    if (rainHumidity) rainHumidity.textContent = "Rain Probability: --% · Humidity: --%";

    if (hourlyContainer) {
        hourlyContainer.innerHTML = `
            <div class="alerts-empty">Loading hourly forecast...</div>
        `;
    }

    if (dailyContainer) {
        dailyContainer.innerHTML = `
            <div class="alerts-empty">Loading 5-day forecast...</div>
        `;
    }

    if (!window.FarmTrackGeolocation && !navigator.geolocation) {
    updateWeatherText(
        "Weather unavailable",
        "Your device does not support location access.",
        "Location unavailable"
    );
    return;
}

    getFarmTrackPosition(
        async position => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            try {
                const weatherURL =
                    `https://api.open-meteo.com/v1/forecast` +
                    `?latitude=${latitude}` +
                    `&longitude=${longitude}` +
                    `&current=temperature_2m,relative_humidity_2m,weather_code,precipitation` +
                    `&hourly=temperature_2m,weather_code,precipitation_probability` +
                    `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
                    `&forecast_days=5` +
                    `&timezone=auto`;

                const response = await fetch(weatherURL);

                if (!response.ok) {
                    throw new Error("Weather service could not be reached.");
                }

                const data = await response.json();

                const current = data.current;
                const hourly = data.hourly;
                const daily = data.daily;

                if (!current || !hourly || !daily) {
                    throw new Error("Weather information was incomplete.");
                }

                // =========================
                // CURRENT WEATHER
                // =========================

                const temp = Math.round(current.temperature_2m);
                const code = current.weather_code;
                const currentDescription = getWeatherDescription(code);
                const currentIcon = getWeatherIcon(code, current.time);
                const humidity = current.relative_humidity_2m;

                // Find the nearest hourly rain probability
                let currentHourIndex = hourly.time.findIndex(
                    time => time >= current.time
                );

                if (currentHourIndex === -1) {
                    currentHourIndex = 0;
                }

                const rainProbability =
                    hourly.precipitation_probability?.[currentHourIndex] ?? 0;

                updateWeatherText(
                    temp + "°C",
                    currentDescription,
                    "Your current location"
                );

                if (forecastIcon) {
                    forecastIcon.textContent = currentIcon;
                }

                if (rainHumidity) {
                    rainHumidity.textContent =
                        `Rain Probability: ${rainProbability}% · Humidity: ${humidity}%`;
                }

                // =========================
                // HOURLY FORECAST
                // =========================

                if (hourlyContainer) {
                    const hourlyCards = [];

                    // Show the next 4 forecast times, spaced by 2 hours
                    for (let i = 0; i < 4; i++) {
                        const index = currentHourIndex + (i * 2);

                        if (index >= hourly.time.length) break;

                        const timeString = hourly.time[index];
                        const hourTemp = Math.round(hourly.temperature_2m[index]);
                        const hourCode = hourly.weather_code[index];
                        const hourIcon = getWeatherIcon(hourCode, timeString);

                        const date = new Date(timeString);
                        let displayTime = date.toLocaleTimeString([], {
                            hour: "numeric",
                            hour12: true
                        });

                        hourlyCards.push(`
                            <div class="hourly-weather-card">
                                <p>${displayTime}</p>
                                <span>${hourIcon}</span>
                                <h4>${hourTemp}°C</h4>
                            </div>
                        `);
                    }

                    hourlyContainer.innerHTML = hourlyCards.length
                        ? hourlyCards.join("")
                        : `<div class="alerts-empty">Hourly forecast unavailable.</div>`;
                }

                // =========================
                // 5-DAY FORECAST
                // =========================

                if (dailyContainer) {
                    const dailyCards = [];

                    for (let i = 0; i < daily.time.length; i++) {
                        const date = new Date(daily.time[i] + "T00:00:00");
                        const dayName = date.toLocaleDateString("en", {
                            weekday: "short"
                        });

                        const dayCode = daily.weather_code[i];
                        const dayIcon = getWeatherIcon(dayCode);
                        const dayDescription = getWeatherDescription(dayCode);

                        const maxTemp = Math.round(daily.temperature_2m_max[i]);
                        const minTemp = Math.round(daily.temperature_2m_min[i]);

                        dailyCards.push(`
                            <div class="daily-weather-card">
                                <strong>${dayName}</strong>
                                <span>${dayIcon} ${dayDescription}</span>
                                <strong>${maxTemp}° / ${minTemp}°</strong>
                            </div>
                        `);
                    }

                    dailyContainer.innerHTML = dailyCards.join("");
                }

            } catch (error) {
                console.error("Weather error:", error);

                updateWeatherText(
                    "Weather unavailable",
                    error.message || "Could not load weather information.",
                    "Location detected"
                );

                if (hourlyContainer) {
                    hourlyContainer.innerHTML = `
                        <div class="alerts-empty">Hourly forecast unavailable.</div>
                    `;
                }

                if (dailyContainer) {
                    dailyContainer.innerHTML = `
                        <div class="alerts-empty">5-day forecast unavailable.</div>
                    `;
                }
            }
        },

error => {
    console.error("Location error code:", error.code);
    console.error("Location error message:", error.message);

    updateWeatherText(
        "Location error",
        `Error ${error.code}: ${error.message}`,
        "Location not detected"
    );

    if (hourlyContainer) {
        hourlyContainer.innerHTML = `
            <div class="alerts-empty">Location permission is needed.</div>
        `;
    }

    if (dailyContainer) {
        dailyContainer.innerHTML = `
            <div class="alerts-empty">Location permission is needed.</div>
        `;
    }
},
        {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 300000
        }
    );
}


/* ==========================================
   WEATHER ICONS
========================================== */

function getWeatherIcon(code, timeString = "") {

    // Find the local hour from the weather API time
    const hour = timeString
        ? Number(timeString.slice(11, 13))
        : 12;

    // Daytime is 6 AM to 5:59 PM
    const isDay = hour >= 6 && hour < 18;

    if (code === 0) return isDay ? "☀️" : "🌙";
    if (code === 1) return isDay ? "🌤️" : "🌙";
    if (code === 2) return isDay ? "⛅" : "☁️🌙";
    if (code === 3) return "☁️";
    if (code === 45 || code === 48) return "🌫️";
    if (code >= 51 && code <= 55) return "🌦️";
    if (code >= 61 && code <= 65) return "🌧️";
    if (code >= 71 && code <= 75) return "❄️";
    if (code >= 80 && code <= 82) return "🌧️";
    if (code >= 95) return "⛈️";

    return isDay ? "⛅" : "☁️🌙";
}

/* ==========================================
   30. WEATHER DESCRIPTION
========================================== */

function getWeatherDescription(code) {
    const descriptions = {
        0: "Clear sky",
        1: "Mainly clear",
        2: "Partly cloudy",
        3: "Overcast",
        45: "Foggy",
        48: "Depositing rime fog",
        51: "Light drizzle",
        53: "Moderate drizzle",
        55: "Dense drizzle",
        61: "Slight rain",
        63: "Moderate rain",
        65: "Heavy rain",
        71: "Slight snow",
        73: "Moderate snow",
        75: "Heavy snow",
        80: "Rain showers",
        81: "Moderate rain showers",
        82: "Heavy rain showers",
        95: "Thunderstorm",
        96: "Thunderstorm with hail",
        99: "Heavy thunderstorm with hail"
    };

    return descriptions[code] || "Weather conditions unavailable";
}


/* ==========================================
   31. FARMING ALERTS PAGE
========================================== */

function displayFarmingAlerts() {
    const wateringContainer = document.getElementById("watering-alerts-list");
    const harvestContainer = document.getElementById("harvest-alerts-list");

    if (!wateringContainer || !harvestContainer) return;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dateKey =
        today.getFullYear() + "-" +
        String(today.getMonth() + 1).padStart(2, "0") + "-" +
        String(today.getDate()).padStart(2, "0");

    let completedTasks = loadStorage("farmAlertsCompleted", {});

    // Calculate when watering is due
    const wateringTasks = [];

    crops.forEach(crop => {
        if (!crop.plantingDate) return;

        const plantingDate = new Date(crop.plantingDate + "T00:00:00");

        if (isNaN(plantingDate.getTime()) || plantingDate > today) return;

        let interval = 3;

        if (crop.wateringFrequency === "Daily") interval = 1;
        if (crop.wateringFrequency === "Every 2 Days") interval = 2;
        if (crop.wateringFrequency === "Every 3 Days") interval = 3;
        if (crop.wateringFrequency === "Weekly") interval = 7;

        const daysSincePlanting = Math.floor(
            (today - plantingDate) / (1000 * 60 * 60 * 24)
        );

        const isDue = daysSincePlanting % interval === 0;

        if (isDue) {
            const taskId = "water-" + crop.id + "-" + dateKey;

            wateringTasks.push({
                id: taskId,
                cropName: crop.name,
                completed: false
            });
        }
    });

// Display watering tasks (hide completed)
const activeWateringTasks = wateringTasks.filter(
    task => !completedTasks[task.id]
);

if (activeWateringTasks.length === 0) {
    wateringContainer.innerHTML = `
        <div class="alerts-empty">
            <span>💧</span>
            No watering tasks due.
        </div>
    `;
} else {
    wateringContainer.innerHTML = activeWateringTasks.map(task => `
        <div class="farming-task-card">
            <input
                type="checkbox"
                class="farming-task-checkbox"
                onchange="toggleFarmingTask('${task.id}', this)"
                aria-label="Mark watering for ${escapeHTML(task.cropName)} as complete">

            <div class="farming-task-content">
                <h4>Water ${escapeHTML(task.cropName)}</h4>
                <p>Scheduled: Today</p>
            </div>

            <span class="farming-task-icon">♧</span>
        </div>
    `).join("");
}

    // Create harvest tasks
    const harvestTasks = [];

    crops.forEach(crop => {
        if (!crop.expectedHarvest) return;

        const harvestDate = new Date(crop.expectedHarvest + "T00:00:00");

        if (isNaN(harvestDate.getTime())) return;

        const daysUntilHarvest = Math.ceil(
            (harvestDate - today) / (1000 * 60 * 60 * 24)
        );

        // Only show crops due within the next 7 days or overdue
        if (daysUntilHarvest <= 7) {
            const taskId = "harvest-" + crop.id + "-" + dateKey;

            let taskTitle = "";
            let taskDescription = "";

            if (daysUntilHarvest > 0) {
                taskTitle = "Prepare to Harvest " + crop.name;
                taskDescription = "Expected in " + daysUntilHarvest + " day(s)";
            } else if (daysUntilHarvest === 0) {
                taskTitle = "Harvest " + crop.name;
                taskDescription = "Expected harvest date is today";
            } else {
                taskTitle = "Check " + crop.name + " for Harvest";
                taskDescription = "Expected harvest date has passed";
            }

            harvestTasks.push({
                id: taskId,
                title: taskTitle,
                description: taskDescription,
                completed: false
            });
        }
    });

// Display harvest tasks (hide completed)
const activeHarvestTasks = harvestTasks.filter(
    task => !completedTasks[task.id]
);

if (activeHarvestTasks.length === 0) {
    harvestContainer.innerHTML = `
        <div class="alerts-empty">
            <span>🌾</span>
            No upcoming harvest tasks yet.
        </div>
    `;
} else {
    harvestContainer.innerHTML = activeHarvestTasks.map(task => `
        <div class="farming-task-card">
            <input
                type="checkbox"
                class="farming-task-checkbox"
                onchange="toggleFarmingTask('${task.id}', this)"
                aria-label="Mark ${escapeHTML(task.title)} as complete">

            <div class="farming-task-content">
                <h4>${escapeHTML(task.title)}</h4>
                <p>${escapeHTML(task.description)}</p>
            </div>

            <span class="farming-task-icon">🌾</span>
        </div>
    `).join("");
}
}


/* ==========================================
   COMPLETE / UNCOMPLETE ALERT TASK
========================================== */

function toggleFarmingTask(taskId, checkbox) {
    let completedTasks = loadStorage("farmAlertsCompleted", {});

    if (checkbox.checked) {
        completedTasks[taskId] = true;
    } else {
        delete completedTasks[taskId];
    }

    saveStorage("farmAlertsCompleted", completedTasks);

    // Refresh the alerts so completed tasks disappear
    displayFarmingAlerts();
}

/* ==========================================
   32. DATE FORMATTER
========================================== */

function formatDate(dateString) {
    if (!dateString) return "Not set";

    const date = new Date(dateString + "T00:00:00");

    if (Number.isNaN(date.getTime())) return "Not set";

    return date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
}


/* ==========================================
   33. HTML ESCAPE HELPER
========================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const characters = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return characters[character];
    });
}


/* ==========================================
   34. START FARMTRACK
========================================== */

document.addEventListener("DOMContentLoaded", function () {
    displayCrops();
    displayCropRecords();
    displayRecentDiagnoses();
    displayProblemLibrary();
    displayFarmingAlerts();

    getWeather();
});