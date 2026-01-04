# Screenshooter 📸

Professional Chrome extension for capturing full-page screenshots using a "scroll-and-stitch" technique.

[Wersja Polska poniżej](#polski)

## 🚀 Key Features

- **Full Page Capture**: Automatically scrolls and stitches fragments into a single long screenshot.
- **Support for Extremely Long Pages**: Intelligently splits the output into multiple images if the page exceeds browser limits, preventing quality loss or crashes.
- **Live Preview**: Dedicated preview page allows you to inspect the screenshot before saving.
- **Multiple Formats**: Export your screenshots as **JPG** or **PNG**.
- **Copy to Clipboard**: Quickly copy the screenshot as a PNG directly to your system clipboard.
- **Progress Tracking**: Real-time progress bar shows the status of the capturing process.

## 🛠️ Installation

1. Download or clone this repository to your local machine.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top right corner.
4. Click the **Load unpacked** button.
5. Select the folder containing this project.

## 📖 How to Use

1. Click the **Screenshooter** icon in your extension bar.
2. Click the **Capture** button.
3. Wait for the extension to scroll through the entire page.
4. A new tab with the preview will open automatically.
5. Choose your preferred saving option (**Save JPG**, **Save PNG**, or **Copy**).

## 💻 Tech Stack

- **Manifest V3**: Compliant with the latest Chrome extension standards.
- **Pure JavaScript**: No external libraries or dependencies.
- **HTML5 Canvas**: Used for image stitching and format conversion.
- **Messaging API**: Efficient communication between the popup, background service worker, and content scripts.

---

<a name="polski"></a>
# Screenshooter (Wersja Polska) 📸

Profesjonalne rozszerzenie do przeglądarki Chrome umożliwiające wykonywanie zrzutów ekranu całych stron internetowych przy użyciu techniki "scroll-and-stitch".

## 🚀 Główne Funkcje

- **Zrzut Całej Strony**: Automatyczne przewijanie i łączenie obrazów w jeden długi zrzut ekranu.
- **Obsługa Bardzo Długich Stron**: Inteligentne dzielenie obrazu na części (jeśli strona przekracza limity przeglądarki), co zapobiega utracie jakości i problemom z wydajnością.
- **Podgląd na Żywo**: Strona podglądu pozwala obejrzeć zrzut przed zapisaniem.
- **Wiele Formatów zapisu**: Możliwość pobrania jako **JPG** lub **PNG**.
- **Kopiowanie do Schowka**: Szybkie kopiowanie zrzutu w formacie PNG bezpośrednio do systemowego schowka.
- **Pasek Postępu**: Informacja o statusie przechwytywania w czasie rzeczywistym.

## 🛠️ Instalacja

1. Pobierz lub sklonuj to repozytorium na swój dysk.
2. Otwórz przeglądarkę Chrome i przejdź pod adres `chrome://extensions/`.
3. Włącz **Tryb dewelopera** (Developer mode) w prawym górnym rogu.
4. Kliknij przycisk **Załaduj rozpakowane** (Load unpacked).
5. Wybierz folder z kopią projektu.

## 📖 Sposób użycia

1. Kliknij ikonę **Screenshooter** na pasku rozszerzeń.
2. Naciśnij przycisk **Capture**.
3. Poczekaj, aż rozszerzenie przewinie stronę do końca.
4. Po zakończeniu automatycznie otworzy się nowa karta z podglądem.
5. Wybierz preferowaną opcję zapisu (Save JPG, Save PNG, Copy).

## 💻 Technologie

- **Manifest V3**: Zgodność z najnowszym standardem rozszerzeń Chrome.
- **Pure JavaScript**: Bez zewnętrznych bibliotek i zależności.
- **HTML5 Canvas**: Wykorzystanie do łączenia i konwersji obrazów.
- **Communication Protocol**: Wykorzystanie Messaging API do komunikacji między komponentami rozszerzenia.
