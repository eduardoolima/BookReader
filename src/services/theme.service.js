import browser from "webextension-polyfill";

const THEME_KEY = "bookReaderTheme";
const DEFAULT_THEME = "light";

function applyTheme(theme) {
    const validTheme = theme === "dark" ? "dark" : "light";

    document.documentElement.dataset.theme = validTheme;

    return validTheme;
}

function updateButton(button, theme) {
    if (!button) {
        return;
    }

    button.innerHTML = theme === "dark"
        ? '<i class="bi bi-sun" aria-hidden="true"></i> Modo claro'
        : '<i class="bi bi-moon" aria-hidden="true"></i> Modo escuro';   

    button.title = theme === "dark"
        ? "Alternar para o modo claro"
        : "Alternar para o modo escuro";
}

export async function initializeTheme(buttonId) {
    const button = document.getElementById(buttonId);

    const settings = await browser.storage.local.get(THEME_KEY);

    let currentTheme = applyTheme(
        settings[THEME_KEY] ?? DEFAULT_THEME
    );

    updateButton(button, currentTheme);

    if (button) {
        button.addEventListener("click", async () => {
            const newTheme = currentTheme === "dark"
                ? "light"
                : "dark";

            try {
                await browser.storage.local.set({
                    [THEME_KEY]: newTheme
                });

                currentTheme = applyTheme(newTheme);
                updateButton(button, currentTheme);
            } catch (error) {
                console.error("Erro ao alterar tema:", error);
            }
        });
    }

    // Mantém popup e leitor sincronizados.
    browser.storage.onChanged.addListener((changes, areaName) => {
        if (areaName !== "local" || !changes[THEME_KEY]) {
            return;
        }

        currentTheme = applyTheme(
            changes[THEME_KEY].newValue ?? DEFAULT_THEME
        );

        updateButton(button, currentTheme);
    });
}