// ========================================
// 1. Get HTML Elements
// ========================================
// Search input field
const wordInput = document.getElementById("wordInput");
// Search button
const searchButton = document.getElementById("searchButton");

// Suggestion container
const suggestionBox = document.getElementById("suggestionBox");

// Meaning display elements
const meaningBox = document.getElementById("meaningBox");
const meaningText = document.getElementById("meaningText");
// ========================================
// 2. Debounce Configuration
// ========================================
// Wait 300ms after the user stops typing
let debounceTimer;
// ========================================
// 3. Handle User Input
// ========================================
wordInput.addEventListener("input", function () {

    // Get the current input and remove extra spaces
    const word = wordInput.value.trim();

    // Clear the previous timer
    clearTimeout(debounceTimer);

    // Clear old suggestions
    suggestionBox.innerHTML = "";

    // Hide suggestions if less than 2 characters
    if (word.length < 2) {
        return;
    }

    // Wait 300ms before searching
    debounceTimer = setTimeout(async function () {

        const response = await fetch(`http://localhost:5075/api/word/suggestion?s=${word}`);
        const words = await response.json();
        showSuggestions(words);

    }, 200);

});
// ========================================
// 4. Display Word Suggestions
// ========================================
function showSuggestions(words) {

    // Clear previous suggestions
    suggestionBox.innerHTML = "";

    // Create an element for each suggested word
    words.forEach(function (word) {

        const suggestion = document.createElement("div");

        suggestion.classList.add("suggestion-item");

        suggestion.textContent = word;

        // Select a suggestion when clicked
        suggestion.addEventListener("click", function () {
            wordInput.value = word;
            suggestionBox.innerHTML = "";
            searchWord(word);
        });

        suggestionBox.appendChild(suggestion);

    });

}
// ========================================
// 5. Search for a Word
// =======================================
async function searchWord(word) {
  try {
        const response = await fetch(`http://localhost:5075/api/word/find?s=${word}`);
        // Check if request failed
        if (!response.ok) {
            meaningText.innerText = "Word Not Found";
            meaningBox.style.display = "block";
            return;
        }
        // Get Bangla meaning
        const meaning = await response.text();
        meaningText.innerText = meaning;
        meaningBox.style.display = "block";
    }
    catch (error) {
        // Handle server connection error
        meaningText.innerText = "Server connection failed";
        meaningBox.style.display = "block";
    }
}
// ========================================
// 6. Search Button Click
// ========================================
searchButton.addEventListener("click", function () {

    const word = wordInput.value.trim();

    // Hide suggestions
    suggestionBox.innerHTML = "";

    // Search for the entered word
    searchWord(word);

});
// ========================================
// 7. Press Enter to Search
// ========================================
wordInput.addEventListener("keydown", function (event) {

    if (event.key === "Enter") {
        searchButton.click();
    }

});
