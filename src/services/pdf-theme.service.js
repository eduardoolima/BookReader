import browser from "webextension-polyfill";

const PDF_THEME_KEY = "bookReaderPdfTheme";
const DEFAULT_PDF_THEME = "original";

const VALID_THEMES = ["original", "sepia", "dark"];

function applyPdfTheme(theme) {
    const validTheme = VALID_THEMES.includes(theme)
        ? theme
        : DEFAULT_PDF_THEME;

    document.documentElement.dataset.pdfTheme = validTheme;

    return validTheme;
}

export async function initializePdfTheme(selectId) {
    const select = document.getElementById(selectId);

    try {
        const settings = await browser.storage.local.get(PDF_THEME_KEY);

        let currentTheme = applyPdfTheme(
            settings[PDF_THEME_KEY] ?? DEFAULT_PDF_THEME
        );

        if (select) {
            select.value = currentTheme;

            select.addEventListener("change", async () => {
                const newTheme = select.value;

                if (!VALID_THEMES.includes(newTheme)) {
                    select.value = currentTheme;
                    return;
                }

                try {
                    await browser.storage.local.set({
                        [PDF_THEME_KEY]: newTheme
                    });

                    currentTheme = applyPdfTheme(newTheme);
                } catch (error) {
                    console.error("Erro ao salvar tema do PDF:", error);
                    select.value = currentTheme;
                }
            });
        }

        browser.storage.onChanged.addListener((changes, areaName) => {
            if (areaName !== "local" || !changes[PDF_THEME_KEY]) {
                return;
            }

            currentTheme = applyPdfTheme(
                changes[PDF_THEME_KEY].newValue ?? DEFAULT_PDF_THEME
            );

            if (select) {
                select.value = currentTheme;
            }
        });
    } catch (error) {
        console.error("Erro ao inicializar tema do PDF:", error);
        applyPdfTheme(DEFAULT_PDF_THEME);
    }
}